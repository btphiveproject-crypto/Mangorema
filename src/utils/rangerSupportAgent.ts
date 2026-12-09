/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AppLanguage,
  CommunityTrail,
  MapFieldMarker,
  RangerChannelId,
  RangerTopic,
  SafetyIncident,
} from '../types';
import { WILDLIFE_SEASONAL_ALERTS } from '../data/wildlifeAlerts';

export interface RangerChannelInfo {
  id: RangerChannelId;
  parkKeywords: string[];
  labelFr: string;
  labelEn: string;
  labelAr: string;
  stationFr: string;
  stationEn: string;
  stationAr: string;
  rangerLead: string;
  radioFreq: string;
  weatherBaselineFr: string;
  weatherBaselineEn: string;
  weatherBaselineAr: string;
  trailBaselineFr: string;
  trailBaselineEn: string;
  trailBaselineAr: string;
  wildlifeHighlightFr: string;
  wildlifeHighlightEn: string;
  wildlifeHighlightAr: string;
}

export const RANGER_CHANNELS: RangerChannelInfo[] = [
  {
    id: 'dispatch',
    parkKeywords: ['gabon', 'anpn', 'libreville', 'national'],
    labelFr: 'Veille ANPN · National',
    labelEn: 'ANPN Dispatch · National',
    labelAr: 'مركز ANPN الوطني',
    stationFr: 'PC Central ANPN · Libreville (24/7)',
    stationEn: 'ANPN Central Command · Libreville (24/7)',
    stationAr: 'المركز الرئيسي ANPN · ليبرفيل (24/7)',
    rangerLead: 'Brigadier Nguema (ANPN Dispatch)',
    radioFreq: 'VHF 156.80 MHz · 1404',
    weatherBaselineFr:
      'Saison des pluies active sur l’Estuaire et l’intérieur : averses fréquentes en fin d’après-midi (26–31 °C, humidité 82–90 %). Fenêtre météo la plus stable entre 06h00 et 11h30.',
    weatherBaselineEn:
      'Active rainy season across the Estuary and interior forests: frequent late-afternoon showers (26–31 °C, 82–90% humidity). Most stable weather window is 06:00–11:30.',
    weatherBaselineAr:
      'موسم الأمطار نشط في المصب والغابات الداخلية: زخات مطر متكررة بعد الظهر (26–31 °م، رطوبة 82–90%). أفضل نافذة جوية بين 06:00 و11:30.',
    trailBaselineFr:
      'Sentiers principaux praticables avec chaussures crantées étanches. Sols latéritiques glissants sur pentes après 14h et niveaux d’eau en hausse sur les petits gués.',
    trailBaselineEn:
      'Main trails are passable with waterproof lugged hiking boots. Laterite slopes become slick after 14:00 and small stream crossings are running higher.',
    trailBaselineAr:
      'المسارات الرئيسية سالكة بأحذية المشي المقاومة للماء. تصبح المنحدرات زلقة بعد الساعة 14:00 مع ارتفاع منسوب الجداول.',
    wildlifeHighlightFr:
      'Forte activité côtière (ponte des tortues luth à Pongara/Mayumba) et déplacements d’éléphants de forêt en lisière de baïs dès l’aube.',
    wildlifeHighlightEn:
      'High coastal activity (leatherback turtle nesting at Pongara/Mayumba) and active forest elephant movements near forest clearings at dawn.',
    wildlifeHighlightAr:
      'نشاط ساحلي مرتفع (تعشيش السلاحف البحرية في بونغارا/مايومبا) وحركة نشطة لفيلة الغابات قرب الفسحات عند الفجر.',
  },
  {
    id: 'mondah',
    parkKeywords: ['mondah', 'cap esterias', 'esterias', 'akanda'],
    labelFr: 'Parc de la Mondah',
    labelEn: 'Mondah Forest Park',
    labelAr: 'منتزه موندا',
    stationFr: 'Poste Écogardes · Cap Estérias / Mondah',
    stationEn: 'Ranger Post · Cap Estérias / Mondah',
    stationAr: 'مركز الحراس · كاب إستيرياس / موندا',
    rangerLead: 'Écogarde Mba Ondo · Mondah',
    radioFreq: 'Canal Estuaire 02 · 1404',
    weatherBaselineFr:
      'Brise côtière sur Cap Estérias (27–30 °C), averses brèves possibles en matinée et grain orageux possible vers 16h. Prévoir poncho léger.',
    weatherBaselineEn:
      'Coastal breeze over Cap Estérias (27–30 °C), brief morning showers possible and squalls around 16:00. Pack a light rain poncho.',
    weatherBaselineAr:
      'نسيم ساحلي في كاب إستيرياس (27–30 °م) مع احتمال زخات صباحية وعواصف قصيرة نحو 16:00. يُنصح بمعطف مطر خفيف.',
    trailBaselineFr:
      'Boucle de la Canopée et sentier botanique ouverts. Zones de racines humides et quelques tronçons boueux près des mangroves à marée haute.',
    trailBaselineEn:
      'Canopy Loop and botanical trail are open. Damp root sections and muddy stretches near the mangroves during high tide.',
    trailBaselineAr:
      'مسار المظلة والمسار النباتي مفتوحان. جذور رطبة وبعض المقاطع الموحلة قرب المانغروف عند المد العالي.',
    wildlifeHighlightFr:
      'Traces fraîches d’éléphants de forêt au nord de la réserve, singes cercopithèques et grands calaos à casque jaune observables entre 06h30 et 09h30.',
    wildlifeHighlightEn:
      'Fresh forest elephant tracks in the northern sector, guenon monkeys, and yellow-casqued hornbills active between 06:30 and 09:30.',
    wildlifeHighlightAr:
      'آثار حديثة لفيلة الغابات في القطاع الشمالي وقرود وطيور أبو قرن نشطة بين 06:30 و09:30.',
  },
  {
    id: 'ivindo',
    parkKeywords: ['ivindo', 'kongou', 'djidji', 'langoue', 'makokou'],
    labelFr: 'Parc de l’Ivindo',
    labelEn: 'Ivindo National Park',
    labelAr: 'منتزه إيفيندو',
    stationFr: 'Brigade Ivindo · Makokou / Chutes Kongou',
    stationEn: 'Ivindo Brigade · Makokou / Kongou Falls',
    stationAr: 'فرقة إيفيندو · ماكوكو / شلالات كونغو',
    rangerLead: 'Chef de Brigade Bekale · Ivindo',
    radioFreq: 'VHF Intérieur 04 · 1404',
    weatherBaselineFr:
      'Forêt équatoriale dense (24–29 °C, humidité > 88 %). Orages tropicaux fréquents l’après-midi : départs pirogue recommandés avant 08h00.',
    weatherBaselineEn:
      'Dense equatorial rainforest (24–29 °C, humidity > 88%). Afternoon tropical storms are common: river pirogue departures recommended before 08:00.',
    weatherBaselineAr:
      'غابة استوائية كثيفة (24–29 °م، رطوبة > 88%). عواصف بعد الظهر شائعة: يُنصح بانطلاق القوارب قبل 08:00.',
    trailBaselineFr:
      'Sentier vers les chutes de Kongou et belvédère Djidji ouverts avec guide ANPN obligatoire. Rochers très glissants aux abords des embruns ; accès Baï de Langoué en convoi 4x4.',
    trailBaselineEn:
      'Kongou Falls and Djidji overlook trails open with mandatory ANPN guide. Wet rocks near waterfall spray are very slick; Langoué Baï access requires 4x4 convoy.',
    trailBaselineAr:
      'مسار شلالات كونغو ودجيدجي مفتوح مع مرشد ANPN إلزامي. الصخور زلقة قرب الرذاذ؛ الوصول إلى باي لانغوي يتطلب سيارة دفع رباعي.',
    wildlifeHighlightFr:
      'Gorilles des plaines de l’Ouest, sitatungas et éléphants de forêt observés régulièrement au Baï de Langoué. Masque FFP2 obligatoire à moins de 15 m des grands singes (distance min. 7 m).',
    wildlifeHighlightEn:
      'Western lowland gorillas, sitatungas, and forest elephants regularly sighted at Langoué Baï. FFP2/surgical mask mandatory near great apes (strict 7 m minimum distance).',
    wildlifeHighlightAr:
      'تُشاهد غوريلا السهول الغربية والسيتاتونغا وفيلة الغابات بانتظام في باي لانغوي. الكمامة إلزامية ومسافة 7 أمتار على الأقل.',
  },
  {
    id: 'pongara',
    parkKeywords: ['pongara', 'pointe-denis', 'pointe denis', 'nyonie', 'tortue'],
    labelFr: 'Parc de Pongara',
    labelEn: 'Pongara National Park',
    labelAr: 'منتزه بونغارا',
    stationFr: 'Poste Côtier Pongara · Pointe-Denis',
    stationEn: 'Pongara Coastal Post · Pointe-Denis',
    stationAr: 'المركز الساحلي بونغارا · بوانت دوني',
    rangerLead: 'Écogarde Nzamba · Pongara',
    radioFreq: 'VHF Maritime 16 / ANPN 1404',
    weatherBaselineFr:
      'Climat maritime estuarien (26–31 °C). Vent d’ouest modéré en après-midi : vérifier les horaires de marée et la houle avant la traversée Libreville ↔ Pointe-Denis.',
    weatherBaselineEn:
      'Estuary coastal weather (26–31 °C). Moderate afternoon westerly wind: check tide tables and swell before the Libreville ↔ Pointe-Denis boat crossing.',
    weatherBaselineAr:
      'طقس ساحلي في المصب (26–31 °م). رياح غربية معتدلة بعد الظهر: تحقق من المد والجزر قبل العبور بالقارب.',
    trailBaselineFr:
      'Piste sableuse côtière praticable à marée descendante ; tronçons de savane inondés en arrière-plage après fortes pluies. Gilet de sauvetage obligatoire en navette maritime.',
    trailBaselineEn:
      'Coastal sand track passable on falling tide; inland savanna patches hold standing water after heavy rain. Lifejackets mandatory on boat transfers.',
    trailBaselineAr:
      'المسار الرملي الساحلي سالك أثناء الجزر؛ توجد مياه راكدة في السافانا الداخلية بعد الأمطار. سترة النجاة إلزامية في القارب.',
    wildlifeHighlightFr:
      'Ponte nocturne des tortues luth (lampe rouge uniquement, 0 flash, distance min. 10 m) et éléphants de forêt traversant les savanes côtières au lever du jour.',
    wildlifeHighlightAr:
      'تعشيش السلاحف الجلدية ليلاً (ضوء أحمر فقط، دون فلاش، مسافة 10 م) وفيلة الغابات تعبر السافانا الساحلية عند الفجر.',
    wildlifeHighlightEn:
      'Nighttime leatherback turtle nesting (red-light headlamps only, zero flash, min. 10 m distance) and forest elephants crossing coastal savannas at sunrise.',
  },
  {
    id: 'cristal',
    parkKeywords: ['cristal', 'kinguele', 'tchimbele', 'cascade', 'orchidee'],
    labelFr: 'Monts de Cristal',
    labelEn: 'Monts de Cristal',
    labelAr: 'جبال الكريستال',
    stationFr: 'Poste Monts de Cristal · Kinguélé / Tchimbélé',
    stationEn: 'Monts de Cristal Post · Kinguélé / Tchimbélé',
    stationAr: 'مركز جبال الكريستال · كينغويلي',
    rangerLead: 'Écogarde Ekomi · Kinguélé',
    radioFreq: 'VHF Monts 05 · 1404',
    weatherBaselineFr:
      'Forêt de nuages plus fraîche (21–26 °C), brumes matinales denses jusqu’à 09h30 et averses orographiques fréquentes sur les crêtes.',
    weatherBaselineEn:
      'Cooler cloud forest (21–26 °C), dense morning mist until 09:30, and frequent orographic rain showers along the ridges.',
    weatherBaselineAr:
      'غابة سحابية أبرد (21–26 °م)، ضباب صباحي كثيف حتى 09:30 وأمطار جبلية متكررة على القمم.',
    trailBaselineFr:
      'Sentier des cascades de Kinguélé praticable mais pentes argileuses très glissantes : bâtons de marche fortement conseillés. Véhicule 4x4 indispensable depuis Kougouleu.',
    trailBaselineEn:
      'Kinguélé waterfalls trail is open but steep clay slopes are slippery: trekking poles strongly advised. 4x4 vehicle mandatory past Kougouleu.',
    trailBaselineAr:
      'مسار شلالات كينغويلي مفتوح لكن المنحدرات الطينية زلقة جداً: يُنصح بعصي المشي وسيارة دفع رباعي.',
    wildlifeHighlightFr:
      'Pic de floraison des orchidées épiphytes et bégonias endémiques ; picathartes et singes colobes observables dans les ravins humides.',
    wildlifeHighlightEn:
      'Peak blooming of epiphytic orchids and endemic begonias; grey-necked rockfowl and colobus monkeys in humid ravines.',
    wildlifeHighlightAr:
      'ذروة تفتح زهور الأوركيد والبيغونيا المستوطنة، وطيور الصخور وقرود الكولوبوس في الوديان الرطبة.',
  },
  {
    id: 'loango',
    parkKeywords: ['loango', 'iguela', 'omboue', 'lagune', 'hippo'],
    labelFr: 'Parc de Loango',
    labelEn: 'Loango National Park',
    labelAr: 'منتزه لوانغو',
    stationFr: 'Brigade Loango · Lagune d’Iguéla',
    stationEn: 'Loango Brigade · Iguéla Lagoon',
    stationAr: 'فرقة لوانغو · بحيرة إيغيلا',
    rangerLead: 'Écogarde Moussavou · Iguéla',
    radioFreq: 'VHF Lagune 08 · 1404',
    weatherBaselineFr:
      'Littoral sud ventilé (25–30 °C), brume marine à l’aube et grains côtiers possibles en soirée.',
    weatherBaselineEn:
      'Breezy southern coastline (25–30 °C), morning sea mist and occasional evening coastal squalls.',
    weatherBaselineAr:
      'ساحل جنوبي معتدل الرياح (25–30 °م) مع ضباب بحري صباحي وزخات مسائية أحياناً.',
    trailBaselineFr:
      'Circuits lagunaires ouverts en bateau et pistes sableuses d’Akaka praticables avec pisteur ANPN. Respecter le balisage loin des zones d’hippopotames.',
    trailBaselineEn:
      'Lagoon boat circuits open and Akaka sand tracks passable with an ANPN tracker. Stay clear of hippo grazing corridors.',
    trailBaselineAr:
      'الجولات النهرية في البحيرة مفتوحة ومسارات أكاكا الرملية سالكة مع مرشد ANPN، مع الابتعاد عن ممرات فرس النهر.',
    wildlifeHighlightFr:
      'Éléphants de forêt, buffles et hippopotames sur les plages sauvages ; chimpanzés habitués dans le secteur d’Akaka.',
    wildlifeHighlightEn:
      'Forest elephants, buffalos, and surfing hippos on wild beaches; habituated chimpanzees in the Akaka sector.',
    wildlifeHighlightAr:
      'فيلة الغابات والجاموس وأفراس النهر على الشواطئ البرية، وشمبانزي معتاد في قطاع أكاكا.',
  },
  {
    id: 'lope',
    parkKeywords: ['lope', 'brazza', 'mandrill', 'unesco', 'booue'],
    labelFr: 'Parc de la Lopé',
    labelEn: 'Lopé National Park',
    labelAr: 'منتزه لوبي',
    stationFr: 'Station Écogardes La Lopé · UNESCO',
    stationEn: 'Lopé Ranger Station · UNESCO',
    stationAr: 'محطة حراس لوبي · اليونسكو',
    rangerLead: 'Brigadier Mintsa · La Lopé',
    radioFreq: 'VHF Lopé 03 · 1404',
    weatherBaselineFr:
      'Microclimat savane-forêt (25–32 °C) : soleil fort en journée sur les collines, prévoir 2,5 L d’eau et chapeau dès 09h00.',
    weatherBaselineEn:
      'Savanna-forest microclimate (25–32 °C): strong daytime sun on open ridges—carry 2.5 L water and sun protection from 09:00.',
    weatherBaselineAr:
      'مناخ سافانا وغابات (25–32 °م): شمس قوية نهاراً على التلال المفتوحة، احمل 2.5 لتر ماء وحماية من الشمس.',
    trailBaselineFr:
      'Ascension du Mont Brazza ouverte dès 06h00 (indice sportif, 450 m D+). Pistes savanes praticables en 4x4 ; surveiller les herbes hautes après pluie.',
    trailBaselineEn:
      'Mount Brazza climb open from 06:00 (sportive route, +450 m ascent). Savanna tracks passable by 4x4; watch tall grass after rain.',
    trailBaselineAr:
      'صعود جبل برازا مفتوح منذ 06:00 (مسار رياضي). مسارات السافانا سالكة بسيارات الدفع الرباعي.',
    wildlifeHighlightFr:
      'Grands groupes de mandrills en forêt-galerie, buffles de forêt en savane et gorilles suivis par l’équipe scientifique de Mikongo.',
    wildlifeHighlightEn:
      'Large mandrill troops in gallery forests, forest buffalos across savannas, and tracked gorillas near Mikongo.',
    wildlifeHighlightAr:
      'مجموعات كبيرة من قردة الماندريل في الغابات الرواقية، والجاموس في السافانا، والغوريلا قرب ميكونغو.',
  },
];

