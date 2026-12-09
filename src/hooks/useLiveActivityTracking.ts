/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveLocationStatus } from '../types';
import {
  buildActivityLiveLocationId,
  deleteActivityLiveLocation,
  getCurrentIdToken,
  upsertActivityLiveLocation,
} from '../firebase';
import { clampLiveLocationTelemetry, haversineMeters } from '../utils/liveLocation';
import { useLanguage } from '../contexts/LanguageContext';

export interface LiveShareTarget {
  activityId: string;
  activityTitle: string;
  parkName: string;
}

export interface LiveTelemetryFix {
  lat: number;
  lng: number;
  accuracyM?: number;
  speedKmh?: number;
  headingDeg?: number;
  updatedAtMs: number;
}

interface UseLiveActivityTrackingParams {
  uid?: string | null;
  emailVerified?: boolean;
  userName: string;
  userAvatar?: string;
}

export function useLiveActivityTracking({
  uid,
  emailVerified = false,
  userName,
  userAvatar,
}: UseLiveActivityTrackingParams) {
  const { tr } = useLanguage();

  const [activeTarget, setActiveTarget] = useState<LiveShareTarget | null>(null);
  const [status, setStatus] = useState<LiveLocationStatus>('ACTIVE');
  const [lastFix, setLastFix] = useState<LiveTelemetryFix | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sosNote, setSosNote] = useState('');

  const statusRef = useRef<LiveLocationStatus>(status);
  statusRef.current = status;

  const sosNoteRef = useRef<string>(sosNote);
  sosNoteRef.current = sosNote;

  const activeTargetRef = useRef<LiveShareTarget | null>(activeTarget);
  activeTargetRef.current = activeTarget;

  const lastFixRef = useRef<LiveTelemetryFix | null>(null);
  const lastSyncRef = useRef<{ lat: number; lng: number; atMs: number; status: LiveLocationStatus } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const sendWsFrame = useCallback((frame: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(frame));
      } catch {
        // Ignore transient WS send error; Firestore remains primary channel
      }
    }
  }, []);

  const pushTelemetry = useCallback(
    async (
      target: LiveShareTarget,
      fix: LiveTelemetryFix,
      nextStatus: LiveLocationStatus,
      noteText: string,
      force = false
    ) => {
      if (!uid || !emailVerified) return;

      const now = Date.now();
      const prev = lastSyncRef.current;
      if (!force && prev) {
        const elapsed = now - prev.atMs;
        const movedM = haversineMeters(prev.lat, prev.lng, fix.lat, fix.lng);
        if (elapsed < 6000 && movedM < 12 && prev.status === nextStatus) {
          return;
        }
      }

      lastSyncRef.current = {
        lat: fix.lat,
        lng: fix.lng,
        atMs: now,
        status: nextStatus,
      };

      const updatedAtLabel = new Date().toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      sendWsFrame({
        type: 'LIVE_LOCATION_PING',
        location: {
          userName,
          userAvatar,
          activityId: target.activityId,
          activityTitle: target.activityTitle,
          parkName: target.parkName,
          lat: fix.lat,
          lng: fix.lng,
          accuracyM: fix.accuracyM,
          speedKmh: fix.speedKmh,
          headingDeg: fix.headingDeg,
          status: nextStatus,
          note: noteText,
          updatedAtLabel,
        },
      });

      setIsSyncing(true);
      try {
        await upsertActivityLiveLocation(uid, {
          userName,
          userAvatar,
          activityId: target.activityId,
          activityTitle: target.activityTitle,
          parkName: target.parkName,
          lat: fix.lat,
          lng: fix.lng,
          accuracyM: fix.accuracyM,
          speedKmh: fix.speedKmh,
          headingDeg: fix.headingDeg,
          status: nextStatus,
          note: noteText,
        });
      } catch {
        // Firestore wrapper already logs structured details; keep GPS loop resilient
      } finally {
        setIsSyncing(false);
      }
    },
    [uid, emailVerified, userName, userAvatar, sendWsFrame]
  );

  // Clean up on sign out
  useEffect(() => {
    if (!uid || !emailVerified) {
      setActiveTarget(null);
      setLastFix(null);
      lastFixRef.current = null;
      lastSyncRef.current = null;
      setStatus('ACTIVE');
      setSosNote('');
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    }
  }, [uid, emailVerified]);

  // Real browser geolocation + authenticated WS relay while activeTarget is set
  useEffect(() => {
    if (!uid || !emailVerified || !activeTarget) return;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        tr(
          "La géolocalisation GPS n'est pas prise en charge par ce navigateur.",
          'GPS geolocation is not supported by this browser.',
          'تحديد الموقع GPS غير مدعوم في هذا المتصفح.'
        )
      );
      return;
    }

    let cancelled = false;
    setGpsError(null);

    // Connect lightweight telemetry socket alongside durable Firestore persistence
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/community`);
      wsRef.current = ws;
      ws.onopen = async () => {
        if (cancelled) return;
        const token = await getCurrentIdToken();
        if (!token || cancelled || ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'JOIN_ROOM',
            token,
            roomId: 'general',
            displayName: userName,
          })
        );
      };
      ws.onerror = () => {
        // Silent fallback: Firestore onSnapshot continues working
      };
    } catch {
      // Ignore WS errors
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (cancelled) return;
        const rawSpeedKmh =
          typeof position.coords.speed === 'number' &&
          Number.isFinite(position.coords.speed) &&
          position.coords.speed >= 0
            ? position.coords.speed * 3.6
            : null;
        const clamped = clampLiveLocationTelemetry({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyM: position.coords.accuracy,
          speedKmh: rawSpeedKmh,
          headingDeg: position.coords.heading,
        });
        if (!clamped) return;

        const fix: LiveTelemetryFix = {
          ...clamped,
          updatedAtMs: Date.now(),
        };
        setGpsError(null);
        setLastFix(fix);
        lastFixRef.current = fix;

        void pushTelemetry(
          activeTarget,
          fix,
          statusRef.current,
          sosNoteRef.current,
          false
        );
      },
      (err) => {
        if (cancelled) return;
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            tr(
              "Autorisez la géolocalisation dans votre navigateur pour partager votre position en temps réel avec l'équipe.",
              'Allow browser geolocation to share your real-time position with supervisors.',
              'اسمح للمتصفح بتحديد الموقع لمشاركة موقعك الفوري مع المشرفين.'
            )
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError(
            tr(
              'Signal GPS momentanément indisponible. Recherche des satellites…',
              'GPS signal temporarily unavailable. Acquiring satellites…',
              'إشارة GPS غير متوفرة مؤقتًا. جاري البحث…'
            )
          );
        } else {
          setGpsError(
            tr(
              "Délai GPS dépassé. Vérifiez que la localisation de l'appareil est activée.",
              'GPS timeout. Check that device location is enabled.',
              'انتهت مهلة GPS. تحقق من تفعيل الموقع على الجهاز.'
            )
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watchId);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [uid, emailVerified, activeTarget, userName, pushTelemetry, tr]);

  const startSharing = useCallback((target: LiveShareTarget) => {
    setGpsError(null);
    setStatus('ACTIVE');
    statusRef.current = 'ACTIVE';
    setSosNote('');
    sosNoteRef.current = '';
    lastSyncRef.current = null;
    setActiveTarget(target);
  }, []);

  const togglePause = useCallback(() => {
    const target = activeTargetRef.current;
    if (!target) return;
    const next: LiveLocationStatus = statusRef.current === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
    setStatus(next);
    statusRef.current = next;
    if (lastFixRef.current) {
      void pushTelemetry(target, lastFixRef.current, next, sosNoteRef.current, true);
    }
  }, [pushTelemetry]);

  const triggerSos = useCallback(
    (noteText?: string) => {
      const target = activeTargetRef.current;
      if (!target) return;
      const clean = (noteText || '').trim().slice(0, 240);
      setStatus('SOS');
      statusRef.current = 'SOS';
      setSosNote(clean);
      sosNoteRef.current = clean;
      if (lastFixRef.current) {
        void pushTelemetry(target, lastFixRef.current, 'SOS', clean, true);
      }
    },
    [pushTelemetry]
  );

  const clearSos = useCallback(() => {
    const target = activeTargetRef.current;
    if (!target) return;
    setStatus('ACTIVE');
    statusRef.current = 'ACTIVE';
    setSosNote('');
    sosNoteRef.current = '';
    if (lastFixRef.current) {
      void pushTelemetry(target, lastFixRef.current, 'ACTIVE', '', true);
    }
  }, [pushTelemetry]);

  const stopSharing = useCallback(
    async (options?: { removeDoc?: boolean }) => {
      const target = activeTargetRef.current;
      const fix = lastFixRef.current;
      setActiveTarget(null);
      setStatus('ACTIVE');
      statusRef.current = 'ACTIVE';
      setSosNote('');
      sosNoteRef.current = '';

      if (target && uid && emailVerified) {
        if (options?.removeDoc) {
          sendWsFrame({
            type: 'LIVE_LOCATION_REMOVE',
            activityId: target.activityId,
          });
          try {
            const locId = buildActivityLiveLocationId(uid, target.activityId);
            await deleteActivityLiveLocation(locId);
          } catch {
            // ignore cleanup failure
          }
        } else if (fix) {
          await pushTelemetry(target, fix, 'ENDED', '', true);
        }
      }

      lastFixRef.current = null;
      lastSyncRef.current = null;
      setLastFix(null);
      setGpsError(null);
    },
    [uid, emailVerified, pushTelemetry, sendWsFrame]
  );

  return {
    isSharing: Boolean(activeTarget),
    activeTarget,
    status,
    lastFix,
    gpsError,
    isSyncing,
    sosNote,
    startSharing,
    togglePause,
    triggerSos,
    clearSos,
    stopSharing,
    clearError: () => setGpsError(null),
  };
}
