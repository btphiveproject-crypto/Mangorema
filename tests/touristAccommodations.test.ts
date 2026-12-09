/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  GABON_ACTIVITY_SITES,
  TOURIST_ZONE_PRESETS,
  formatTouristZoneTypeLabel,
  getTouristZoneAccommodations,
  isAccommodationCategory,
  isNonTouristicUrbanZoneText,
  isSiteEligibleInTouristZone,
  localizeActivitySite,
} from '../src/data/activitySites';
import type { GabonActivitySite } from '../src/types';

describe('Tourist-Zone Accommodations (Hotels, Guest Houses, Camping, Bivouac)', () => {
  it('includes hotels and guest houses exclusively inside reserves or tourist activity zones', () => {
    const allAccommodations = getTouristZoneAccommodations();
    const hotels = getTouristZoneAccommodations(GABON_ACTIVITY_SITES, { category: 'HOTEL' });
    const guestHouses = getTouristZoneAccommodations(GABON_ACTIVITY_SITES, {
      category: 'MAISON_DHOTES',
    });

    expect(hotels.length).toBeGreaterThanOrEqual(4);
    expect(guestHouses.length).toBeGreaterThanOrEqual(4);
    expect(allAccommodations.length).toBeGreaterThanOrEqual(
      hotels.length + guestHouses.length + 6
    );

    for (const acc of allAccommodations) {
      expect(isAccommodationCategory(acc.category)).toBe(true);
      expect(isSiteEligibleInTouristZone(acc)).toBe(true);
      expect(['RESERVE', 'ZONE_ACTIVITE_TOURISTIQUE']).toContain(acc.touristZoneType);
      expect((acc.touristZoneName || '').trim().length).toBeGreaterThanOrEqual(2);
    }
  });

  it('filters eligible accommodations accurately by touristZoneType and parkId', () => {
    const inReserves = getTouristZoneAccommodations(GABON_ACTIVITY_SITES, {
      touristZoneType: 'RESERVE',
    });
    const inActivityZones = getTouristZoneAccommodations(GABON_ACTIVITY_SITES, {
      touristZoneType: 'ZONE_ACTIVITE_TOURISTIQUE',
    });

    expect(inReserves.length).toBeGreaterThan(0);
    expect(inActivityZones.length).toBeGreaterThan(0);
    expect(inReserves.every((s) => s.touristZoneType === 'RESERVE')).toBe(true);
    expect(
      inActivityZones.every((s) => s.touristZoneType === 'ZONE_ACTIVITE_TOURISTIQUE')
    ).toBe(true);

    const denisHotels = getTouristZoneAccommodations(GABON_ACTIVITY_SITES, {
      category: 'HOTEL',
      parkId: 'denis',
    });
    expect(denisHotels.length).toBeGreaterThanOrEqual(1);
    expect(denisHotels.every((s) => s.parkId === 'denis' && s.category === 'HOTEL')).toBe(true);
  });

  it('strictly rejects hotels and guest houses outside reserves or tourist activity zones', () => {
    const offZoneSites: GabonActivitySite[] = [
      {
        id: 'off-zone-urban-hotel',
        name: 'Hôtel Urbain PK8',
        nameEn: 'PK8 Urban Hotel',
        nameAr: 'فندق حضري',
        category: 'HOTEL',
        isAccommodation: true,
        inTouristZone: false,
        parkId: 'mondah',
        parkName: 'Libreville PK8',
        province: 'Estuaire',
        touristZoneType: 'ZONE_ACTIVITE_TOURISTIQUE',
        touristZoneName: 'Centre commercial PK8',
        coords: [0.39, 9.48],
        difficulty: 'Facile',
        capacityLabel: '30 chambres',
        description: 'Hôtel de transit en quartier commercial hors zone touristique.',
        descriptionEn: 'Transit hotel in a commercial district outside tourist zones.',
        descriptionAr: 'فندق عبور خارج المناطق السياحية.',
        amenities: ['Wi-Fi'],
        bestSeason: 'Toute l’année',
        minTier: 'Starter',
      },
      {
        id: 'off-zone-oloumi-guesthouse',
        name: 'Maison d’hôtes Oloumi',
        nameEn: 'Oloumi Guest House',
        nameAr: 'بيت ضيافة أولومي',
        category: 'MAISON_DHOTES',
        isAccommodation: true,
        inTouristZone: true,
        parkId: 'mondah',
        parkName: 'Zone industrielle Oloumi',
        province: 'Estuaire',
        touristZoneType: 'ZONE_ACTIVITE_TOURISTIQUE',
        touristZoneName: 'Zone industrielle Oloumi',
        coords: [0.37, 9.46],
        difficulty: 'Facile',
        capacityLabel: '5 chambres',
        description: 'Maison urbaine en zone industrielle.',
        descriptionEn: 'Urban house in an industrial zone.',
        descriptionAr: 'بيت حضري في منطقة صناعية.',
        amenities: ['Parking'],
        bestSeason: 'Toute l’année',
        minTier: 'Starter',
      },
      {
        id: 'missing-zone-hotel',
        name: 'Hôtel Sans Zone',
        nameEn: 'Hotel Without Zone',
        nameAr: 'فندق بدون منطقة',
        category: 'HOTEL',
        isAccommodation: true,
        parkId: 'lope',
        parkName: 'Libreville Centre',
        province: 'Estuaire',
        coords: [0.39, 9.45],
        difficulty: 'Facile',
        capacityLabel: '12 chambres',
        description: 'Hôtel sans zone touristique déclarée.',
        descriptionEn: 'Hotel without declared tourist zone.',
        descriptionAr: 'فندق بدون منطقة سياحية معلنة.',
        amenities: ['Wi-Fi'],
        bestSeason: 'Toute l’année',
        minTier: 'Starter',
      },
    ];

    for (const badSite of offZoneSites) {
      expect(isSiteEligibleInTouristZone(badSite)).toBe(false);
    }

    expect(isNonTouristicUrbanZoneText('ZI Oloumi')).toBe(true);
    expect(isNonTouristicUrbanZoneText('Quartier Lalala')).toBe(true);
    expect(isNonTouristicUrbanZoneText('Zone Touristique de Pointe-Denis')).toBe(false);

    const eligibleOnly = getTouristZoneAccommodations([
      ...GABON_ACTIVITY_SITES,
      ...offZoneSites,
    ]);
    expect(eligibleOnly.some((s) => s.id === 'off-zone-urban-hotel')).toBe(false);
    expect(eligibleOnly.some((s) => s.id === 'off-zone-oloumi-guesthouse')).toBe(false);
    expect(eligibleOnly.some((s) => s.id === 'missing-zone-hotel')).toBe(false);
  });

  it('provides localized tourist zone labels and presets across FR, EN, and AR', () => {
    expect(TOURIST_ZONE_PRESETS.length).toBeGreaterThanOrEqual(10);
    expect(formatTouristZoneTypeLabel('RESERVE', 'fr')).toBe('Réserve / Parc National');
    expect(formatTouristZoneTypeLabel('RESERVE', 'en')).toBe('Reserve / National Park');
    expect(formatTouristZoneTypeLabel('ZONE_ACTIVITE_TOURISTIQUE', 'fr')).toBe(
      'Zone d’activité touristique'
    );
    expect(formatTouristZoneTypeLabel('ZONE_ACTIVITE_TOURISTIQUE', 'en')).toBe(
      'Tourist Activity Zone'
    );

    const hotel = GABON_ACTIVITY_SITES.find((s) => s.category === 'HOTEL');
    expect(hotel).toBeDefined();
    if (hotel) {
      const fr = localizeActivitySite(hotel, 'fr');
      const en = localizeActivitySite(hotel, 'en');
      const ar = localizeActivitySite(hotel, 'ar');
      expect(fr.categoryLabel).toBe('Hôtels');
      expect(en.categoryLabel).toBe('Hotels');
      expect(ar.categoryLabel).toBe('فنادق');
      expect(fr.localizedTouristZoneName.length).toBeGreaterThan(2);
      expect(en.localizedTouristZoneName.length).toBeGreaterThan(2);
    }
  });
});