export function getRangerChannel(channelId: RangerChannelId): RangerChannelInfo {
  return RANGER_CHANNELS.find((c) => c.id === channelId) || RANGER_CHANNELS[0];
}

function normalizeText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function detectRangerTopic(messageText: string): RangerTopic {
  const norm = normalizeText(messageText);

  if (
    /\b(sos|urgence|urgent|emergency|blesse|injury|injured|perdu|lost|accident|secours|help|aide|serpent|snake|morsure|bite|1404|1300|evacuation|detresse|نجدة|طوارئ|مساعدة)\b/.test(
      norm
    )
  ) {
    return 'EMERGENCY';
  }

  if (
    /\b(meteo|weather|pluie|rain|rainy|orage|storm|maree|tide|vent|wind|temperature|humidite|humidity|saison|season|climat|soleil|forecast|prevision|طقس|مطر|حرارة)\b/.test(
      norm
    )
  ) {
    return 'WEATHER';
  }

  if (
    /\b(sentier|sentiers|trail|trails|piste|pistes|chemin|boue|mud|muddy|riviere|river|gue|ford|ouvert|open|ferme|closed|condition|conditions|etat|status|acces|access|practicable|praticable|randonnee|hike|hiking|4x4|cascade|chute|مسار|طريق|نهر)\b/.test(
      norm
    )
  ) {
    return 'TRAIL';
  }

  if (
    /\b(faune|wildlife|animal|animaux|animals|gorille|gorilla|gorillas|elephant|elephants|tortue|tortues|turtle|turtles|baleine|whale|mandrill|mandrills|oiseau|oiseaux|bird|birds|calao|hornbill|panthere|panther|hippo|singe|monkey|sighting|sightings|observation|observations|espece|species|حيوان|حيوانات|غوريلا|فيل|سلحفاة)\b/.test(
      norm
    )
  ) {
    return 'WILDLIFE';
  }

  return 'GENERAL';
}

