/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computeMarketplaceDeliveryFee,
  resolveDeliveryZone,
} from './src/data/gabonZones.ts';
import { computeDiscountForPointsTier } from './src/data/activityPoints.ts';
import type {
  FulfillmentStatus,
  VendorOrderFulfillment,
} from './src/types.ts';
import {
  computeGuestOrderControlToken,
  createIpRateLimiter,
  extractBearerToken,
  fetchListingModerationFromFirestore,
  fetchUserEcoPointsFromFirestore,
  getGeminiClient,
  hashOtpCode,
  IS_PRODUCTION,
  isAdminUser,
  isSafeExternalHttpsWebhook,
  isSafeHttpUrl,
  normalizePhoneNumber,
  PAYMENT_WEBHOOK_SECRET,
  sanitizePlainText,
  SHORT_ID_RE,
  signReceiptHash,
  VALID_ID_RE,
  verifyGuestOrderControlToken,
  verifyRequestAuth,
} from './server/auth.ts';
import {
  calculateAuthoritativeTotals,
  executeExternalPaymentBridge,
  SEEDED_CATALOG_IDS,
  type CheckoutItemPayload,
  type ServerCatalogEntry,
  type ServerPaymentRecord,
  type ServerStoreOffer,
} from './server/paymentAdapters.ts';
import { MarketplaceSqliteStore } from './server/persistence.ts';
import { attachCommunityWebSocketServer } from './server/wsCommunity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const MARKETPLACE_STORE_DIR = path.resolve(__dirname, 'data');
const MARKETPLACE_SQLITE_FILE = path.resolve(MARKETPLACE_STORE_DIR, 'mangorema.db');
const LEGACY_JSON_FILE = path.resolve(MARKETPLACE_STORE_DIR, 'marketplace-store.json');

