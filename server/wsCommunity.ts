/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import type http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ADMIN_EMAIL,
  isSafeStoredMediaUrl,
  sanitizePlainText,
  SHORT_ID_RE,
  verifyFirebaseIdToken,
} from './auth.ts';

const VALID_ROOMS = new Set(['general', 'mondah', 'ivindo', 'pongara', 'cristal']);
const VALID_LIVE_STATUSES = new Set(['ACTIVE', 'PAUSED', 'SOS', 'ENDED']);

interface ClientMeta {
  clientId: string;
  userId?: string;
  isAdmin: boolean;
  authenticated: boolean;
  displayName: string;
  roomId: string;
  isAlive: boolean;
  windowStartMs: number;
  frameCount: number;
}

interface WsLiveLocationSnapshot {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  activityId: string;
  activityTitle: string;
  parkName: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  speedKmh?: number;
  headingDeg?: number;
  status: 'ACTIVE' | 'PAUSED' | 'SOS' | 'ENDED';
  note?: string;
  updatedAtLabel: string;
  updatedAtMs: number;
}

export function attachCommunityWebSocketServer(params: {
  httpServer: http.Server;
  isHmrDisabled: boolean;
}): WebSocketServer {
  const { httpServer, isHmrDisabled } = params;

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (parsed.pathname === '/ws/community') {
        const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
        const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
        if (origin && hostHeader) {
          try {
            const parsedOrigin = new URL(origin);
            if (parsedOrigin.host !== hostHeader) {
              socket.destroy();
              return;
            }
          } catch {
            socket.destroy();
            return;
          }
        }
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      } else if (isHmrDisabled) {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  const clients = new Map<WebSocket, ClientMeta>();
  const liveTelemetry = new Map<string, WsLiveLocationSnapshot>();

  const broadcastPresence = (roomId: string) => {
    const activeNames: string[] = [];
    const seenIds = new Set<string>();

    for (const meta of clients.values()) {
      if (meta.authenticated && meta.userId && meta.roomId === roomId) {
        const key = meta.userId;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          activeNames.push(meta.displayName);
        }
      }
    }

    const payload = JSON.stringify({
      type: 'PRESENCE',
      roomId,
      onlineCount: seenIds.size,
      users: activeNames.slice(0, 12),
    });

    for (const [sock, meta] of clients.entries()) {
      if (sock.readyState === WebSocket.OPEN && meta.authenticated && meta.roomId === roomId) {
        sock.send(payload);
      }
    }
  };

  const broadcastToAdmins = (payload: string) => {
    for (const [sock, sockMeta] of clients.entries()) {
      if (sock.readyState === WebSocket.OPEN && sockMeta.authenticated && sockMeta.isAdmin) {
        sock.send(payload);
      }
    }
  };

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      clientId: `ws-${Date.now()}-${crypto.randomInt(1000, 10000)}`,
      isAdmin: false,
      authenticated: false,
      displayName: 'Explorateur',
      roomId: 'general',
      isAlive: true,
      windowStartMs: Date.now(),
      frameCount: 0,
    };
    clients.set(ws, meta);

    ws.on('pong', () => {
      meta.isAlive = true;
    });

    ws.on('message', async (raw) => {
      try {
        const now = Date.now();
        if (now - meta.windowStartMs > 10_000) {
          meta.windowStartMs = now;
          meta.frameCount = 0;
        }
        meta.frameCount += 1;
        if (meta.frameCount > 40) {
          return;
        }

        const parsed = JSON.parse(raw.toString()) as {
          type?: unknown;
          token?: unknown;
          roomId?: unknown;
          displayName?: unknown;
          message?: {
            id?: unknown;
            roomId?: unknown;
            authorName?: unknown;
            authorAvatar?: unknown;
            text?: unknown;
            createdAtLabel?: unknown;
            createdAtMs?: unknown;
          };
          location?: {
            userName?: unknown;
            userAvatar?: unknown;
            activityId?: unknown;
            activityTitle?: unknown;
            parkName?: unknown;
            lat?: unknown;
            lng?: unknown;
            accuracyM?: unknown;
            speedKmh?: unknown;
            headingDeg?: unknown;
            status?: unknown;
            note?: unknown;
            updatedAtLabel?: unknown;
          };
          locationId?: unknown;
          activityId?: unknown;
          activityTitle?: unknown;
        };

        if (parsed.type === 'JOIN_ROOM' || parsed.type === 'JOIN_TELEMETRY') {
          const token = typeof parsed.token === 'string' ? parsed.token.trim() : '';
          if (token) {
            const verifiedUser = await verifyFirebaseIdToken(token);
            if (!verifiedUser || !verifiedUser.emailVerified) {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'AUTH_REQUIRED' }));
              }
              return;
            }
            meta.authenticated = true;
            meta.userId = verifiedUser.uid;
            meta.isAdmin = Boolean(
              verifiedUser.emailVerified && verifiedUser.email === ADMIN_EMAIL
            );
          }

          if (!meta.authenticated || !meta.userId) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'AUTH_REQUIRED' }));
            }
            return;
          }

          const cleanName = sanitizePlainText(parsed.displayName, 80);
          if (cleanName) {
            meta.displayName = cleanName;
          }

          if (parsed.type === 'JOIN_TELEMETRY') {
            if (meta.isAdmin && ws.readyState === WebSocket.OPEN) {
              const cutoff = Date.now() - 12 * 60 * 60 * 1000;
              for (const [k, v] of liveTelemetry.entries()) {
                if (v.updatedAtMs < cutoff) liveTelemetry.delete(k);
              }
              ws.send(
                JSON.stringify({
                  type: 'LIVE_LOCATION_SNAPSHOT',
                  locations: Array.from(liveTelemetry.values()),
                })
              );
            }
            return;
          }

          const prevRoom = meta.roomId;
          const nextRoom =
            typeof parsed.roomId === 'string' && VALID_ROOMS.has(parsed.roomId)
              ? parsed.roomId
              : 'general';
          meta.roomId = nextRoom;
          if (prevRoom !== nextRoom) {
            broadcastPresence(prevRoom);
          }
          broadcastPresence(nextRoom);
          return;
        }

        if (!meta.authenticated || !meta.userId) {
          return;
        }

        if (
          parsed.type === 'LIVE_LOCATION_PING' &&
          parsed.location &&
          typeof parsed.location === 'object'
        ) {
          const loc = parsed.location;
          const rawActivityId = typeof loc.activityId === 'string' ? loc.activityId.trim() : '';
          if (!SHORT_ID_RE.test(rawActivityId)) return;
          const safeActivityId = rawActivityId.slice(0, 64);
          const safeUid = meta.userId.slice(0, 62);
          if (!SHORT_ID_RE.test(safeUid)) return;

          if (
            typeof loc.lat !== 'number' ||
            typeof loc.lng !== 'number' ||
            !Number.isFinite(loc.lat) ||
            !Number.isFinite(loc.lng)
          ) {
            return;
          }

          const lat = Math.max(-90, Math.min(90, Number(loc.lat.toFixed(6))));
          const lng = Math.max(-180, Math.min(180, Number(loc.lng.toFixed(6))));
          const status =
            typeof loc.status === 'string' && VALID_LIVE_STATUSES.has(loc.status)
              ? (loc.status as WsLiveLocationSnapshot['status'])
              : 'ACTIVE';
          const locationId = `${safeUid}__${safeActivityId}`;

          const snapshotItem: WsLiveLocationSnapshot = {
            id: locationId,
            userId: safeUid,
            userName: sanitizePlainText(loc.userName, 80, meta.displayName),
            activityId: safeActivityId,
            activityTitle: sanitizePlainText(loc.activityTitle, 120, 'Expédition'),
            parkName: sanitizePlainText(loc.parkName, 120, 'Gabon'),
            lat,
            lng,
            status,
            updatedAtLabel: sanitizePlainText(loc.updatedAtLabel, 64, "À l'instant"),
            updatedAtMs: Date.now(),
          };
          const safeAvatar = isSafeStoredMediaUrl(loc.userAvatar);
          if (safeAvatar) snapshotItem.userAvatar = safeAvatar;
          if (
            typeof loc.accuracyM === 'number' &&
            Number.isFinite(loc.accuracyM) &&
            loc.accuracyM >= 0
          ) {
            snapshotItem.accuracyM = Math.min(50000, Math.round(loc.accuracyM));
          }
          if (
            typeof loc.speedKmh === 'number' &&
            Number.isFinite(loc.speedKmh) &&
            loc.speedKmh >= 0
          ) {
            snapshotItem.speedKmh = Math.min(500, Math.round(loc.speedKmh * 10) / 10);
          }
          if (
            typeof loc.headingDeg === 'number' &&
            Number.isFinite(loc.headingDeg) &&
            loc.headingDeg >= 0
          ) {
            snapshotItem.headingDeg = Math.min(360, Math.round(loc.headingDeg));
          }
          const cleanNote = sanitizePlainText(loc.note, 240);
          if (cleanNote) snapshotItem.note = cleanNote;

          if (liveTelemetry.size >= 500 && !liveTelemetry.has(locationId)) {
            const cutoff = Date.now() - 12 * 60 * 60 * 1000;
            for (const [k, v] of liveTelemetry.entries()) {
              if (v.updatedAtMs < cutoff) liveTelemetry.delete(k);
            }
            if (liveTelemetry.size >= 500) {
              const oldestKey = liveTelemetry.keys().next().value;
              if (oldestKey) liveTelemetry.delete(oldestKey);
            }
          }
          liveTelemetry.set(locationId, snapshotItem);

          // Broadcast ONLY to verified superadmin sockets
          broadcastToAdmins(
            JSON.stringify({
              type: 'LIVE_LOCATION_PING',
              location: snapshotItem,
            })
          );
          return;
        }

        if (parsed.type === 'LIVE_LOCATION_REMOVE') {
          const safeUid = meta.userId.slice(0, 62);
          let targetLocationId = '';
          if (
            meta.isAdmin &&
            typeof parsed.locationId === 'string' &&
            SHORT_ID_RE.test(parsed.locationId.trim())
          ) {
            targetLocationId = parsed.locationId.trim();
          } else if (
            typeof parsed.activityId === 'string' &&
            SHORT_ID_RE.test(parsed.activityId.trim())
          ) {
            targetLocationId = `${safeUid}__${parsed.activityId.trim().slice(0, 64)}`;
          }
          if (!targetLocationId) return;
          liveTelemetry.delete(targetLocationId);
          broadcastToAdmins(
            JSON.stringify({
              type: 'LIVE_LOCATION_REMOVE',
              locationId: targetLocationId,
            })
          );
          return;
        }

        if (parsed.type === 'CHAT_MESSAGE' && parsed.message && typeof parsed.message === 'object') {
          const msg = parsed.message;
          const msgId = typeof msg.id === 'string' ? msg.id.trim() : '';
          const cleanText = sanitizePlainText(msg.text, 500);
          if (!SHORT_ID_RE.test(msgId) || !cleanText) return;

          const targetRoom = meta.roomId;

          const safeUserId = meta.userId;
          const safeAuthorName = sanitizePlainText(msg.authorName, 80, meta.displayName);
          const safeAvatar = isSafeStoredMediaUrl(msg.authorAvatar);
          const safeCreatedAtLabel = sanitizePlainText(msg.createdAtLabel, 64, "À l'instant");

          const sanitizedMessage: {
            id: string;
            roomId: string;
            userId: string;
            authorName: string;
            authorAvatar?: string;
            text: string;
            createdAtLabel: string;
            createdAtMs: number;
          } = {
            id: msgId,
            roomId: targetRoom,
            userId: safeUserId,
            authorName: safeAuthorName,
            text: cleanText,
            createdAtLabel: safeCreatedAtLabel,
            createdAtMs: Date.now(),
          };
          if (safeAvatar) {
            sanitizedMessage.authorAvatar = safeAvatar;
          }

          const outbound = JSON.stringify({
            type: 'CHAT_MESSAGE',
            message: sanitizedMessage,
          });

          for (const [sock, sockMeta] of clients.entries()) {
            if (
              sock !== ws &&
              sock.readyState === WebSocket.OPEN &&
              sockMeta.authenticated &&
              sockMeta.roomId === targetRoom
            ) {
              sock.send(outbound);
            }
          }
          return;
        }

        if (parsed.type === 'ACTIVITY_EVENT') {
          const cleanTitle = sanitizePlainText(parsed.activityTitle, 120);
          const outbound = JSON.stringify({
            type: 'ACTIVITY_EVENT',
            activityTitle: cleanTitle,
          });
          for (const [sock, sockMeta] of clients.entries()) {
            if (sock !== ws && sock.readyState === WebSocket.OPEN && sockMeta.authenticated) {
              sock.send(outbound);
            }
          }
          return;
        }

        if (parsed.type === 'PING' && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'PONG' }));
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      const room = meta.roomId;
      clients.delete(ws);
      broadcastPresence(room);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const [ws, meta] of clients.entries()) {
      if (!meta.isAlive) {
        const room = meta.roomId;
        clients.delete(ws);
        ws.terminate();
        broadcastPresence(room);
        continue;
      }
      meta.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  return wss;
}