export function resolveEffectiveChannelForQuery(
  messageText: string,
  selectedChannelId: RangerChannelId
): RangerChannelInfo {
  const norm = normalizeText(messageText);
  for (const ch of RANGER_CHANNELS) {
    if (ch.id === 'dispatch') continue;
    if (ch.parkKeywords.some((kw) => norm.includes(kw))) {
      return ch;
    }
  }
  return getRangerChannel(selectedChannelId);
}

export interface RangerAgentContext {
  messageText: string;
  channelId: RangerChannelId;
  incidents?: SafetyIncident[];
  communityTrails?: CommunityTrail[];
  mapFieldMarkers?: MapFieldMarker[];
  lang: AppLanguage;
  currentMonth?: number;
}

export interface RangerAgentReply {
  replyText: string;
  topic: RangerTopic;
  resolvedChannelId: RangerChannelId;
  rangerName: string;
  rangerBadge: string;
  suggestedPrompts: string[];
}

function pick<T>(lang: AppLanguage, fr: T, en: T, ar: T): T {
  if (lang === 'en') return en;
  if (lang === 'ar') return ar;
  return fr;
}

function matchesChannelKeywords(text: string, channel: RangerChannelInfo): boolean {
  if (channel.id === 'dispatch') return true;
  const norm = normalizeText(text);
  return channel.parkKeywords.some((kw) => norm.includes(kw));
}