interface PhoneOtpChallenge {
  codeHash: string;
  normalizedPhone: string;
  displayPhone: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const ALLOWED_VENDOR_STATUSES = new Set<FulfillmentStatus>([
  'CONFIRMED',
  'PREPARING',
  'READY_PICKUP',
  'IN_DELIVERY',
  'COMPLETED',
]);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const store = new MarketplaceSqliteStore({
    dbFilePath: MARKETPLACE_SQLITE_FILE,
    legacyJsonPath: LEGACY_JSON_FILE,
  });

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (
      IS_PRODUCTION &&
      (req.secure || req.headers['x-forwarded-proto'] === 'https')
    ) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://www.google.com https://maps.googleapis.com https://maps.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' wss: ws: https://*.googleapis.com https://*.gstatic.com https://*.firebaseio.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com https://firebasestorage.googleapis.com https://api.open-meteo.com",
        "worker-src 'self' blob:",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://www.google.com",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
    next();
  });

  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    }),
  );
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, status: 'healthy' });
  });
  app.use('/api', createIpRateLimiter(90, 60_000));
  app.use('/api/grounding', createIpRateLimiter(18, 60_000));

  // =========================================================================
  // API ROUTE 1: Google Maps Grounding (gemini-4-hydrogen + googleMaps tool)
  // =========================================================================
  app.post('/api/grounding/maps', async (req: Request, res: Response) => {
    try {
      const authResult = await verifyRequestAuth(req);
      if (authResult.status !== 'ok') {
        res.status(401).json({
          error: 'Connexion requise pour interroger la cartographie Google Maps.',
        });
        return;
      }
      if (!authResult.user.emailVerified) {
        res.status(403).json({
          error: 'Adresse e-mail vérifiée requise pour utiliser cette recherche.',
        });
        return;
      }

      const { query, latitude, longitude, zoneName } = req.body as {
        query?: unknown;
        latitude?: unknown;
        longitude?: unknown;
        zoneName?: unknown;
      };

      const cleanQuery = sanitizePlainText(query, 500);
      if (!cleanQuery) {
        res.status(400).json({
          error: 'Veuillez saisir une recherche géographique valide (max 500 caractères).',
        });
        return;
      }

      if (
        latitude !== undefined &&
        (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90)
      ) {
        res.status(400).json({ error: 'Latitude invalide.' });
        return;
      }
      if (
        longitude !== undefined &&
        (typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)
      ) {
        res.status(400).json({ error: 'Longitude invalide.' });
        return;
      }

      const lat = typeof latitude === 'number' ? latitude : 0.5833;
      const lng = typeof longitude === 'number' ? longitude : 9.35;
      const cleanZone = sanitizePlainText(zoneName, 120);

      const ai = getGeminiClient();
      const contextZone = cleanZone
        ? ` dans ou autour de la zone "${cleanZone}" au Gabon`
        : ' au Gabon';
      const prompt = `Tu es un assistant logistique et guide de terrain MANGOREMA au Gabon. Réponds en français de façon claire, structurée et pratique${contextZone}.\nQuestion de l'utilisateur : ${cleanQuery}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: lat,
                longitude: lng,
              },
            },
          },
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const places: Array<{
        title: string;
        uri: string;
        placeId?: string;
        reviewSnippets: string[];
      }> = [];

      for (const chunk of chunks as Array<{
        maps?: {
          title?: string;
          uri?: string;
          placeId?: string;
          placeAnswerSources?: {
            reviewSnippets?: Array<{ content?: string } | string>;
          };
        };
      }>) {
        if (chunk.maps && isSafeHttpUrl(chunk.maps.uri)) {
          const snippetsRaw = chunk.maps.placeAnswerSources?.reviewSnippets || [];
          const reviewSnippets = snippetsRaw
            .map((s) => sanitizePlainText(typeof s === 'string' ? s : s?.content || '', 300))
            .filter(Boolean);

          places.push({
            title: sanitizePlainText(chunk.maps.title, 160, 'Lieu Google Maps'),
            uri: chunk.maps.uri,
            placeId:
              typeof chunk.maps.placeId === 'string'
                ? chunk.maps.placeId.slice(0, 128)
                : undefined,
            reviewSnippets,
          });
        }
      }

      res.json({
        text: response.text || 'Aucun résultat trouvé sur Google Maps.',
        places,
        coordsUsed: { latitude: lat, longitude: lng },
      });
    } catch (err: unknown) {
      console.error('[/api/grounding/maps] Error:', err);
      const isMissingKey = err instanceof Error && err.message === 'MISSING_GEMINI_API_KEY';
      res.status(500).json({
        error: isMissingKey
          ? 'Service de cartographie temporairement indisponible (configuration serveur requise).'
          : 'Erreur lors de la requête Google Maps Grounding.',
      });
    }
  });

  // =========================================================================
  // API ROUTE 2: Google Search Grounding (gemini-4-hydrogen + googleSearch tool)
  // =========================================================================
  app.post('/api/grounding/search', async (req: Request, res: Response) => {
    try {
      const authResult = await verifyRequestAuth(req);
      if (authResult.status !== 'ok') {
        res.status(401).json({
          error: 'Connexion requise pour lancer une veille terrain en direct.',
        });
        return;
      }
      if (!authResult.user.emailVerified) {
        res.status(403).json({
          error: 'Adresse e-mail vérifiée requise pour utiliser la veille terrain.',
        });
        return;
      }

      const { query, context } = req.body as {
        query?: unknown;
        context?: unknown;
      };

      const cleanQuery = sanitizePlainText(query, 500);
      if (!cleanQuery) {
        res.status(400).json({
          error: 'Veuillez saisir une question de recherche valide (max 500 caractères).',
        });
        return;
      }

      const cleanContext = sanitizePlainText(context, 400);
      const ai = getGeminiClient();
      const prompt = `Tu es un conseiller écotourisme et sécurité terrain pour MANGOREMA au Gabon (Parcs Nationaux ANPN, Libreville, Estuaire, Ivindo, Pongara, Monts de Cristal). Utilise la recherche Google pour fournir des informations fiables, à jour et vérifiables en français.\n${cleanContext ? `Contexte : ${cleanContext}\n` : ''}Requête : ${cleanQuery}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for (const chunk of chunks as Array<{
        web?: { title?: string; uri?: string };
      }>) {
        if (isSafeHttpUrl(chunk.web?.uri) && !seenUris.has(chunk.web.uri)) {
          seenUris.add(chunk.web.uri);
          sources.push({
            title: sanitizePlainText(chunk.web.title, 180, chunk.web.uri),
            uri: chunk.web.uri,
          });
        }
      }

      res.json({
        text: response.text || 'Aucune information actualisée trouvée.',
        sources,
      });
    } catch (err: unknown) {
      console.error('[/api/grounding/search] Error:', err);
      const isMissingKey = err instanceof Error && err.message === 'MISSING_GEMINI_API_KEY';
      res.status(500).json({
        error: isMissingKey
          ? 'Service de recherche terrain temporairement indisponible (configuration serveur requise).'
          : 'Erreur lors de la requête Google Search Grounding.',
      });
    }
  });

  // =========================================================================
  // API ROUTE 3: SQLite WAL Catalog, Stock, Payments & Vendor Routing
  // =========================================================================
  app.get('/api/marketplace/stock', (_req: Request, res: Response) => {
    res.json({ stock: store.getStockSnapshot(), updatedAt: Date.now() });
  });

  app.post('/api/payments/register-listing', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour enregistrer une offre prestataire.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({
        error: 'Adresse e-mail vérifiée requise pour publier une offre.',
      });
      return;
    }

    const body = req.body as {
      id?: unknown;
      listingKind?: unknown;
      title?: unknown;
      price?: unknown;
      depositAmount?: unknown;
      stockOrCapacity?: unknown;
      ownerName?: unknown;
      storeId?: unknown;
      storeName?: unknown;
      deliveryAvailable?: unknown;
      storeDeliveryFee?: unknown;
      moderationStatus?: unknown;
    };

    const listingId = typeof body?.id === 'string' ? body.id.trim() : '';
    if (
      !VALID_ID_RE.test(listingId) ||
      typeof body.price !== 'number' ||
      !Number.isFinite(body.price) ||
      body.price < 0 ||
      body.price > 10000000
    ) {
      res.status(400).json({ error: 'Paramètres de fiche prestataire invalides.' });
      return;
    }

    if (SEEDED_CATALOG_IDS.has(listingId)) {
      res.status(403).json({
        error: 'Modification des tarifs officiels du catalogue interdite.',
      });
      return;
    }

    const existingEntry = store.getCatalogEntry(listingId);
    if (
      existingEntry?.ownerUserId &&
      existingEntry.ownerUserId !== authResult.user.uid &&
      !isAdminUser(authResult.user)
    ) {
      res.status(403).json({
        error: 'Vous n’êtes pas autorisé à modifier cette offre partenaire.',
      });
      return;
    }

    const kind =
      body.listingKind === 'rental'
        ? 'rental'
        : body.listingKind === 'activity'
        ? 'activity'
        : 'product';

    if ((kind === 'product' || kind === 'rental') && !isAdminUser(authResult.user)) {
      const idToken = extractBearerToken(req);
      const remoteListing = idToken
        ? await fetchListingModerationFromFirestore(listingId, idToken)
        : null;
      if (
        !remoteListing?.exists ||
        remoteListing.moderationStatus !== 'APPROVED' ||
        remoteListing.ownerUserId !== authResult.user.uid
      ) {
        res.status(403).json({
          error: 'Validation par un modérateur requise avant mise en ligne dans le catalogue.',
        });
        return;
      }
    }

    const maxQty = Math.min(200, Math.max(0, Math.round(Number(body.stockOrCapacity ?? 10))));
    const storeFee =
      typeof body.storeDeliveryFee === 'number' &&
      Number.isFinite(body.storeDeliveryFee) &&
      body.storeDeliveryFee >= 0 &&
      body.storeDeliveryFee <= 100000
        ? Math.round(body.storeDeliveryFee)
        : existingEntry?.storeDeliveryFee;

    const updatedEntry: ServerCatalogEntry = {
      id: listingId,
      kind,
      unitPrice: Math.round(body.price),
      depositUnitAmount:
        kind === 'rental' &&
        typeof body.depositAmount === 'number' &&
        Number.isFinite(body.depositAmount) &&
        body.depositAmount > 0
          ? Math.min(5000000, Math.round(body.depositAmount))
          : 0,
      title: sanitizePlainText(body.title, 160, 'Article Partenaire'),
      maxQty: Math.max(1, maxQty),
      ownerUserId: existingEntry?.ownerUserId || authResult.user.uid,
      ownerName: sanitizePlainText(
        body.ownerName,
        80,
        existingEntry?.ownerName || 'Partenaire MANGOREMA',
      ),
      storeId:
        typeof body.storeId === 'string' && SHORT_ID_RE.test(body.storeId.trim())
          ? body.storeId.trim()
          : existingEntry?.storeId,
      storeName: sanitizePlainText(body.storeName, 100, existingEntry?.storeName || ''),
      deliveryAvailable:
        typeof body.deliveryAvailable === 'boolean'
          ? body.deliveryAvailable
          : existingEntry?.deliveryAvailable ?? true,
      storeDeliveryFee: storeFee,
    };

    store.upsertVendorCatalogEntry(updatedEntry, maxQty);
    res.json({ ok: true, id: listingId, remainingStock: maxQty });
  });

  app.post('/api/shuttles/register', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification Google requise pour enregistrer une navette.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }

    const body = req.body as {
      id?: unknown;
      title?: unknown;
      price?: unknown;
      totalSeats?: unknown;
      bookedSeats?: unknown;
      ownerName?: unknown;
      stopPrices?: unknown;
    };

    const shuttleId = typeof body.id === 'string' ? body.id.trim() : '';
    if (!VALID_ID_RE.test(shuttleId)) {
      res.status(400).json({ error: 'Identifiant navette invalide.' });
      return;
    }
    if (SEEDED_CATALOG_IDS.has(shuttleId)) {
      res.status(403).json({
        error: 'Impossible de modifier une ligne officielle MANGOREMA.',
      });
      return;
    }

    const existingEntry = store.getCatalogEntry(shuttleId);
    if (
      existingEntry &&
      existingEntry.ownerUserId &&
      existingEntry.ownerUserId !== authResult.user.uid &&
      !isAdminUser(authResult.user)
    ) {
      res.status(403).json({
        error: 'Vous ne pouvez modifier que vos propres lignes de navettes.',
      });
      return;
    }

    const cleanTitle = sanitizePlainText(body.title, 120);
    if (cleanTitle.length < 3) {
      res.status(400).json({ error: 'Nom de ligne navette invalide (min. 3 caractères).' });
      return;
    }
    const unitPrice =
      typeof body.price === 'number' && Number.isFinite(body.price) ? Math.round(body.price) : -1;
    if (unitPrice < 0 || unitPrice > 10_000_000) {
      res.status(400).json({ error: 'Tarif navette invalide.' });
      return;
    }

    const totalSeats =
      typeof body.totalSeats === 'number' && Number.isFinite(body.totalSeats)
        ? Math.max(1, Math.min(60, Math.round(body.totalSeats)))
        : 15;
    const bookedSeats =
      typeof body.bookedSeats === 'number' && Number.isFinite(body.bookedSeats)
        ? Math.max(0, Math.min(totalSeats, Math.round(body.bookedSeats)))
        : 0;
    const remainingSeats = Math.max(0, totalSeats - bookedSeats);

    const stopPrices: Record<string, number> = {};
    if (body.stopPrices && typeof body.stopPrices === 'object' && !Array.isArray(body.stopPrices)) {
      for (const [stopId, rawStopPrice] of Object.entries(
        body.stopPrices as Record<string, unknown>,
      )) {
        if (!VALID_ID_RE.test(stopId)) continue;
        if (
          typeof rawStopPrice === 'number' &&
          Number.isFinite(rawStopPrice) &&
          rawStopPrice >= 0 &&
          rawStopPrice <= 10_000_000
        ) {
          stopPrices[stopId] = Math.round(rawStopPrice);
        }
      }
    }

    const updatedEntry: ServerCatalogEntry = {
      id: shuttleId,
      kind: 'shuttle',
      title: cleanTitle,
      unitPrice,
      maxQty: totalSeats,
      ownerUserId: existingEntry?.ownerUserId || authResult.user.uid,
      ownerName: sanitizePlainText(
        body.ownerName,
        80,
        authResult.user.email || 'Transporteur Partenaire',
      ),
      stopPrices: Object.keys(stopPrices).length > 0 ? stopPrices : undefined,
    };

    store.upsertVendorCatalogEntry(updatedEntry, remainingSeats);
    res.json({ ok: true, id: shuttleId, remainingStock: remainingSeats });
  });

  app.post('/api/payments/register-offer', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour émettre une offre personnalisée.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }

    const body = req.body as {
      id?: unknown;
      listingId?: unknown;
      recipientUserId?: unknown;
      offerPrice?: unknown;
      discountPercent?: unknown;
      status?: unknown;
      expiresAtMs?: unknown;
    };

    const offerId = typeof body.id === 'string' ? body.id.trim() : '';
    const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
    const recipientUserId =
      typeof body.recipientUserId === 'string' ? body.recipientUserId.trim() : '';
    const offerPrice =
      typeof body.offerPrice === 'number' && Number.isFinite(body.offerPrice)
        ? Math.round(body.offerPrice)
        : -1;
    const expiresAtMs =
      typeof body.expiresAtMs === 'number' && Number.isFinite(body.expiresAtMs)
        ? Math.round(body.expiresAtMs)
        : 0;

    if (
      !VALID_ID_RE.test(offerId) ||
      !VALID_ID_RE.test(listingId) ||
      !VALID_ID_RE.test(recipientUserId)
    ) {
      res.status(400).json({ error: 'Identifiants d’offre personnalisée invalides.' });
      return;
    }
    if (recipientUserId === authResult.user.uid) {
      res.status(400).json({
        error: 'Vous ne pouvez pas vous envoyer une offre à vous-même.',
      });
      return;
    }

    const catalogEntry = store.getCatalogEntry(listingId);
    if (!catalogEntry) {
      res.status(404).json({
        error: 'Article introuvable ou non encore validé dans le catalogue.',
      });
      return;
    }
    if (
      catalogEntry.ownerUserId &&
      catalogEntry.ownerUserId !== authResult.user.uid &&
      !isAdminUser(authResult.user)
    ) {
      res.status(403).json({
        error: 'Vous ne pouvez créer une offre que sur vos propres produits.',
      });
      return;
    }
    if (offerPrice < 0 || offerPrice >= catalogEntry.unitPrice) {
      res.status(400).json({
        error: 'Le prix promotionnel doit être inférieur au tarif catalogue.',
      });
      return;
    }

    const validStatus: ServerStoreOffer['status'] =
      body.status === 'ACCEPTED' || body.status === 'DECLINED' || body.status === 'CANCELLED'
        ? body.status
        : 'ACTIVE';

    const existing = store.getOffer(offerId);
    if (
      existing &&
      existing.storeOwnerId !== authResult.user.uid &&
      !isAdminUser(authResult.user)
    ) {
      res.status(403).json({ error: 'Accès refusé sur cette offre.' });
      return;
    }
    if (existing && existing.status !== 'ACTIVE') {
      res.status(409).json({
        error: 'Cette offre personnalisée a déjà été clôturée et ne peut plus être modifiée.',
      });
      return;
    }

    const serverOffer: ServerStoreOffer = {
      id: offerId,
      storeOwnerId: existing?.storeOwnerId || authResult.user.uid,
      recipientUserId,
      listingId,
      originalPrice: catalogEntry.unitPrice,
      offerPrice,
      discountPercent: Math.max(1, Math.min(90, Math.round(Number(body.discountPercent || 10)))),
      status: validStatus,
      expiresAtMs: Math.max(Date.now() + 3600000, expiresAtMs),
    };

    store.saveOffer(serverOffer);
    res.json({ ok: true, id: offerId });
  });

  app.post('/api/payments/update-offer-status', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({ error: 'Authentification requise.' });
      return;
    }
    const body = req.body as { id?: unknown; status?: unknown };
    const offerId = typeof body.id === 'string' ? body.id.trim() : '';
    const nextStatus = body.status;
    if (!VALID_ID_RE.test(offerId)) {
      res.status(400).json({ error: 'Identifiant offre invalide.' });
      return;
    }
    const existing = store.getOffer(offerId);
    if (!existing) {
      res.json({ ok: true });
      return;
    }
    const isOwner = existing.storeOwnerId === authResult.user.uid;
    const isRecipient = existing.recipientUserId === authResult.user.uid;
    if (!isOwner && !isRecipient && !isAdminUser(authResult.user)) {
      res.status(403).json({ error: 'Accès refusé.' });
      return;
    }
    if (existing.status !== 'ACTIVE') {
      res.status(409).json({ error: 'Cette offre a déjà été clôturée.' });
      return;
    }
    if (
      (nextStatus === 'CANCELLED' && (isOwner || isAdminUser(authResult.user))) ||
      ((nextStatus === 'ACCEPTED' || nextStatus === 'DECLINED') &&
        (isRecipient || isAdminUser(authResult.user)))
    ) {
      existing.status = nextStatus;
      store.saveOffer(existing);
    }
    res.json({ ok: true });
  });

  app.post('/api/payments/checkout', async (req: Request, res: Response) => {
    try {
      const authResult = await verifyRequestAuth(req);
      if (authResult.status === 'invalid') {
        res.status(401).json({ error: 'Jeton d’authentification invalide ou expiré.' });
        return;
      }
      if (process.env.REQUIRE_AUTH_FOR_CHECKOUT === 'true' && authResult.status !== 'ok') {
        res.status(401).json({
          error: 'Veuillez vous connecter pour finaliser le paiement.',
        });
        return;
      }
      if (authResult.status === 'ok' && !authResult.user.emailVerified) {
        res.status(403).json({
          error: 'Adresse e-mail vérifiée requise pour valider ce paiement.',
        });
        return;
      }

      const effectiveUserId = authResult.status === 'ok' ? authResult.user.uid : 'guest';

      const body = req.body as {
        idempotencyKey?: string;
        paymentMethod?: 'AIRTEL' | 'MOOV' | 'GHETTOPAY' | 'CARD';
        paymentFlow?: string;
        simulateMode?: string;
        payerPhone?: string;
        ussdPin?: string;
        cardNumber?: string;
        cardExpiry?: string;
        cardCvv?: string;
        deliveryZoneId?: string;
        deliveryAddress?: string;
        redeemPointsTierId?: string;
        availableEcoPoints?: number;
        items?: CheckoutItemPayload[];
      };

      const idemKey = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
      if (!idemKey || idemKey.length < 8 || idemKey.length > 128) {
        res.status(400).json({ error: 'Clé d’idempotence transactionnelle manquante.' });
        return;
      }

      const scopedIdemKey = `${effectiveUserId}:${idemKey}`;
      const existingRecord = store.getPaymentByIdempotencyKey(scopedIdemKey);
      if (existingRecord) {
        res.json({
          deduplicated: true,
          record: existingRecord,
          stock: store.getStockSnapshot(),
          ...(effectiveUserId === 'guest'
            ? { orderControlToken: computeGuestOrderControlToken(existingRecord.orderId) }
            : {}),
        });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
        res.status(400).json({
          error: 'Le panier unifié est vide ou dépasse la limite autorisée.',
        });
        return;
      }

      const method = body.paymentMethod;
      if (method !== 'AIRTEL' && method !== 'MOOV' && method !== 'GHETTOPAY' && method !== 'CARD') {
        res.status(400).json({ error: 'Mode de paiement non supporté.' });
        return;
      }

      const totalsResult = calculateAuthoritativeTotals({
        items: body.items,
        getCatalogEntry: store.getCatalogEntry,
        getAvailableStock: store.getAvailableStock,
        getOffer: store.getOffer,
        enforceStock: true,
        buyerUid: effectiveUserId,
      });

      if (totalsResult.ok === false) {
        res.status(400).json({ error: totalsResult.error });
        return;
      }

      const {
        itemsSubtotal,
        depositTotal,
        requiresDelivery,
        storeDeliveryFees,
        lines,
        vendorSplits,
        appliedOfferIds,
      } = totalsResult;

      const selectedZone = resolveDeliveryZone(
        typeof body.deliveryZoneId === 'string' ? body.deliveryZoneId : undefined,
      );
      const deliveryFee = computeMarketplaceDeliveryFee({
        requiresDelivery,
        deliveryZoneId: selectedZone.id,
        storeDeliveryFees,
      });

      const cleanDeliveryAddr = sanitizePlainText(body.deliveryAddress, 200);
      if (requiresDelivery && cleanDeliveryAddr.length < 4) {
        res.status(400).json({
          error: 'Veuillez indiquer votre quartier / point de repère pour la livraison.',
        });
        return;
      }

      const rawPointsTierId =
        typeof body.redeemPointsTierId === 'string' ? body.redeemPointsTierId.trim() : '';
      let verifiedEcoPoints = 0;
      if (effectiveUserId !== 'guest' && rawPointsTierId) {
        const idToken = extractBearerToken(req);
        if (idToken) {
          verifiedEcoPoints = await fetchUserEcoPointsFromFirestore(
            effectiveUserId,
            idToken,
          );
        }
      }
      const pointsRedemption =
        effectiveUserId !== 'guest' && rawPointsTierId && verifiedEcoPoints > 0
          ? computeDiscountForPointsTier({
              tierId: rawPointsTierId,
              availablePoints: verifiedEcoPoints,
              eligibleSubtotalXaf: itemsSubtotal,
            })
          : { tier: null, discountXaf: 0, pointsToSpend: 0 };

      const pointsDiscountXaf = pointsRedemption.discountXaf;
      const pointsRedeemed = pointsRedemption.pointsToSpend;
      const pointsTierId = pointsRedemption.tier?.id;
      const netItemsSubtotal = Math.max(0, itemsSubtotal - pointsDiscountXaf);

      const grandTotalCharged = netItemsSubtotal + deliveryFee;
      const gatewayResult = await executeExternalPaymentBridge({
        method,
        amountXaf: grandTotalCharged,
        currency: 'XAF',
        idempotencyKey: scopedIdemKey,
        payerPhone: body.payerPhone,
        ussdPin: body.ussdPin,
        paymentFlow: body.paymentFlow,
        simulateMode: body.simulateMode,
        cardNumber: body.cardNumber,
        cardExpiry: body.cardExpiry,
        cardCvv: body.cardCvv,
      });

      if (gatewayResult.ok === false) {
        res.status(gatewayResult.statusCode).json({
          error: gatewayResult.error,
          paymentStatus: 'FAILED',
        });
        return;
      }

      const platformCommission = Math.round(netItemsSubtotal * 0.1);
      const vendorNetAmount = Math.max(0, netItemsSubtotal - platformCommission);

      const adjustedVendorSplits =
        pointsDiscountXaf > 0 && itemsSubtotal > 0
          ? vendorSplits.map((split) => {
              const netGross = Math.max(
                0,
                Math.round(split.grossSubtotal * (netItemsSubtotal / itemsSubtotal)),
              );
              const splitComm = Math.round(netGross * 0.1);
              return {
                ...split,
                grossSubtotal: netGross,
                commissionAmount: splitComm,
                netAmount: Math.max(0, netGross - splitComm),
              };
            })
          : vendorSplits;

      const now = Date.now();
      const orderId = `ord-${now}-${crypto.randomInt(100, 1000)}`;
      const refNumber = `MANG-${method}-${crypto.randomInt(100000, 1000000)}`;
      const receiptHash = signReceiptHash(orderId, refNumber, grandTotalCharged, idemKey);
      const timestamp = new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const record: ServerPaymentRecord = {
        orderId,
        refNumber,
        idempotencyKey: idemKey,
        userId: effectiveUserId,
        itemsSubtotal,
        deliveryFee,
        depositTotal,
        platformCommission,
        vendorNetAmount,
        grandTotalCharged,
        paymentMethod: method,
        paymentStatus: gatewayResult.outcome,
        fulfillmentStatus: gatewayResult.outcome === 'PENDING' ? 'PENDING_VENDOR' : 'CONFIRMED',
        payerLabel: gatewayResult.payerLabel,
        deliveryZoneId: requiresDelivery ? selectedZone.id : undefined,
        deliveryZoneLabel: requiresDelivery ? selectedZone.shortLabel : undefined,
        deliveryAddress: requiresDelivery ? cleanDeliveryAddr : undefined,
        ussdPushRef: gatewayResult.ussdPushRef,
        ussdDialCode: gatewayResult.ussdDialCode,
        vendorSplits: adjustedVendorSplits,
        receiptHash,
        timestamp,
        gatewayMode: gatewayResult.gatewayMode,
        externalTransactionId: gatewayResult.externalTransactionId,
        ...(pointsDiscountXaf > 0
          ? { pointsDiscountXaf, pointsRedeemed, pointsTierId }
          : {}),
      };

      const fulfillments: VendorOrderFulfillment[] = adjustedVendorSplits.map((split) => {
        const vendorLines = lines.filter(
          (l) => (l.entry.ownerUserId || 'mangorema_official') === split.vendorUserId,
        );
        return {
          orderId,
          refNumber,
          vendorUserId: split.vendorUserId,
          vendorName: split.vendorName,
          buyerUserId: effectiveUserId,
          buyerDisplayLabel: gatewayResult.payerLabel,
          deliveryZoneLabel: requiresDelivery ? selectedZone.shortLabel : undefined,
          deliveryAddress: requiresDelivery ? cleanDeliveryAddr : undefined,
          items: vendorLines.map((vl) => ({
            refId: vl.entry.id,
            kind: vl.entry.kind,
            title: vl.entry.title,
            quantity: vl.qty,
            rentalDays: vl.item.rentalDays,
            fulfillmentMode: vl.item.fulfillmentMode || 'IN_PERSON',
            lineTotal: vl.lineSubtotal,
            depositHeld: vl.lineDeposit,
          })),
          grossSubtotal: split.grossSubtotal,
          commissionAmount: split.commissionAmount,
          netAmount: split.netAmount,
          depositHeld: split.depositHeld,
          paymentMethod: method,
          paymentStatus: record.paymentStatus,
          fulfillmentStatus: record.fulfillmentStatus,
          timestamp,
          receiptHash,
        };
      });

      store.commitCheckoutTransaction({
        scopedIdemKey,
        record,
        items: body.items,
        appliedOfferIds,
        fulfillments,
      });

      res.json({
        deduplicated: false,
        record,
        stock: store.getStockSnapshot(),
        ...(effectiveUserId === 'guest'
          ? { orderControlToken: computeGuestOrderControlToken(orderId) }
          : {}),
      });
    } catch (err: unknown) {
      console.error('[/api/payments/checkout] Error:', err);
      res.status(500).json({ error: 'Erreur serveur lors de la vérification du paiement.' });
    }
  });

  app.post('/api/payments/confirm-pending', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status === 'invalid') {
      res.status(401).json({ error: 'Jeton d’authentification invalide ou expiré.' });
      return;
    }

    const { orderId, orderControlToken } = req.body as {
      orderId?: unknown;
      orderControlToken?: unknown;
    };
    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    const record = VALID_ID_RE.test(cleanOrderId)
      ? store.getPaymentByOrderId(cleanOrderId)
      : undefined;
    if (!record) {
      res.status(404).json({ error: 'Transaction en attente introuvable.' });
      return;
    }

    if (record.userId === 'guest') {
      const adminAuthorized = authResult.status === 'ok' && isAdminUser(authResult.user);
      const tokenAuthorized = verifyGuestOrderControlToken(cleanOrderId, orderControlToken);
      if (!adminAuthorized && !tokenAuthorized) {
        res.status(403).json({
          error: 'Jeton de contrôle requis pour confirmer cette commande.',
        });
        return;
      }
    } else {
      if (authResult.status !== 'ok') {
        res.status(401).json({
          error: 'Authentification requise pour confirmer cette transaction.',
        });
        return;
      }
      if (
        !authResult.user.emailVerified ||
        (record.userId !== authResult.user.uid && !isAdminUser(authResult.user))
      ) {
        res.status(403).json({
          error: 'Vous n’êtes pas autorisé à confirmer cette commande.',
        });
        return;
      }
    }

    if (record.paymentStatus === 'REFUNDED') {
      res.status(409).json({ error: 'Cette commande a déjà été remboursée.' });
      return;
    }

    const adminCaller = authResult.status === 'ok' && isAdminUser(authResult.user);
    if ((IS_PRODUCTION || record.gatewayMode === 'LIVE_GATEWAY') && !adminCaller) {
      res.status(403).json({
        error:
          'La confirmation d’un paiement en attente doit être validée par l’opérateur (webhook signé).',
      });
      return;
    }

    record.paymentStatus = 'CONFIRMED';
    record.fulfillmentStatus = 'CONFIRMED';
    store.updateOrderStatusAndFulfillments(record);
    res.json({ ok: true, record });
  });

  app.post('/api/payments/webhook/:provider', (req: Request, res: Response) => {
    if (!PAYMENT_WEBHOOK_SECRET) {
      res.status(503).json({
        error: 'Webhook paiement non activé (PAYMENT_WEBHOOK_SECRET absent côté serveur).',
      });
      return;
    }
    const sigHeader = req.headers['x-mangorema-signature'];
    const signature = typeof sigHeader === 'string' ? sigHeader.trim() : '';
    const rawBodyBuf = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!rawBodyBuf || rawBodyBuf.length === 0) {
      res.status(400).json({ error: 'Corps webhook manquant.' });
      return;
    }
    const expectedSig = crypto
      .createHmac('sha256', PAYMENT_WEBHOOK_SECRET)
      .update(rawBodyBuf)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ error: 'Signature webhook invalide.' });
      return;
    }

    const { orderId, status } = req.body as { orderId?: unknown; status?: unknown };
    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    const record = VALID_ID_RE.test(cleanOrderId)
      ? store.getPaymentByOrderId(cleanOrderId)
      : undefined;
    if (!record) {
      res.status(404).json({ error: 'Commande webhook introuvable.' });
      return;
    }
    if (record.paymentStatus === 'REFUNDED') {
      res.status(409).json({ error: 'Cette commande est déjà remboursée (état terminal).' });
      return;
    }

    if (status === 'CONFIRMED') {
      record.paymentStatus = 'CONFIRMED';
      if (record.fulfillmentStatus === 'PENDING_VENDOR') {
        record.fulfillmentStatus = 'CONFIRMED';
      }
    } else if (status === 'FAILED' || status === 'REFUNDED') {
      record.paymentStatus = status;
      record.fulfillmentStatus = status === 'REFUNDED' ? 'REFUNDED' : 'CANCELLED';
      if (status === 'REFUNDED') {
        record.refundedAtLabel = new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        const orderFulfillments = store.getFulfillmentsForOrder(cleanOrderId);
        for (const vf of orderFulfillments) {
          store.restoreStockForItems(
            vf.items.map((it) => ({
              refId: it.refId,
              kind: it.kind,
              quantity: it.quantity,
            })),
          );
        }
      }
    } else {
      res.status(400).json({ error: 'Statut webhook non reconnu.' });
      return;
    }

    store.updateOrderStatusAndFulfillments(record);
    res.json({ ok: true, orderId: cleanOrderId, paymentStatus: record.paymentStatus });
  });

  app.post('/api/payments/refund', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status === 'invalid') {
      res.status(401).json({ error: 'Jeton d’authentification invalide ou expiré.' });
      return;
    }

    const { orderId, reason, orderControlToken, items } = req.body as {
      orderId?: unknown;
      reason?: unknown;
      orderControlToken?: unknown;
      items?: CheckoutItemPayload[];
    };
    const cleanOrderId = typeof orderId === 'string' ? orderId.trim() : '';
    if (!VALID_ID_RE.test(cleanOrderId)) {
      res.status(400).json({
        error: 'Identifiant de commande invalide pour le remboursement.',
      });
      return;
    }

    const existing = store.getPaymentByOrderId(cleanOrderId);
    if (existing && existing.paymentStatus === 'REFUNDED') {
      res.status(409).json({ error: 'Remboursement déjà effectué pour cette commande.' });
      return;
    }

    const cleanReason = sanitizePlainText(
      reason,
      200,
      'Annulation / retour matériel validé',
    );
    const refundedAtLabel = new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (existing) {
      const orderFulfillments = store.getFulfillmentsForOrder(cleanOrderId);
      const vendorAuthorized =
        authResult.status === 'ok' &&
        authResult.user.emailVerified &&
        orderFulfillments.some((vf) => vf.vendorUserId === authResult.user.uid);

      if (existing.userId === 'guest') {
        const adminAuthorized = authResult.status === 'ok' && isAdminUser(authResult.user);
        const tokenAuthorized = verifyGuestOrderControlToken(cleanOrderId, orderControlToken);
        if (!adminAuthorized && !vendorAuthorized && !tokenAuthorized) {
          res.status(403).json({
            error: 'Jeton de contrôle requis pour rembourser cette commande.',
          });
          return;
        }
      } else {
        if (authResult.status !== 'ok') {
          res.status(401).json({
            error: 'Authentification requise pour effectuer un remboursement.',
          });
          return;
        }
        if (
          !authResult.user.emailVerified ||
          (existing.userId !== authResult.user.uid &&
            !vendorAuthorized &&
            !isAdminUser(authResult.user))
        ) {
          res.status(403).json({
            error: 'Vous n’êtes pas autorisé à rembourser cette commande.',
          });
          return;
        }
      }

      existing.paymentStatus = 'REFUNDED';
      existing.fulfillmentStatus = 'REFUNDED';
      existing.refundReason = cleanReason;
      existing.refundedAtLabel = refundedAtLabel;

      store.updateOrderStatusAndFulfillments(existing);

      if (orderFulfillments.length > 0) {
        for (const vf of orderFulfillments) {
          store.restoreStockForItems(
            vf.items.map((it) => ({
              refId: it.refId,
              kind: it.kind,
              quantity: it.quantity,
            })),
          );
        }
      } else if (Array.isArray(items) && items.length > 0) {
        store.restoreStockForItems(items);
      }

      res.json({
        ok: true,
        orderId: cleanOrderId,
        paymentStatus: 'REFUNDED',
        fulfillmentStatus: 'REFUNDED',
        refundRef: `RMB-${crypto.randomInt(100000, 1000000)}`,
        refundedAmount: existing.grandTotalCharged,
        refundedDeposit: existing.depositTotal,
        refundedAtLabel,
      });
      return;
    }

    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour rembourser une commande archivée.',
      });
      return;
    }
    if (!authResult.user.emailVerified || !isAdminUser(authResult.user)) {
      res.status(403).json({
        error: 'Seul un administrateur vérifié peut rembourser une commande archivée introuvable.',
      });
      return;
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      res.status(404).json({
        error: 'Commande introuvable ou détails articles requis pour vérification.',
      });
      return;
    }

    const totalsResult = calculateAuthoritativeTotals({
      items,
      getCatalogEntry: store.getCatalogEntry,
      getAvailableStock: store.getAvailableStock,
      getOffer: store.getOffer,
      enforceStock: false,
    });
    if (totalsResult.ok === false) {
      res.status(400).json({ error: totalsResult.error });
      return;
    }

    const archivedDeliveryFee = computeMarketplaceDeliveryFee({
      requiresDelivery: totalsResult.requiresDelivery,
      storeDeliveryFees: totalsResult.storeDeliveryFees,
    });
    const recomputedGrandTotal = totalsResult.itemsSubtotal + archivedDeliveryFee;
    const refundRef = `RMB-${crypto.randomInt(100000, 1000000)}`;

    store.savePaymentRecord(`refund:${cleanOrderId}`, {
      orderId: cleanOrderId,
      refNumber: cleanOrderId,
      idempotencyKey: `refund-${cleanOrderId}`,
      userId: authResult.user.uid,
      itemsSubtotal: totalsResult.itemsSubtotal,
      deliveryFee: archivedDeliveryFee,
      depositTotal: totalsResult.depositTotal,
      platformCommission: Math.round(totalsResult.itemsSubtotal * 0.1),
      vendorNetAmount: Math.max(
        0,
        totalsResult.itemsSubtotal - Math.round(totalsResult.itemsSubtotal * 0.1),
      ),
      grandTotalCharged: recomputedGrandTotal,
      paymentMethod: 'AIRTEL',
      paymentStatus: 'REFUNDED',
      fulfillmentStatus: 'REFUNDED',
      payerLabel: 'Vérifié',
      receiptHash: signReceiptHash(
        cleanOrderId,
        cleanOrderId,
        recomputedGrandTotal,
        `refund-${cleanOrderId}`,
      ),
      timestamp: refundedAtLabel,
      refundReason: cleanReason,
      refundedAtLabel,
    });

    res.json({
      ok: true,
      orderId: cleanOrderId,
      paymentStatus: 'REFUNDED',
      fulfillmentStatus: 'REFUNDED',
      refundRef,
      refundedAmount: recomputedGrandTotal,
      refundedDeposit: totalsResult.depositTotal,
      refundedAtLabel,
    });
  });

  app.get('/api/vendor/orders', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour consulter les commandes partenaire.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }
    const admin = isAdminUser(authResult.user);
    const scopedOrders = store.getFulfillmentsForVendor(authResult.user.uid, admin);
    res.json({ orders: scopedOrders });
  });

  app.post('/api/vendor/orders/:orderId/status', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({ error: 'Authentification requise.' });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }

    const cleanOrderId = typeof req.params.orderId === 'string' ? req.params.orderId.trim() : '';
    const nextStatusRaw = (req.body as { fulfillmentStatus?: unknown })?.fulfillmentStatus;
    if (
      !VALID_ID_RE.test(cleanOrderId) ||
      typeof nextStatusRaw !== 'string' ||
      !ALLOWED_VENDOR_STATUSES.has(nextStatusRaw as FulfillmentStatus)
    ) {
      res.status(400).json({ error: 'Identifiant commande ou statut logistique invalide.' });
      return;
    }
    const nextStatus = nextStatusRaw as FulfillmentStatus;
    const admin = isAdminUser(authResult.user);

    const result = store.updateVendorFulfillmentsStatus({
      orderId: cleanOrderId,
      uid: authResult.user.uid,
      includeOfficial: admin,
      nextStatus,
    });

    if (result.conflictRefunded) {
      res.status(409).json({
        error: 'Impossible de modifier une commande déjà remboursée.',
      });
      return;
    }
    if (result.updated.length === 0) {
      res.status(404).json({ error: 'Commande partenaire introuvable pour ce compte.' });
      return;
    }

    res.json({ ok: true, splits: result.updated });
  });

  // =========================================================================
  // API ROUTE 4: Phone Number OTP Verification (Server-Side HMAC + Rate Limit)
  // =========================================================================
  const phoneOtpChallenges = new Map<string, PhoneOtpChallenge>();
  app.use('/api/verification', createIpRateLimiter(12, 60_000));

  app.post('/api/verification/phone/request', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour vérifier votre numéro de téléphone.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }

    const body = req.body as { phone?: unknown };
    const normalized = normalizePhoneNumber(body?.phone);
    if (!normalized) {
      res.status(400).json({
        error: 'Numéro de téléphone invalide. Exemple au Gabon : +241 74 12 34 56 ou 074 12 34 56.',
      });
      return;
    }

    const now = Date.now();
    if (phoneOtpChallenges.size > 2000) {
      for (const [k, v] of phoneOtpChallenges.entries()) {
        if (v.expiresAt <= now) phoneOtpChallenges.delete(k);
      }
    }

    const existing = phoneOtpChallenges.get(authResult.user.uid);
    if (existing && now - existing.lastSentAt < 30_000) {
      const waitSec = Math.ceil((30_000 - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({
        error: `Veuillez patienter ${waitSec}s avant de redemander un code SMS.`,
      });
      return;
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const challenge: PhoneOtpChallenge = {
      codeHash: hashOtpCode(authResult.user.uid, normalized.e164, code),
      normalizedPhone: normalized.e164,
      displayPhone: normalized.display,
      expiresAt: now + 10 * 60_000,
      attempts: 0,
      lastSentAt: now,
    };
    phoneOtpChallenges.set(authResult.user.uid, challenge);

    const maskedPhone =
      normalized.e164.length > 6
        ? `${normalized.e164.slice(0, 4)} •••• ${normalized.e164.slice(-2)}`
        : normalized.e164;

    const webhookUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
    if (webhookUrl && isSafeExternalHttpsWebhook(webhookUrl)) {
      try {
        const smsRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: normalized.e164,
            message: `MANGOREMA : Votre code de vérification est ${code} (valable 10 min).`,
            brand: 'MANGOREMA',
          }),
          signal: AbortSignal.timeout(8000),
          redirect: 'error',
        });
        if (smsRes.ok) {
          res.json({
            ok: true,
            deliveryMode: 'SMS_GATEWAY',
            normalizedPhone: normalized.display,
            maskedPhone,
            expiresInSeconds: 600,
          });
          return;
        }
      } catch (err) {
        console.warn('[phone-otp] SMS webhook fallback to preview mode:', err);
      }
    }

    if (IS_PRODUCTION) {
      phoneOtpChallenges.delete(authResult.user.uid);
      res.status(503).json({
        error: 'Passerelle SMS non configurée en production (SMS_WEBHOOK_URL manquant).',
      });
      return;
    }

    res.json({
      ok: true,
      deliveryMode: 'PREVIEW_SMS',
      normalizedPhone: normalized.display,
      maskedPhone,
      expiresInSeconds: 600,
      previewOtpCode: code,
    });
  });

  app.post('/api/verification/phone/confirm', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req);
    if (authResult.status !== 'ok') {
      res.status(401).json({
        error: 'Authentification requise pour confirmer le code SMS.',
      });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Adresse e-mail vérifiée requise.' });
      return;
    }

    const body = req.body as { phone?: unknown; code?: unknown };
    const normalized = normalizePhoneNumber(body?.phone);
    const cleanCode =
      typeof body?.code === 'string' ? body.code.replace(/\s+/g, '').trim() : '';

    if (!normalized || !/^\d{6}$/.test(cleanCode)) {
      res.status(400).json({
        error: 'Veuillez saisir le code de vérification à 6 chiffres.',
      });
      return;
    }

    const challenge = phoneOtpChallenges.get(authResult.user.uid);
    if (!challenge) {
      res.status(400).json({
        error: 'Aucun code SMS actif. Veuillez demander un nouveau code.',
      });
      return;
    }
    if (Date.now() > challenge.expiresAt) {
      phoneOtpChallenges.delete(authResult.user.uid);
      res.status(400).json({
        error: 'Ce code SMS a expiré. Demandez un nouveau code.',
      });
      return;
    }
    if (challenge.normalizedPhone !== normalized.e164) {
      res.status(400).json({
        error: 'Le numéro ne correspond pas à la demande de code en cours.',
      });
      return;
    }
    if (challenge.attempts >= 5) {
      phoneOtpChallenges.delete(authResult.user.uid);
      res.status(429).json({
        error: 'Trop de tentatives incorrectes. Veuillez redemander un code.',
      });
      return;
    }

    const suppliedHash = hashOtpCode(authResult.user.uid, normalized.e164, cleanCode);
    const bufA = Buffer.from(suppliedHash, 'utf8');
    const bufB = Buffer.from(challenge.codeHash, 'utf8');
    const valid = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);

    if (!valid) {
      challenge.attempts += 1;
      const remaining = Math.max(0, 5 - challenge.attempts);
      res.status(400).json({
        error:
          remaining > 0
            ? `Code SMS incorrect (${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}).`
            : 'Nombre maximal de tentatives atteint. Demandez un nouveau code.',
      });
      return;
    }

    phoneOtpChallenges.delete(authResult.user.uid);
    const verifiedAtLabel = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    res.json({
      ok: true,
      verifiedPhone: challenge.displayPhone,
      e164Phone: challenge.normalizedPhone,
      verifiedAtLabel,
    });
  });

  // =========================================================================
  // HTTP Server + Vite Middleware (Dev) or Static Assets (Prod)
  // =========================================================================
  const httpServer = http.createServer(app);
  const isHmrDisabled = process.env.DISABLE_HMR === 'true';
  const isCloudRun = Boolean(process.env.K_SERVICE || process.env.K_REVISION);
  const isProduction = process.env.NODE_ENV === 'production' || isCloudRun;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
        ...(isHmrDisabled ? { ws: false } : {}),
      },
      appType: 'spa',
    });

    if (isHmrDisabled) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
    } else {
      console.warn(`[server] Production build directory not found at ${distPath}`);
    }
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndexPath)) {
        res.sendFile(distIndexPath);
      } else {
        res.status(503).send('Application build is not available.');
      }
    });
  }

  attachCommunityWebSocketServer({ httpServer, isHmrDisabled });

  process.on('SIGTERM', () => {
    store.close();
    process.exit(0);
  });

  httpServer.on('error', (err) => {
    console.error('HTTP server failed to bind:', err);
    process.exit(1);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `MANGOREMA full-stack server (${isProduction ? 'production' : 'development'}) + SQLite + WS running on http://0.0.0.0:${PORT}`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
