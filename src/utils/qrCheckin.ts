/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BoardingCheckinRecord,
  Booking,
  ShuttleService,
  VendorOrderFulfillment,
} from '../types';

export function normalizeCheckinDocId(refNumber: string): string {
  const cleaned = String(refNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return cleaned || `CHK-${Date.now()}`;
}

export function extractRefFromQrInput(rawInput: string): string {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';

  // Try JSON payload first if someone scanned structured QR JSON
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as { refNumber?: unknown; ref?: unknown };
      if (typeof parsed.refNumber === 'string' && parsed.refNumber.trim()) {
        return parsed.refNumber.trim().toUpperCase();
      }
      if (typeof parsed.ref === 'string' && parsed.ref.trim()) {
        return parsed.ref.trim().toUpperCase();
      }
    } catch {
      // Fall through to string token parsing
    }
  }

  // Known MANGOREMA QR seed formats:
  // MANGOREMA-PASS:<refNumber>:<eventId>:<ts>
  // MANGOREMA-UNIFIED:<refNumber>:<itemRefId>:<hash>
  // MANGOREMA-SHUTTLE:<refNumber>:<shuttleId>:...
  // MANGOREMA-RENTAL:<refNumber>:...
  // MANGOREMA-EXPERT:<refNumber>:...
  if (trimmed.toUpperCase().startsWith('MANGOREMA-')) {
    const parts = trimmed.split(':');
    if (parts.length >= 2 && parts[1].trim().length >= 3) {
      return parts[1].trim().toUpperCase();
    }
  }

  // Fallback: extract token matching MANG-... or ORD-...
  const tokenMatch = trimmed.toUpperCase().match(/\b(?:MANG|ORD|CHK)[A-Z0-9_-]{3,48}\b/);
  if (tokenMatch) {
    return tokenMatch[0];
  }

  return trimmed.toUpperCase().slice(0, 64);
}

export interface BoardingManifestEntry {
  id: string;
  refNumber: string;
  eventTitle: string;
  passengerLabel: string;
  dateOrWindow: string;
  locationLabel: string;
  shuttleId?: string;
  isBoarded: boolean;
  boardedAtLabel?: string;
  boardedByName?: string;
  source: 'booking' | 'vendor_order' | 'checkin_only';
}

export function isRefCheckedIn(
  refNumber: string,
  checkins: BoardingCheckinRecord[],
  status?: Booking['status']
): BoardingCheckinRecord | undefined {
  if (status === 'USED') {
    const existing = checkins.find(
      (c) => normalizeCheckinDocId(c.refNumber) === normalizeCheckinDocId(refNumber)
    );
    if (existing) return existing;
  }
  const targetId = normalizeCheckinDocId(refNumber);
  return checkins.find((c) => {
    const cId = normalizeCheckinDocId(c.refNumber);
    return (
      cId === targetId ||
      targetId.startsWith(`${cId}-`) ||
      cId.startsWith(`${targetId}-`)
    );
  });
}

export function buildBoardingManifest(params: {
  proBookings: Booking[];
  routedProOrders: VendorOrderFulfillment[];
  shuttles: ShuttleService[];
  checkins: BoardingCheckinRecord[];
  selectedShuttleId?: string;
}): BoardingManifestEntry[] {
  const { proBookings, routedProOrders, shuttles, checkins, selectedShuttleId } = params;
  const rows: BoardingManifestEntry[] = [];
  const seenRefs = new Set<string>();

  for (const vo of routedProOrders) {
    if (vo.paymentStatus === 'REFUNDED' || vo.paymentStatus === 'FAILED') continue;
    const shuttleItem = vo.items.find((it) => it.kind === 'shuttle');
    const firstItem = shuttleItem || vo.items[0];
    if (!firstItem) continue;
    if (selectedShuttleId && shuttleItem?.refId !== selectedShuttleId) {
      continue;
    }
    const matched = isRefCheckedIn(vo.refNumber, checkins);
    const key = normalizeCheckinDocId(vo.refNumber);
    seenRefs.add(key);
    rows.push({
      id: `vo-${vo.orderId}`,
      refNumber: vo.refNumber,
      eventTitle: vo.items.map((it) => `${it.quantity}x ${it.title}`).join(' · '),
      passengerLabel: vo.buyerDisplayLabel || 'Voyageur MANGOREMA',
      dateOrWindow: vo.timestamp,
      locationLabel: vo.deliveryZoneLabel || vo.vendorName,
      shuttleId: shuttleItem?.refId,
      isBoarded: Boolean(matched) || vo.fulfillmentStatus === 'COMPLETED',
      boardedAtLabel: matched?.validatedAtLabel,
      boardedByName: matched?.validatedByName,
      source: 'vendor_order',
    });
  }

  for (const bk of proBookings) {
    if (selectedShuttleId) {
      const targetShuttle = shuttles.find((s) => s.id === selectedShuttleId);
      const matchesShuttle =
        bk.eventId === selectedShuttleId ||
        (targetShuttle &&
          (bk.eventTitle.includes(targetShuttle.destination) ||
            (bk.shuttleDetail || '').includes(targetShuttle.departurePoint)));
      if (!matchesShuttle) continue;
    }
    const key = normalizeCheckinDocId(bk.refNumber);
    if (seenRefs.has(key)) continue;
    seenRefs.add(key);
    const matched = isRefCheckedIn(bk.refNumber, checkins, bk.status);
    rows.push({
      id: `bk-${bk.id}`,
      refNumber: bk.refNumber,
      eventTitle: bk.eventTitle,
      passengerLabel: bk.payerPhone || 'Voyageur',
      dateOrWindow: bk.eventDate,
      locationLabel: bk.shuttleDetail || bk.location,
      shuttleId: bk.eventId,
      isBoarded: bk.status === 'USED' || Boolean(matched),
      boardedAtLabel: matched?.validatedAtLabel,
      boardedByName: matched?.validatedByName,
      source: 'booking',
    });
  }

  for (const chk of checkins) {
    if (selectedShuttleId && chk.shuttleId !== selectedShuttleId) continue;
    const key = normalizeCheckinDocId(chk.refNumber);
    if (seenRefs.has(key)) continue;
    seenRefs.add(key);
    rows.push({
      id: `chk-${chk.id}`,
      refNumber: chk.refNumber,
      eventTitle: chk.eventTitle,
      passengerLabel: chk.passengerLabel,
      dateOrWindow: chk.validatedAtLabel,
      locationLabel: chk.shuttleId ? `Navette ${chk.shuttleId}` : 'Embarquement terrain',
      shuttleId: chk.shuttleId,
      isBoarded: true,
      boardedAtLabel: chk.validatedAtLabel,
      boardedByName: chk.validatedByName,
      source: 'checkin_only',
    });
  }

  return rows;
}