export function getRangerQuickPrompts(channelId: RangerChannelId, lang: AppLanguage): string[] {
  const ch = getRangerChannel(channelId);
  const parkLabel = pick(lang, ch.labelFr, ch.labelEn, ch.labelAr);
  if (channelId === 'dispatch') {
    return [
      pick(lang, 'Météo actuelle dans les parcs ?', 'Current park weather forecast?', 'ما حالة الطقس اليوم؟'),
      pick(lang, 'État des sentiers et pistes 4x4 ?', 'Current trail & 4x4 track conditions?', 'حالة المسارات والطرق اليوم؟'),
      pick(lang, 'Observations faune récentes ?', 'Recent wildlife sightings & rules?', 'أحدث مشاهدات الحياة البرية؟'),
      pick(lang, 'Protocole urgence 1404 / équipement ?', 'Emergency 1404 & gear advice?', 'بروتوكول الطوارئ 1404؟'),
    ];
  }
  return [
    pick(lang, `Météo à ${parkLabel} ?`, `Weather in ${parkLabel}?`, `الطقس في ${parkLabel}؟`),
    pick(lang, `État des sentiers à ${parkLabel} ?`, `Trail conditions in ${parkLabel}?`, `حالة المسارات في ${parkLabel}؟`),
    pick(lang, `Faune visible à ${parkLabel} ?`, `Wildlife sightings in ${parkLabel}?`, `الحياة البرية في ${parkLabel}؟`),
    pick(lang, 'Consignes sécurité & 1404 ?', 'Safety guidelines & 1404?', 'إرشادات السلامة و1404؟'),
  ];
}

