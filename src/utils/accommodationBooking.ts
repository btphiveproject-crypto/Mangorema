/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GabonActivitySite, ShuttleService } from '../types';

export function computeAccommodationNights(checkInDate: string, checkOutDate: string): number {
  if (!checkInDate || !checkOutDate) return 1;
  const start = new Date(`${checkInDate}T00:00:00Z`).getTime();
  const end = new Date(`${checkOutDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
  const diffDays = Math.round((end - start) / (24 * 60 * 60 * 1000));
  return Math.max(1, Math.min(30, diffDays));
}

export function computeDefaultStayDates(nowMs: number = Date.now()): {
  checkInDate: string;
  checkOutDate: string;
} {
  const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const tomorrow = nowMs + 24 * 60 * 60 * 1000;
  const checkout = nowMs + 3 * 24 * 60 * 60 * 1000;
  return {
    checkInDate: toIso(tomorrow),
    checkOutDate: toIso(checkout),
  };
}

export function computeAccommodationTotalXaf(
  pricePerNightXaf: number,
  nights: number,
  rooms: number = 1
): number {
  const safePrice = Math.max(0, Math.round(Number(pricePerNightXaf || 0)));
  const safeNights = Math.max(1, Math.min(30, Math.round(Number(nights || 1))));
  const safeRooms = Math.max(1, Math.min(10, Math.round(Number(rooms || 1))));
  return safePrice * safeNights * safeRooms;
}

export function findMatchingShuttlesForSite(
  site: GabonActivitySite,
  shuttles: ShuttleService[]
): ShuttleService[] {
  const activeShuttles = shuttles.filter(
    (s) => Math.max(0, Number(s.totalSeats || 0) - Number(s.bookedSeats || 0)) > 0
  );
  const norm = (v?: string) =>
    (v || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const targetText = [
    site.parkName,
    site.touristZoneName,
    site.province,
    site.name,
    site.parkId,
  ]
    .map(norm)
    .join(' ');

  const scored = activeShuttles.map((shuttle) => {
    let score = 0;
    const shuttleText = [
      shuttle.destination,
      shuttle.destinationHub,
      shuttle.departurePoint,
      shuttle.departureHub,
      ...(shuttle.pickupStops || []),
    ]
      .map(norm)
      .join(' ');

    if (site.parkId && shuttleText.includes(norm(site.parkId))) {
      score += 10;
    }

    const keywords = [
      'pongara',
      'pointe-denis',
      'nyonie',
      'mondah',
      'akanda',
      'cocobeach',
      'lope',
      'ivindo',
      'makokou',
      'loango',
      'lambarene',
      'kango',
      'cristal',
      'kinguele',
      'port-gentil',
      'mouila',
      'franceville',
      'cap esterias',
    ];
    for (const kw of keywords) {
      if (targetText.includes(kw) && shuttleText.includes(kw)) {
        score += 5;
      }
    }
    return { shuttle, score };
  });

  const matched = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.shuttle);

  if (matched.length > 0) return matched;
  return activeShuttles.slice(0, 3);
}
