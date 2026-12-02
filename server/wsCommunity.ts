/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import type http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import {
  isSafeStoredMediaUrl,
  sanitizePlainText,
  SHORT_ID_RE,
  verifyFirebaseIdToken,
} from './auth.ts';

const VALID_ROOMS = new Set(['general', 'mondah', 'ivindo', 'pongara', 'cristal']);

interface ClientMeta {
  clientId: string;
  userId?: string;
  authenticated: boolean;
  displayName: string;
  roomId: string;
  isAlive: boolean;
  windowStartMs: number;
  frameCount: number;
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

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      clientId: `ws-${Date.now()}-${crypto.randomInt(1000, 10000)}`,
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
        if (meta.frameCount > 25) {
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
          activityTitle?: unknown;
        };

        if (parsed.type === 'JOIN_ROOM') {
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
          }

          if (!meta.authenticated || !meta.userId) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'AUTH_REQUIRED' }));
            }
            return;
          }

          const prevRoom = meta.roomId;
          const nextRoom =
            typeof parsed.roomId === 'string' && VALID_ROOMS.has(parsed.roomId)
              ? parsed.roomId
              : 'general';
          meta.roomId = nextRoom;
          const cleanName = sanitizePlainText(parsed.displayName, 80);
          if (cleanName) {
            meta.displayName = cleanName;
          }
          if (prevRoom !== nextRoom) {
            broadcastPresence(prevRoom);
          }
          broadcastPresence(nextRoom);
          return;
        }

        if (!meta.authenticated || !meta.userId) {
          return;
        }

        if (parsed.type === 'CHAT_MESSAGE' && parsed.message && typeof parsed.message === 'object') {
          const msg = parsed.message;
          const msgId = typeof msg.id === 'string' ? msg.id.trim() : '';
          const cleanText = sanitizePlainText(msg.text, 500);
          if (!SHORT_ID_RE.test(msgId) || !cleanText) return;

          const targetRoom =
            typeof msg.roomId === 'string' && VALID_ROOMS.has(msg.roomId)
              ? msg.roomId
              : meta.roomId;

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
            createdAtMs:
              typeof msg.createdAtMs === 'number' && Number.isFinite(msg.createdAtMs)
                ? msg.createdAtMs
                : Date.now(),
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