export function getWelcomeRangerMessage(
  channelId: RangerChannelId,
  lang: AppLanguage,
  userId: string
) {
  const ch = getRangerChannel(channelId);
  const station = pick(lang, ch.stationFr, ch.stationEn, ch.stationAr);
  const text = pick(
    lang,
    `Bonjour explorateur ! Ici ${ch.rangerLead} (${station}). Posez vos questions en direct sur la météo, l'état des sentiers, les observations de faune ou la sécurité terrain (${ch.radioFreq}).`,
    `Hello explorer! This is ${ch.rangerLead} (${station}). Ask live questions about weather, trail conditions, wildlife sightings, or field safety (${ch.radioFreq}).`,
    `مرحباً مستكشف! معك ${ch.rangerLead} (${station}). اسأل مباشرة عن الطقس، حالة المسارات، مشاهدات الحياة البرية، أو السلامة الميدانية (${ch.radioFreq}).`
  );
  return {
    id: `welcome-${channelId}`,
    userId,
    channelId,
    senderRole: 'RANGER_AGENT' as const,
    senderName: ch.rangerLead,
    senderBadge: station,
    topic: 'GENERAL' as const,
    text,
    suggestedPrompts: getRangerQuickPrompts(channelId, lang),
    createdAtLabel: pick(lang, 'En ligne · ANPN', 'Online · ANPN', 'متصل · ANPN'),
    createdAtMs: 0,
  };
}

