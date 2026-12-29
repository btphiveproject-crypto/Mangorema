/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const ADMIN_EMAIL = 'stephaneakagah@gmail.com';
export const VALID_ID_RE = /^[a-zA-Z0-9_-]{3,128}$/;
export const SHORT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
export const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHARS_TEST_RE = /[\u0000-\u001F\u007F]/;

export const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.K_SERVICE || process.env.K_REVISION);

export const PAYMENT_HMAC_SECRET =
  process.env.PAYMENT_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
export const PAYMENT_WEBHOOK_SECRET = (process.env.PAYMENT_WEBHOOK_SECRET || '').trim();

let FIREBASE_PROJECT_ID = '';
let FIRESTORE_DATABASE_ID = '(default)';
try {
  const cfgRaw = fs.readFileSync(
    path.resolve(ROOT_DIR, 'firebase-applet-config.json'),
    'utf8',
  );
  const parsedCfg = JSON.parse(cfgRaw) as {
    projectId?: string;
    firestoreDatabaseId?: string;
  };
  FIREBASE_PROJECT_ID =
    typeof parsedCfg.projectId === 'string' ? parsedCfg.projectId.trim() : '';
  FIRESTORE_DATABASE_ID =
    typeof parsedCfg.firestoreDatabaseId === 'string' && parsedCfg.firestoreDatabaseId.trim()
      ? parsedCfg.firestoreDatabaseId.trim()
      : '(default)';
} catch {
  FIREBASE_PROJECT_ID = '';
  FIRESTORE_DATABASE_ID = '(default)';
}

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

export type AuthCheckResult =
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'ok'; user: VerifiedFirebaseUser };

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedFirebaseCerts: Record<string, string> = {};
let firebaseCertsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < firebaseCertsExpiresAt && Object.keys(cachedFirebaseCerts).length > 0) {
    return cachedFirebaseCerts;
  }
  const resp = await fetch(FIREBASE_CERTS_URL);
  if (!resp.ok) {
    if (Object.keys(cachedFirebaseCerts).length > 0) {
      return cachedFirebaseCerts;
    }
    throw new Error('Impossible de récupérer les certificats publics Firebase.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch
    ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1])))
    : 3600;
  cachedFirebaseCerts = certs;
  firebaseCertsExpiresAt = now + maxAgeSec * 1000;
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const json = Buffer.from(padded, 'base64').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(
  token: string,
): Promise<VerifiedFirebaseUser | null> {
  if (!FIREBASE_PROJECT_ID || !token || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (!header || !payload || header.alg !== 'RS256' || !header.kid) {
    return null;
  }

  let certs = await getFirebasePublicCerts();
  let certPem = certs[header.kid];
  if (!certPem) {
    firebaseCertsExpiresAt = 0;
    certs = await getFirebasePublicCerts();
    certPem = certs[header.kid];
    if (!certPem) return null;
  }

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigNormalized = sigB64.replace(/-/g, '+').replace(/_/g, '/');
    const sigPad = sigNormalized + '='.repeat((4 - (sigNormalized.length % 4)) % 4);
    const signatureValid = verifier.verify(certPem, Buffer.from(sigPad, 'base64'));
    if (!signatureValid) return null;
  } catch {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== expectedIssuer ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    typeof payload.auth_time !== 'number' ||
    payload.auth_time > nowSec + 300 ||
    typeof payload.sub !== 'string' ||
    !SHORT_ID_RE.test(payload.sub)
  ) {
    return null;
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
  };
}

export async function verifyRequestAuth(req: Request): Promise<AuthCheckResult> {
  const authHeader = req.headers.authorization;
  if (!authHeader) return { status: 'missing' };
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) return { status: 'invalid' };
  try {
    const user = await verifyFirebaseIdToken(match[1].trim());
    if (!user) return { status: 'invalid' };
    return { status: 'ok', user };
  } catch {
    return { status: 'invalid' };
  }
}

export function isAdminUser(user?: VerifiedFirebaseUser | null): boolean {
  return Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);
}

export function sanitizePlainText(
  value: unknown,
  maxLen: number,
  fallback = '',
): string {
  if (typeof value !== 'string') return fallback;
  const clean = value.replace(CONTROL_CHARS_RE, '').trim();
  return clean ? clean.slice(0, maxLen) : fallback;
}

