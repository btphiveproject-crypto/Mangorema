/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  detectRangerTopic,
  generateRangerSupportReply,
  getRangerQuickPrompts,
  getWelcomeRangerMessage,
  resolveEffectiveChannelForQuery,
} from '../src/utils/rangerSupportAgent';
import type { CommunityTrail, MapFieldMarker, SafetyIncident } from '../src/types';

describe('Park Ranger Simulated Support Agent', () => {
  const sampleIncidents: SafetyIncident[] = [
    {
      id: 'inc-1',
      type: 'flood',
      title: 'Crue rapide gué de la Mondah',
      description: 'Niveau d’eau élevé après l’orage de 15h sur la boucle nord.',
      coords: [0.58, 9.35],
      severity: 'high',
      reportedAt: 'Il y a 20 min',
      verifiedByANPN: true,
    },
  ];

  const sampleTrails: CommunityTrail[] = [
    {
      id: 'tr-1',
      userId: 'u-1',
      authorName: 'Aline M.',
      parkId: 'ivindo',
      parkName: 'Parc National de l’Ivindo',
      name: 'Sentier Belvédère Kongou',
      difficulty: 'Modéré',
      distanceKm: 6.4,
      description: 'Boucle forestière vers les chutes.',
      coords: [
        [0.51, 12.78],
        [0.52, 12.79],
      ],
      color: '#10b981',
      createdAtLabel: "Aujourd'hui",
    },
  ];

  const sampleMarkers: MapFieldMarker[] = [
    {
      id: 'mk-1',
      userId: 'u-1',
      authorName: 'Marc N.',
      kind: 'WILDLIFE',
      parkId: 'pongara',
      parkName: 'Parc National de Pongara',
      title: 'Traces Tortue Luth',
      subLabel: 'Plage Nord',
      description: 'Nid frais observé à marée basse.',
      coords: [0.3, 9.38],
      createdAtLabel: 'Hier',
    },
    {
      id: 'mk-2',
      userId: 'u-2',
      authorName: 'Lea K.',
      kind: 'RIVER',
      parkId: 'ivindo',
      parkName: 'Parc National de l’Ivindo',
      title: 'Gué de la Djidji',
      subLabel: 'Courant modéré',
      description: 'Passage praticable le matin.',
      coords: [0.52, 12.77],
      createdAtLabel: 'Hier',
    },
  ];

  it('detects weather, trail, wildlife, emergency, and general topics across FR and EN', () => {
    expect(detectRangerTopic('Quelle est la météo et pluie prévue ?')).toBe('WEATHER');
    expect(detectRangerTopic('What is the weather forecast today?')).toBe('WEATHER');
    expect(detectRangerTopic("Quel est l'état des sentiers et gués ?")).toBe('TRAIL');
    expect(detectRangerTopic('Are the hiking trails muddy right now?')).toBe('TRAIL');
    expect(detectRangerTopic('Des observations de gorilles ou tortues ?')).toBe('WILDLIFE');
    expect(detectRangerTopic('Any recent wildlife sightings on the beach?')).toBe('WILDLIFE');
    expect(detectRangerTopic('SOS randonneur blessé et perdu')).toBe('EMERGENCY');
    expect(detectRangerTopic('Bonjour poste écogarde')).toBe('GENERAL');
  });

  it('auto-routes channel when user names a specific national park in dispatch', () => {
    expect(resolveEffectiveChannelForQuery('How are trails in Ivindo?', 'dispatch').id).toBe('ivindo');
    expect(resolveEffectiveChannelForQuery('Météo à Pongara ce soir', 'dispatch').id).toBe('pongara');
    expect(resolveEffectiveChannelForQuery('Current weather please', 'mondah').id).toBe('mondah');
  });

  it('includes matching live incidents in weather and trail briefings', () => {
    const weatherReply = generateRangerSupportReply({
      messageText: 'Météo et risque de crue ?',
      channelId: 'mondah',
      incidents: sampleIncidents,
      lang: 'fr',
    });
    expect(weatherReply.topic).toBe('WEATHER');
    expect(weatherReply.replyText).toContain('Crue rapide gué de la Mondah');

    const trailReply = generateRangerSupportReply({
      messageText: 'Trail conditions and river crossings in Ivindo?',
      channelId: 'dispatch',
      communityTrails: sampleTrails,
      mapFieldMarkers: sampleMarkers,
      lang: 'en',
    });
    expect(trailReply.topic).toBe('TRAIL');
    expect(trailReply.resolvedChannelId).toBe('ivindo');
    expect(trailReply.replyText).toContain('Sentier Belvédère Kongou');
    expect(trailReply.replyText).toContain('Gué de la Djidji');
  });

  it('surfaces community wildlife pins and seasonal ANPN protection rules', () => {
    const reply = generateRangerSupportReply({
      messageText: 'Any wildlife sightings at Pongara?',
      channelId: 'pongara',
      mapFieldMarkers: sampleMarkers,
      lang: 'en',
      currentMonth: 12,
    });
    expect(reply.topic).toBe('WILDLIFE');
    expect(reply.replyText).toContain('Traces Tortue Luth');
    expect(reply.replyText).toContain('10 m');
  });

  it('provides urgent 1404 and 1300 guidance on emergency queries', () => {
    const reply = generateRangerSupportReply({
      messageText: 'SOS lost on trail with ankle injury',
      channelId: 'lope',
      lang: 'en',
    });
    expect(reply.topic).toBe('EMERGENCY');
    expect(reply.replyText).toContain('1404');
    expect(reply.replyText).toContain('1300');
  });

  it('generates localized welcome message and quick prompts', () => {
    const welcome = getWelcomeRangerMessage('cristal', 'fr', 'u-test');
    expect(welcome.channelId).toBe('cristal');
    expect(welcome.suggestedPrompts?.length).toBe(4);
    expect(getRangerQuickPrompts('dispatch', 'en')).toHaveLength(4);
  });
});