export function generateRangerSupportReply(ctx: RangerAgentContext): RangerAgentReply {
  const lang = ctx.lang;
  const topic = detectRangerTopic(ctx.messageText);
  const channel = resolveEffectiveChannelForQuery(ctx.messageText, ctx.channelId);
  const month = ctx.currentMonth ?? new Date().getMonth() + 1;

  const incidents = ctx.incidents || [];
  const trails = ctx.communityTrails || [];
  const markers = ctx.mapFieldMarkers || [];

  const matchingIncidents = incidents.filter(
    (inc) =>
      matchesChannelKeywords(`${inc.title} ${inc.description}`, channel) ||
      (channel.id === 'dispatch' && inc.severity !== 'low')
  );
  const matchingTrails = trails.filter(
    (t) =>
      channel.id === 'dispatch' ||
      t.parkId === channel.id ||
      matchesChannelKeywords(`${t.parkName} ${t.name}`, channel)
  );
  const matchingMarkers = markers.filter(
    (m) =>
      channel.id === 'dispatch' ||
      m.parkId === channel.id ||
      matchesChannelKeywords(`${m.parkName} ${m.title} ${m.description}`, channel)
  );
  const seasonalAlerts = WILDLIFE_SEASONAL_ALERTS.filter(
    (a) =>
      a.activeMonths.includes(month) &&
      (channel.id === 'dispatch' || matchesChannelKeywords(a.parkOrZone, channel))
  );

  const station = pick(lang, channel.stationFr, channel.stationEn, channel.stationAr);
  const parkTitle = pick(lang, channel.labelFr, channel.labelEn, channel.labelAr);
  const parts: string[] = [];

  if (topic === 'EMERGENCY') {
    parts.push(
      pick(
        lang,
        `🚨 ALERTE RANGER (${parkTitle}) : Si vous êtes en détresse immédiate ou blessé, appelez gratuitement le 1404 (Écogardes ANPN) ou le 1300 (SAMU Gabon) et déclenchez le bouton SOS rouge dans Secours pour transmettre vos coordonnées GPS.`,
        `🚨 RANGER PRIORITY (${parkTitle}): If you are injured or in immediate danger, call 1404 (ANPN Eco-Rangers) or 1300 (Gabon EMS) free of charge and press the red SOS trigger in Safety to broadcast your GPS coordinates.`,
        `🚨 تنبيه طوارئ (${parkTitle}): في حال الإصابة أو الخطر الفوري، اتصل مجاناً بالرقم 1404 (حراس ANPN) أو 1300 (الإسعاف) واضغط زر SOS الأحمر لإرسال موقعك عبر GPS.`
      )
    );
    parts.push(
      pick(
        lang,
        `En attente des secours : restez groupés sur un point dégagé ou sentier principal, rationnez l'eau, activez le sifflet toutes les 10 min et préservez la batterie du téléphone (mode économie + carte hors-ligne). Radio : ${channel.radioFreq}.`,
        `While awaiting rescue: stay together on an open clearing or main trail, conserve water, blow your whistle every 10 min, and preserve phone battery (low-power + offline map). Radio: ${channel.radioFreq}.`,
        `أثناء انتظار الإنقاذ: ابقوا معاً في نقطة واضحة، وفروا الماء، استخدموا الصفارة كل 10 دقائق، وحافظوا على بطارية الهاتف. اللاسلكي: ${channel.radioFreq}.`
      )
    );
  } else if (topic === 'WEATHER') {
    parts.push(
      pick(
        lang,
        `🌦️ Bulletin Météo — ${parkTitle} : ${channel.weatherBaselineFr}`,
        `🌦️ Weather Briefing — ${parkTitle}: ${channel.weatherBaselineEn}`,
        `🌦️ النشرة الجوية — ${parkTitle}: ${channel.weatherBaselineAr}`
      )
    );
    const floodAlert = matchingIncidents.find((i) => i.type === 'flood');
    if (floodAlert) {
      parts.push(
        pick(
          lang,
          `⚠️ Point hydrologie signalé : "${floodAlert.title}" (${floodAlert.reportedAt}). Prévoyez sac étanche, vêtements séchage rapide et départ tôt le matin.`,
          `⚠️ Hydrological notice: "${floodAlert.title}" (${floodAlert.reportedAt}). Pack dry bags, quick-dry layers, and plan an early morning departure.`,
          `⚠️ تنبيه مائي مسجل: "${floodAlert.title}" (${floodAlert.reportedAt}). يُنصح بحقيبة مقاومة للماء والانطلاق باكراً.`
        )
      );
    } else {
      parts.push(
        pick(
          lang,
          `Conseil équipement : sac étanche 100%, 2 L d'eau min., répulsif anti-moustiques et poncho respirant.`,
          `Gear tip: waterproof dry bag, at least 2 L of water, insect repellent, and breathable rain poncho.`,
          `نصيحة العتاد: حقيبة مقاومة للماء، 2 لتر ماء على الأقل، طارد حشرات ومعطف مطر.`
        )
      );
    }
  } else if (topic === 'TRAIL') {
    parts.push(
      pick(
        lang,
        `🥾 État des sentiers — ${parkTitle} : ${channel.trailBaselineFr}`,
        `🥾 Trail Conditions — ${parkTitle}: ${channel.trailBaselineEn}`,
        `🥾 حالة المسارات — ${parkTitle}: ${channel.trailBaselineAr}`
      )
    );
    if (matchingIncidents.length > 0) {
      const topInc = matchingIncidents[0];
      parts.push(
        pick(
          lang,
          `🚧 Vigilance en cours (${matchingIncidents.length} alerte(s)) : "${topInc.title}" — ${topInc.description}`,
          `🚧 Active field notice (${matchingIncidents.length} alert(s)): "${topInc.title}" — ${topInc.description}`,
          `🚧 تنبيه ميداني نشط (${matchingIncidents.length}): "${topInc.title}" — ${topInc.description}`
        )
      );
    }
    const riverMarkers = matchingMarkers.filter((m) => m.kind === 'RIVER');
    if (riverMarkers.length > 0) {
      parts.push(
        pick(
          lang,
          `🌊 Rivières/gués signalés sur la carte : ${riverMarkers
            .slice(0, 2)
            .map((r) => `${r.title} (${r.subLabel || r.parkName})`)
            .join(' · ')}.`,
          `🌊 Recent river/ford reports on map: ${riverMarkers
            .slice(0, 2)
            .map((r) => `${r.title} (${r.subLabel || r.parkName})`)
            .join(' · ')}.`,
          `🌊 بلاغات الأنهار والمعابر على الخريطة: ${riverMarkers
            .slice(0, 2)
            .map((r) => `${r.title} (${r.subLabel || r.parkName})`)
            .join(' · ')}.`
        )
      );
    }
    if (matchingTrails.length > 0) {
      const t = matchingTrails[0];
      parts.push(
        pick(
          lang,
          `🧭 Dernier tracé communauté vérifiable : "${t.name}" (${t.distanceKm} km, ${t.difficulty}).`,
          `🧭 Latest community-mapped trail: "${t.name}" (${t.distanceKm} km, ${t.difficulty}).`,
          `🧭 أحدث مسار مرسوم من المجتمع: "${t.name}" (${t.distanceKm} كم).`
        )
      );
    }
  } else if (topic === 'WILDLIFE') {
    parts.push(
      pick(
        lang,
        `🦍 Observations & Faune — ${parkTitle} : ${channel.wildlifeHighlightFr}`,
        `🦍 Wildlife Sightings — ${parkTitle}: ${channel.wildlifeHighlightEn}`,
        `🦍 الحياة البرية — ${parkTitle}: ${channel.wildlifeHighlightAr}`
      )
    );
    const wildlifeMarkers = matchingMarkers.filter((m) => m.kind === 'WILDLIFE');
    if (wildlifeMarkers.length > 0) {
      parts.push(
        pick(
          lang,
          `📍 Repères faune récents de la communauté : ${wildlifeMarkers
            .slice(0, 2)
            .map((w) => `${w.title}${w.subLabel ? ` (${w.subLabel})` : ''}`)
            .join(' · ')}.`,
          `📍 Recent community wildlife pins: ${wildlifeMarkers
            .slice(0, 2)
            .map((w) => `${w.title}${w.subLabel ? ` (${w.subLabel})` : ''}`)
            .join(' · ')}.`,
          `📍 أحدث مواقع الحيوانات المسجلة: ${wildlifeMarkers
            .slice(0, 2)
            .map((w) => `${w.title}${w.subLabel ? ` (${w.subLabel})` : ''}`)
            .join(' · ')}.`
        )
      );
    }
    if (seasonalAlerts.length > 0) {
      const alert = seasonalAlerts[0];
      parts.push(
        pick(
          lang,
          `${alert.icon} Protocole saisonnier (${alert.species}) : ${alert.safetyDistance}. ${alert.observationRule}`,
          `${alert.icon} Seasonal protocol (${alert.species}): keep ${alert.safetyDistance}. Watch silently, never use flash, and follow your ANPN guide.`,
          `${alert.icon} البروتوكول الموسمي (${alert.species}): التزم بمسافة ${alert.safetyDistance} ودون استخدام الفلاش.`
        )
      );
    }
  } else {
    parts.push(
      pick(
        lang,
        `🌿 Poste ${parkTitle} (${station}) à votre écoute ! Nos écogardes patrouillent aujourd'hui (${matchingIncidents.length} alerte(s) suivie(s), ${matchingTrails.length} tracé(s) communautaires répertoriés).`,
        `🌿 ${parkTitle} Ranger Desk (${station}) is online! Our eco-rangers are patrolling today (${matchingIncidents.length} tracked alert(s), ${matchingTrails.length} community trail(s) logged).`,
        `🌿 مركز حراس ${parkTitle} (${station}) في الخدمة! (${matchingIncidents.length} تنبيهات نشطة و${matchingTrails.length} مسارات مسجلة).`
      )
    );
    parts.push(
      pick(
        lang,
        `Demandez-moi la météo du jour, l'état des sentiers & gués, les observations faune récentes ou le protocole d'urgence 1404.`,
        `Ask me about today's weather, trail & river conditions, recent wildlife sightings, or 1404 emergency protocol.`,
        `يمكنك سؤالي عن طقس اليوم، حالة المسارات والأنهار، مشاهدات الحياة البرية، أو إرشادات الطوارئ 1404.`
      )
    );
  }

  return {
    replyText: parts.join('\n\n'),
    topic,
    resolvedChannelId: channel.id,
    rangerName: channel.rangerLead,
    rangerBadge: station,
    suggestedPrompts: getRangerQuickPrompts(channel.id, lang),
  };
}