export function isSafeHttpUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048 || CONTROL_CHARS_TEST_RE.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeStoredMediaUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500 || CONTROL_CHARS_TEST_RE.test(trimmed)) return undefined;
  if (
    trimmed.startsWith('/assets/') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\') &&
    /^\/assets\/[a-zA-Z0-9_./-]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function isSafeExternalHttpsWebhook(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::' ||
      host === '::1' ||
      host === 'metadata.google.internal' ||
      host === 'metadata' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost') ||
      /^0\./.test(host) ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^::ffff:/i.test(host) ||
      /^f[cd][0-9a-f]{2}:/i.test(host) ||
      /^fe[89ab][0-9a-f]:/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match && match[1] ? match[1].trim() : null;
}

export async function fetchUserEcoPointsFromFirestore(
  uid: string,
  idToken: string,
): Promise<number> {
  if (!FIREBASE_PROJECT_ID || !SHORT_ID_RE.test(uid) || !idToken) return 0;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/users/${encodeURIComponent(uid)}`;
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) return 0;
    const data = (await resp.json()) as {
      fields?: {
        ecoPoints?: { integerValue?: string; doubleValue?: number };
      };
    };
    const field = data.fields?.ecoPoints;
    if (!field) return 0;
    const val =
      typeof field.doubleValue === 'number'
        ? field.doubleValue
        : typeof field.integerValue === 'string'
        ? Number(field.integerValue)
        : 0;
    return Number.isFinite(val) && val >= 0 ? Math.min(1_000_000, Math.floor(val)) : 0;
  } catch {
    return 0;
  }
}

export async function fetchListingModerationFromFirestore(
  listingId: string,
  idToken: string,
): Promise<{ exists: boolean; moderationStatus?: string; ownerUserId?: string } | null> {
  if (!FIREBASE_PROJECT_ID || !VALID_ID_RE.test(listingId) || !idToken) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/vendor_listings/${encodeURIComponent(listingId)}`;
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    });
    if (resp.status === 404) return { exists: false };
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      fields?: {
        moderationStatus?: { stringValue?: string };
        ownerUserId?: { stringValue?: string };
      };
    };
    return {
      exists: true,
      moderationStatus: data.fields?.moderationStatus?.stringValue,
      ownerUserId: data.fields?.ownerUserId?.stringValue,
    };
  } catch {
    return null;
  }
}

export function signReceiptHash(
  orderId: string,
  refNumber: string,
  grandTotalCharged: number,
  idemKey: string,
): string {
  const mac = crypto
    .createHmac('sha256', PAYMENT_HMAC_SECRET)
    .update(`${orderId}:${refNumber}:${grandTotalCharged}:${idemKey}`)
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();
  return `SHA256-${mac}`;
}

export function computeGuestOrderControlToken(orderId: string): string {
  return crypto
    .createHmac('sha256', PAYMENT_HMAC_SECRET)
    .update(`guest-order:${orderId}`)
    .digest('hex');
}

export function verifyGuestOrderControlToken(
  orderId: string,
  supplied?: unknown,
): boolean {
  if (typeof supplied !== 'string' || !supplied) return false;
  const expected = computeGuestOrderControlToken(orderId);
  const a = Buffer.from(supplied, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashOtpCode(
  uid: string,
  normalizedPhone: string,
  code: string,
): string {
  return crypto
    .createHmac('sha256', PAYMENT_HMAC_SECRET)
    .update(`phone-otp:${uid}:${normalizedPhone}:${code}`)
    .digest('hex');
}

export function normalizePhoneNumber(
  rawPhone: unknown,
): { e164: string; display: string } | null {
  if (typeof rawPhone !== 'string') return null;
  const stripped = rawPhone.replace(/[\s\-().]/g, '').trim();
  if (!stripped) return null;

  let e164 = stripped;
  if (e164.startsWith('00')) {
    e164 = '+' + e164.slice(2);
  } else if (/^0[1-9]\d{7}$/.test(e164)) {
    // Gabon national format e.g. 074123456 -> +24174123456
    e164 = '+241' + e164.slice(1);
  } else if (/^2410[1-9]\d{7}$/.test(e164)) {
    e164 = '+241' + e164.slice(4);
  } else if (/^241[1-9]\d{7}$/.test(e164)) {
    e164 = '+' + e164;
  } else if (/^\+2410[1-9]\d{7}$/.test(e164)) {
    e164 = '+241' + e164.slice(5);
  } else if (/^[1-9]\d{7}$/.test(e164)) {
    // 8-digit Gabon local format e.g. 74123456
    e164 = '+241' + e164;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(e164)) {
    return null;
  }

  let display = e164;
  if (/^\+241\d{8}$/.test(e164)) {
    const local = e164.slice(4);
    display = `+241 ${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)}`;
  }
  return { e164, display };
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function createIpRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(key);
      }
    }
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const current = buckets.get(ip);
    if (!current || current.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (current.count >= maxRequests) {
      res.status(429).json({
        error:
          'Trop de requêtes effectuées. Veuillez patienter quelques instants avant de réessayer.',
      });
      return;
    }
    current.count += 1;
    next();
  };
}
