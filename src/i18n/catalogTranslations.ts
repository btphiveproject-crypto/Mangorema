/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AppLanguage,
  EcoChallengeDefinition,
  ExpeditionEvent,
  ExpeditionPhoto,
  ExpeditionReview,
  ExpertGuide,
  RentalItem,
  SafetyIncident,
  ShuttleService,
  StoreCategory,
  StoreProduct,
  UserProfile,
  VirtualEcoBadge,
  WeeklyEcoChallengeDefinition,
  WildlifeSeasonalAlert,
  ProfessionalSpecialty,
} from '../types';
type UserBadge = UserProfile['badges'][number];
import type { GabonSiteDefinition } from '../data/gabonSites';
import type { GabonLandscape } from '../data/gabonLandscapes';
import type { GabonDeliveryZone } from '../data/gabonZones';
import type { WeekWindowInfo, CountdownParts } from '../data/weeklyEcoChallenges';
import { getLocaleForLang, pickLang } from '../contexts/LanguageContext';

type LocalizedTriplet<T> = { en: T; ar: T };

const EVENT_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    title: string;
    date: string;
    location: string;
    parkName: string;
    organizer: string;
    description: string;
    duration: string;
    difficulty: string;
    requiredGear?: string[];
    safetyRules?: string[];
    cancellationPolicy?: string;
    participationConditions?: string;
  }>
> = {
  'evt-1': {
    en: {
      title: 'Mondah Bivouac & Canopy',
      date: 'Sat, Dec 12, 2026',
      location: 'Cap Estérias, Estuaire',
      parkName: 'Mondah National Park',
      organizer: 'Libreville Ecotourism Club',
      description:
        '24-hour immersion in the heart of Mondah coastal forest. Botanical trek, night wildlife spotting, and campfire evening.',
      duration: '2 days / 1 night',
      difficulty: 'Moderate',
      requiredGear: [
        'Closed-toe hiking boots',
        'Waterproof headlamp',
        '1.5L water bottle minimum + insect repellent',
        'Lightweight long-sleeved shirt',
      ],
      safetyRules: [
        'Mandatory check-in at the ANPN ranger gate upon entry',
        'Stay grouped with the eco-guide during night walks',
        'Zero plastic waste left at the bivouac site',
      ],
      cancellationPolicy: 'Free cancellation up to 48h before departure (100% refund).',
      participationConditions: 'Ages 10+ (minors accompanied). Standard fitness level.',
    },
    ar: {
      title: 'تخييم وظلة غابة موندا',
      date: 'السبت 12 ديسمبر 2026',
      location: 'كاب إستيرياس، إستوير',
      parkName: 'محمية موندا الوطنية',
      organizer: 'نادي السياحة البيئية ليبرفيل',
      description:
        'انغماس لمدة 24 ساعة في قلب غابة موندا الساحلية. جولة نباتية، رصد ليلي وسهرة حول نار المخيم.',
      duration: 'يومان / ليلة واحدة',
      difficulty: 'متوسط',
      requiredGear: [
        'أحذية مشي مغلقة ومناسبة للمسارات',
        'مصباح رأس مقاوم للماء',
        'زمزمية 1.5 لتر على الأقل + طارد حشرات',
        'قميص خفيف بأكمام طويلة',
      ],
      safetyRules: [
        'تسجيل إلزامي في مركز حراس ANPN عند الدخول',
        'البقاء ضمن المجموعة مع المرشد البيئي أثناء المسير الليلي',
        'منع ترك أي نفايات بلاستيكية في موقع التخييم',
      ],
      cancellationPolicy: 'إلغاء مجاني حتى 48 ساعة قبل الانطلاق (استرداد 100%).',
      participationConditions: 'بدءًا من 10 سنوات (بمرافقة). لياقة بدنية متوسطة.',
    },
  },
  'evt-2': {
    en: {
      title: 'Djidji Waterfalls Expedition',
      date: 'Fri, Dec 18, 2026',
      location: 'Makokou, Ogooué-Ivindo',
      parkName: 'Ivindo National Park (UNESCO)',
      organizer: 'Equator Adventures Team & Steph',
      description:
        'Adventure trek to the spectacular Djidji waterfalls. River crossings, large mammal tracking, and suspended jungle camp.',
      duration: '3 days / 2 nights',
      difficulty: 'Expedition',
      requiredGear: [
        'Waterproof 50–65L backpack',
        'Deep-lug boots for mud & river crossings',
        'Trekking poles & personal first-aid kit',
        'Mosquito-net hammock or compact tent',
      ],
      safetyRules: [
        'Strict safety distance from forest elephants (min 80m)',
        'Lifejacket mandatory during pirogue river crossings',
        'Live GPS tracking maintained by the expedition leader',
      ],
      cancellationPolicy: '100% refund up to 7 days prior, 50% up to 72h prior.',
      participationConditions: 'Adults only (+18) experienced in rainforest trekking.',
    },
    ar: {
      title: 'رحلة استكشافية إلى شلالات دجيدجي',
      date: 'الجمعة 18 ديسمبر 2026',
      location: 'ماكوكو، أوغوي-إيفيندو',
      parkName: 'محمية إيفيندو الوطنية (اليونسكو)',
      organizer: 'فريق مغامرات خط الاستواء وستيف',
      description:
        'مسير مغامرة إلى شلالات دجيدجي المهيبة. عبور الأنهار، تتبع آثار الثدييات الكبرى ومخيم معلق.',
      duration: '3 أيام / ليلتان',
      difficulty: 'استكشافية',
      requiredGear: [
        'حقيبة ظهر مقاومة للماء 50-65 لتر',
        'أحذية بنعل عميق للطين والأنهار',
        'عصي مشي وحقيبة إسعافات أولية شخصية',
        'أرجوحة شبكية أو خيمة مدمجة',
      ],
      safetyRules: [
        'الالتزام التام بمسافة الأمان عن أفيال الغابة (80م على الأقل)',
        'ارتداء سترة النجاة إلزامي أثناء عبور النهر بالقارب',
        'تتبع GPS نشط طوال الرحلة عبر قائد البعثة',
      ],
      cancellationPolicy: 'استرداد 100% حتى 7 أيام قبل الموعد، و50% حتى 72 ساعة قبله.',
      participationConditions: 'للبالغين فقط (+18 سنة) من ذوي الخبرة في الغابات المطيرة.',
    },
  },
  'evt-3': {
    en: {
      title: 'Nyonié Coastal Safari & Bivouac',
      date: 'Sat, Dec 26, 2026',
      location: 'Nyonié, Pongara Nat. Park',
      parkName: 'Pongara National Park',
      organizer: 'United Guides of Komo-Océan',
      description:
        'Speedboat departure from Port-Môle across the estuary, followed by a 4x4 safari to Nyonié camp. Beach elephants and leatherback turtles.',
      duration: '2 days / 1 night',
      difficulty: 'Easy',
      requiredGear: [
        'Reef-safe biodegradable sunscreen & sun hat',
        'Sunglasses + light windbreaker for boat crossing',
        'Red-light headlamp recommended for night turtle watch',
      ],
      safetyRules: [
        'Mandatory SOLAS lifejacket during Port-Môle boat crossing',
        'No camera flashes near nesting leatherback turtles',
        'Follow Komo-Océan ranger instructions at all times',
      ],
      cancellationPolicy: 'Free cancellation up to 48h prior or complimentary weather reschedule.',
      participationConditions: 'All ages and families welcome (ages 6+).',
    },
    ar: {
      title: 'سفاري ساحلي وتخييم نيونيي',
      date: 'السبت 26 ديسمبر 2026',
      location: 'نيونيي، محمية بونغارا الوطنية',
      parkName: 'محمية بونغارا الوطنية',
      organizer: 'مرشدو كومو-أوسيان المتحدون',
      description:
        'انطلاق بالقارب من ميناء Port-Môle ثم سفاري دفع رباعي إلى مخيم نيونيي. أفيال على الشاطئ وسلاحف بحرية.',
      duration: 'يومان / ليلة واحدة',
      difficulty: 'سهل',
      requiredGear: [
        'واقي شمس قابل للتحلل وقبعة',
        'نظارات شمسية وسترة خفيفة للرياح أثناء الإبحار',
        'مصباح بضوء أحمر للرصد الليلي للسلاحف',
      ],
      safetyRules: [
        'ارتداء سترة النجاة SOLAS إلزامي أثناء عبور Port-Môle',
        'يُمنع استخدام فلاش الكاميرا قرب السلاحف الجلدية',
        'احترام تعليمات مرشدي كومو-أوسيان في جميع الأوقات',
      ],
      cancellationPolicy: 'إلغاء مجاني حتى 48 ساعة قبل الموعد أو تأجيل مجاني حسب الطقس.',
      participationConditions: 'مناسب للجميع وللعائلات (بدءًا من 6 سنوات).',
    },
  },
  'evt-4': {
    en: {
      title: 'Wonga Mangrove & Lagoon Restoration',
      date: 'Sun, Dec 27, 2026',
      location: 'Wonga-Wongué Reserve, Ogooué-Maritime',
      parkName: 'Wonga-Wongué Reserve',
      organizer: 'Ministry of Water & Forests x Rangers',
      description:
        'Citizen eco-volunteering mission to replant mangrove seedlings and raise awareness on coastal wetland protection.',
      duration: '1 day',
      difficulty: 'Easy',
      requiredGear: [
        'Rubber boots or water-resistant shoes for mud/saltwater',
        'Gardening gloves (provided if needed)',
        'Reusable bottle & cap',
      ],
      safetyRules: [
        'Tide & wetland safety briefing by park rangers',
        'Work in pairs in mangrove planting zones',
      ],
      cancellationPolicy: 'Free citizen event — free cancellation anytime.',
      participationConditions: 'Open to all volunteers aged 12+.',
    },
    ar: {
      title: 'إعادة تأهيل المانغروف وبحيرة وونغا',
      date: 'الأحد 27 ديسمبر 2026',
      location: 'محمية وونغا-وونغي، أوغوي البحرية',
      parkName: 'محمية وونغا-وونغي',
      organizer: 'وزارة المياه والغابات × حراس الطبيعة',
      description:
        'مبادرة تطوع بيئي لإعادة غرس أشجار المانغروف والتوعية بحماية المناطق الرطبة الساحلية.',
      duration: 'يوم واحد',
      difficulty: 'سهل',
      requiredGear: [
        'أحذية طويلة مناسبة للطين والمياه المالحة',
        'قفازات زراعية (تتوفر عند الحاجة)',
        'زمزمية قابلة لإعادة الاستخدام وقبعة',
      ],
      safetyRules: [
        'إيجاز سلامة المد والجزر والمناطق الرطبة من الحراس',
        'العمل ضمن ثنائيات في مناطق التشجير',
      ],
      cancellationPolicy: 'فعالية تطوعية مجانية — إلغاء حر في أي وقت.',
      participationConditions: 'مفتوحة لجميع المتطوعين من سن 12 عامًا فأكثر.',
    },
  },
  'evt-5': {
    en: {
      title: 'Kinguélé & Crystal Ridges Trek',
      date: 'Sat, Jan 09, 2027',
      location: 'Kinguélé, Crystal Mountains',
      parkName: 'Crystal Mountains National Park',
      organizer: 'Gabonese Hikers Association',
      description:
        'Ascent of the misty Crystal Mountains hills, famous for Central Africa’s richest diversity of wild orchids and rare flora.',
      duration: '1 intensive day',
      difficulty: 'Challenging',
      requiredGear: [
        'High-grip trail or trekking shoes',
        'Breathable waterproof jacket',
        '2L of water + energy bars',
      ],
      safetyRules: [
        'Slippery slopes after rain: stay on the guide’s marked line',
        'Do not pick or disturb protected wild orchids',
      ],
      cancellationPolicy: 'Free cancellation up to 48h before departure.',
      participationConditions: 'Good cardio endurance recommended (+580m ascent).',
    },
    ar: {
      title: 'مسير قمم كينغويلي وجبال الكريستال',
      date: 'السبت 09 يناير 2027',
      location: 'كينغويلي، جبال الكريستال',
      parkName: 'محمية جبال الكريستال الوطنية',
      organizer: 'جمعية المتنزهين الغابونيين',
      description:
        'صعود تلال جبال الكريستال الضبابية المشهورة بأغنى تنوع للأوركيد البرية والنباتات النادرة في وسط أفريقيا.',
      duration: 'يوم مكثف واحد',
      difficulty: 'رياضي',
      requiredGear: [
        'أحذية مسارات ذات تماسك عالٍ',
        'سترة مقاومة للمطر وجيدة التهوية',
        'لتران من الماء + ألواح طاقة',
      ],
      safetyRules: [
        'منحدرات زلقة بعد المطر: التزم بمسار المرشد المحدد',
        'يُمنع قطف أو إتلاف أزهار الأوركيد المحمية',
      ],
      cancellationPolicy: 'إلغاء مجاني حتى 48 ساعة قبل الانطلاق.',
      participationConditions: 'يوصى بلياقة قلبية جيدة (صعود +580م).',
    },
  },
};

export function localizeEvent(evt: ExpeditionEvent, lang: AppLanguage): ExpeditionEvent {
  if (lang === 'fr') return evt;
  const entry = EVENT_TRANSLATIONS[evt.id]?.[lang];
  if (!entry) return evt;
  return {
    ...evt,
    title: entry.title,
    date: entry.date,
    location: entry.location,
    parkName: entry.parkName,
    organizer: entry.organizer,
    description: entry.description,
    duration: entry.duration,
    difficulty: entry.difficulty as ExpeditionEvent['difficulty'],
    requiredGear: entry.requiredGear ?? evt.requiredGear,
    safetyRules: entry.safetyRules ?? evt.safetyRules,
    cancellationPolicy: entry.cancellationPolicy ?? evt.cancellationPolicy,
    participationConditions: entry.participationConditions ?? evt.participationConditions,
  };
}

const COLLECTION_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ title: string; subtitle: string; badge: string }>
> = {
  estuaire: {
    en: {
      title: 'Greater Libreville Weekends',
      subtitle: 'Mondah, Pongara & Cap Estérias under 2h away',
      badge: 'Popular',
    },
    ar: {
      title: 'عطلات نهاية الأسبوع قرب ليبرفيل',
      subtitle: 'موندا وبونغارا وكاب إستيرياس في أقل من ساعتين',
      badge: 'رائج',
    },
  },
  unesco: {
    en: {
      title: 'UNESCO Parks & Wildlife',
      subtitle: 'Ivindo, Loango & La Lopé with certified trackers',
      badge: 'Wild Nature',
    },
    ar: {
      title: 'محميات اليونسكو والحياة البرية',
      subtitle: 'إيفيندو ولوانغو ولا لوبي مع متتبعين معتمدين',
      badge: 'طبيعة برية',
    },
  },
  eco: {
    en: {
      title: 'Zero-Waste Actions',
      subtitle: 'Mangrove replanting, clean beaches & eco-challenges',
      badge: 'Ecotourism',
    },
    ar: {
      title: 'مبادرات بلا نفايات',
      subtitle: 'تشجير المانغروف وتنظيف الشواطئ والتحديات البيئية',
      badge: 'سياحة بيئية',
    },
  },
};

export function localizeCollection<T extends { id: string; title: string; subtitle: string; badge: string }>(
  col: T,
  lang: AppLanguage
): T {
  if (lang === 'fr') return col;
  const entry = COLLECTION_TRANSLATIONS[col.id]?.[lang];
  return entry ? { ...col, ...entry } : col;
}

const PRODUCT_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    name: string;
    brand?: string;
    description: string;
    specs: string[];
    pickupLocation: string;
    weightOrSize?: string;
    badgeText?: string;
  }>
> = {
  'prod-1': {
    en: {
      name: 'Laterite & Rainforest Trekking Boots',
      description:
        'High-grip Contagrip sole engineered for muddy Mondah trails and wet Crystal Mountains ridges.',
      specs: ['Quick-dry breathable membrane', 'Reinforced toe cap', 'Self-cleaning 5mm lugs'],
      pickupLocation: 'MANGOREMA Charbonnages Store',
      weightOrSize: 'Sizes EU 38 to 46',
      badgeText: 'Gabon Best-Seller',
    },
    ar: {
      name: 'أحذية مشي للغابات والطين الاستوائي',
      description:
        'نعل عالي التماسك مصمم لمسارات موندا الموحلة وقمم جبال الكريستال الرطبة.',
      specs: ['غشاء جيد التهوية وسريع الجفاف', 'مقدمة معززة للحماية من الصخور', 'نتوءات 5 ملم ذاتية التنظيف'],
      pickupLocation: 'متجر MANGOREMA شاربوناج',
      weightOrSize: 'المقاسات 38 إلى 46',
      badgeText: 'الأكثر مبيعًا في الغابون',
    },
  },
  'prod-2': {
    en: {
      name: 'Waterproof Headlamp 800 Lumens',
      description:
        'Dual white beam + discreet red-light mode essential for watching leatherback turtle nesting in Pongara.',
      specs: ['USB-C rechargeable battery + AAA support', 'IPX4 equatorial rain resistance', 'Integrated emergency whistle'],
      pickupLocation: 'Charbonnages & Port-Môle',
      weightOrSize: '88 g',
      badgeText: 'Pongara Essential',
    },
    ar: {
      name: 'مصباح رأس مقاوم للماء 800 لومن',
      description:
        'إضاءة مزدوجة بيضاء وحمراء هادئة ضرورية لمراقبة تعشيش السلاحف الجلدية في بونغارا.',
      specs: ['بطارية قابلة للشحن USB-C مع دعم البطاريات العادية', 'مقاوم للأمطار الاستوائية IPX4', 'صافرة طوارئ مدمجة'],
      pickupLocation: 'شاربوناج وميناء Port-Môle',
      weightOrSize: '88 غ',
      badgeText: 'أساسي في بونغارا',
    },
  },
  'prod-3': {
    en: {
      name: 'Breathable Waterproof Shell Jacket 15,000mm',
      description:
        'Lightweight protection against sudden tropical downpours with underarm vents and adjustable storm hood.',
      specs: ['100% heat-sealed waterproof seams', 'Packs into chest pocket', 'Subtle reflective strips'],
      pickupLocation: 'MANGOREMA Charbonnages Store',
      weightOrSize: 'Sizes S to XXL',
    },
    ar: {
      name: 'سترة مطر قابلة للتهوية 15,000 مم',
      description:
        'حماية خفيفة من الأمطار الاستوائية المفاجئة مع فتحات تهوية وغطاء رأس قابل للتعديل.',
      specs: ['درزات محكمة ومقاومة للماء 100%', 'تُطوى داخل جيب الصدر', 'شرائط عاكسة للسلامة'],
      pickupLocation: 'متجر MANGOREMA شاربوناج',
      weightOrSize: 'المقاسات S إلى XXL',
    },
  },
  'prod-4': {
    en: {
      name: 'Foldable Bivouac Stove + Titanium Pot',
      description:
        'Ultra-compact outdoor cooking kit: boils 1L of water in 3m30 even in coastal Nyonié winds.',
      specs: ['High-efficiency windproof burner', '900ml graduated pot with insulated handles', 'Protected piezo igniter'],
      pickupLocation: 'Akanda & Charbonnages',
      weightOrSize: '265 g complete',
    },
    ar: {
      name: 'موقد تخييم قابل للطي + قدر تيتانيوم',
      description:
        'عدة طهي خارجية فائقة الصغر: تغلي لتر ماء خلال 3.5 دقائق حتى مع رياح نيونيي الساحلية.',
      specs: ['شعلة مقاومة للرياح عالية الكفاءة', 'قدر مدرج 900 مل بمقابض معزولة', 'مشعل ذاتي محمي'],
      pickupLocation: 'أكاندا وشاربوناج',
      weightOrSize: '265 غ بالكامل',
    },
  },
  'prod-5': {
    en: {
      name: 'HD 10x42 Wildlife Binoculars',
      description:
        'Bright nitrogen-purged fogproof optics for spotting mandrills, rare birds, and elephants in dense forest.',
      specs: ['10x magnification, 42mm objective', 'Waterproof & nitrogen fogproof', 'Chest harness included'],
      pickupLocation: 'Batterie 4 & Charbonnages',
      weightOrSize: '605 g',
      badgeText: 'Pro Optics',
    },
    ar: {
      name: 'منظار مراقبة الحياة البرية HD 10x42',
      description:
        'بصريات ساطعة مقاومة للضباب بالنيتروجين لرصد الماندريل والطيور النادرة والأفيال في الغابات الكثيفة.',
      specs: ['تكبير 10x وعدسة 42 مم', 'مقاوم للماء والضباب', 'حزام صدر مرفق'],
      pickupLocation: 'باتري 4 وشاربوناج',
      weightOrSize: '605 غ',
      badgeText: 'بصريات احترافية',
    },
  },
  'prod-6': {
    en: {
      name: 'IP67 20,000 mAh Solar Powerbank',
      description:
        'Guaranteed smartphone & GPS power for 4 days of off-grid forest expeditions.',
      specs: ['22.5W USB-C PD fast charging', 'Shockproof dust & rain resistant shell', 'Backup solar panel + SOS light'],
      pickupLocation: 'Charbonnages · Okala · Owendo',
      weightOrSize: '390 g',
    },
    ar: {
      name: 'بنك طاقة شمسي 20,000 مللي أمبير IP67',
      description:
        'طاقة مضمونة للهاتف وأجهزة GPS لمدة 4 أيام بعيدًا عن الكهرباء.',
      specs: ['شحن سريع USB-C PD بقدرة 22.5 واط', 'هيكل مقاوم للصدمات والغبار والمطر', 'لوح شمسي احتياطي ومصباح طوارئ'],
      pickupLocation: 'شاربوناج · أوكالا · أويندو',
      weightOrSize: '390 غ',
    },
  },
  'prod-7': {
    en: {
      name: 'MANGOREMA Engraved Insulated Flask 1L',
      brand: 'MANGOREMA Official Collection',
      description:
        'Double-wall stainless steel engraved with the MANGOREMA Pangolin. Keeps water cold 24h and reduces single-use plastics in parks.',
      specs: ['BPA-free 18/8 stainless steel', '24h cold / 12h hot', 'Leakproof carabiner cap'],
      pickupLocation: 'All Libreville pickup points',
      weightOrSize: '1 Liter',
      badgeText: 'MANGOREMA Official',
    },
    ar: {
      name: 'زمزمية حرارية محفورة MANGOREMA 1 لتر',
      brand: 'تشكيلة MANGOREMA الرسمية',
      description:
        'فولاذ مقاوم للصدأ مزدوج الجدار يحفظ البرودة 24 ساعة ويحد من البلاستيك داخل المحميات.',
      specs: ['فولاذ 18/8 خالٍ من BPA', '24 ساعة برودة / 12 ساعة حرارة', 'غطاء مانع للتسرب مع مشبك'],
      pickupLocation: 'جميع نقاط الاستلام في ليبرفيل',
      weightOrSize: '1 لتر',
      badgeText: 'منتج رسمي',
    },
  },
  'prod-8': {
    en: {
      name: 'Eco-Fiber Technical Tee "Gabon Lives Outdoors"',
      brand: 'MANGOREMA Official Collection',
      description:
        'Breathable anti-UV organic cotton & recycled polyester blend in Gabon copper and rainforest colors.',
      specs: ['Ultra-fast moisture-wicking dry', 'UPF 40+ sun protection', 'Breathable unisex fit'],
      pickupLocation: 'All Libreville pickup points',
      weightOrSize: 'Sizes XS to XXL',
      badgeText: 'Official Merch',
    },
    ar: {
      name: 'قميص تقني بيئي "الغابون يُعاش في الطبيعة"',
      brand: 'تشكيلة MANGOREMA الرسمية',
      description:
        'نسيج قطني عضوي وبوليستر معاد تدويره مقاوم للأشعة فوق البنفسجية بألوان الغابون.',
      specs: ['جفاف فائق السرعة ومقاوم للرطوبة', 'حماية شمسية UPF 40+', 'قصة مريحة للجنسين'],
      pickupLocation: 'جميع نقاط الاستلام في ليبرفيل',
      weightOrSize: 'المقاسات XS إلى XXL',
      badgeText: 'منتج رسمي',
    },
  },
  'prod-9': {
    en: {
      name: 'Telescopic Carbon Trekking Poles (Pair)',
      description:
        'Maximum stability on steep descents and river crossings in Ivindo or the Crystal Mountains.',
      specs: ['Aluminum FlickLock quick locks', 'Sweat-wicking cork grips', 'Mud baskets included'],
      pickupLocation: 'MANGOREMA Charbonnages Store',
      weightOrSize: '430 g per pair',
    },
    ar: {
      name: 'عصي مشي تلسكوبية من الكربون (زوج)',
      description:
        'ثبات فائق في المنحدرات الشديدة وعبور الأنهار في إيفيندو وجبال الكريستال.',
      specs: ['أقفال ألمنيوم سريعة FlickLock', 'مقابض فلين مانعة للتعرق', 'أقراص طين مرفقة'],
      pickupLocation: 'متجر MANGOREMA شاربوناج',
      weightOrSize: '430 غ للزوج',
    },
  },
};

export function localizeProduct(product: StoreProduct, lang: AppLanguage): StoreProduct {
  if (lang === 'fr') return product;
  const entry = PRODUCT_TRANSLATIONS[product.id]?.[lang];
  if (!entry) return product;
  return {
    ...product,
    name: entry.name,
    brand: entry.brand ?? product.brand,
    description: entry.description,
    specs: entry.specs,
    pickupLocation: entry.pickupLocation,
    weightOrSize: entry.weightOrSize ?? product.weightOrSize,
    badgeText: entry.badgeText ?? product.badgeText,
  };
}

const RENTAL_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    name: string;
    partnerName: string;
    pickupLocation: string;
    specs: string[];
    conditionChecklist: string[];
  }>
> = {
  'rent-1': {
    en: {
      name: 'Equatorial Bivouac Dome Tent 3P',
      partnerName: 'EquipOutdoor Gabon — Charbonnages',
      pickupLocation: 'Charbonnages Roundabout (opp. Pharmacy)',
      specs: ['Heat-taped waterproof flysheet', 'Fine anti-sandfly mosquito mesh', 'Ultra-compact 3.1 kg', 'Reinforced high-density groundsheet'],
      conditionChecklist: ['Outer fly and zippers inspected', '3 anodized aluminum poles complete', '12 forest aluminum pegs', 'Waterproof bag & pitch guide'],
    },
    ar: {
      name: 'خيمة قبة للتخييم الاستوائي 3 أشخاص',
      partnerName: 'إيكيب أوتدور الغابون — شاربوناج',
      pickupLocation: 'دوار شاربوناج (مقابل الصيدلية)',
      specs: ['طبقة علوية محكمة ضد المطر', 'ناموسية دقيقة ضد الحشرات', 'وزن خفيف 3.1 كغ', 'أرضية معززة عالية الكثافة'],
      conditionChecklist: ['فحص القماش الخارجي والسحابات', '3 أعمدة ألمنيوم مكتملة', '12 وتد تثبيت للغابة', 'حقيبة مقاومة للماء ودليل التركيب'],
    },
  },
  'rent-2': {
    en: {
      name: 'Deep Forest Trekking Backpack 65L+10L',
      partnerName: 'Akanda Adventure Rentals — Akanda',
      pickupLocation: 'Camp de Gaulle / Akanda Junction',
      specs: ['Suspended breathable mesh back', 'ANPN yellow rain cover included', 'Pole loops & sleeping pad straps', 'Empty weight: 2.0 kg'],
      conditionChecklist: ['Shoulder straps & hip belt intact', 'Waterproof zippers working smoothly', 'Rain cover present in bottom pocket'],
    },
    ar: {
      name: 'حقيبة ظهر للغابات العميقة 65+10 لتر',
      partnerName: 'أكاندا للمغامرات — دوار أكاندا',
      pickupLocation: 'مفترق كامب ديغول / أكاندا',
      specs: ['ظهر شبكي معلق مضاد للتعرق', 'غطاء مطر أصفر مقاوم للماء مرفق', 'حامل عصي وأحزمة بساط', 'الوزن فارغة: 2.0 كغ'],
      conditionChecklist: ['سلامة أحزمة الكتف والخصر', 'سحابات مقاومة للماء سليمة', 'غطاء المطر متوفر في الجيب السفلي'],
    },
  },
  'rent-3': {
    en: {
      name: '29" Rainforest All-Terrain MTB',
      partnerName: 'VTT Gabon Évasion — Batterie 4',
      pickupLocation: 'Batterie 4 (near Consulate)',
      specs: ['Shimano 180mm hydraulic disc brakes', 'Maxxis Tubeless mud & laterite tires', 'Lockable RockShox 100mm fork', 'Puncture kit, pump & helmet included'],
      conditionChecklist: ['Tire pressure & tread checked', 'Hydraulic brakes tested', 'Smooth 1x10 shifting', 'Helmet cleaned and sanitized'],
    },
    ar: {
      name: 'دراجة جبلية للغابات 29 بوصة',
      partnerName: 'ف.ت.ت الغابون — باتري 4',
      pickupLocation: 'باتري 4 (قرب القنصلية)',
      specs: ['فرامل قرصية هيدروليكية Shimano', 'إطارات Maxxis مخصصة للطين واللاتيريت', 'ممتص صدمات أمامي 100 مم', 'عدة إصلاح ومضخة وخوذة مرفقة'],
      conditionChecklist: ['فحص ضغط الإطارات', 'اختبار الفرامل الهيدروليكية', 'سلاسة ناقل السرعات 1x10', 'خوذة معقمة ونظيفة'],
    },
  },
  'rent-4': {
    en: {
      name: 'Satellite SOS & GPS Emergency Beacon',
      partnerName: 'ANPN Safety & Gabon Telecom Satellite',
      pickupLocation: 'ANPN Batterie 4 HQ or Charbonnages',
      specs: ['100% Gabon satellite coverage (no 4G needed)', 'SOS button linked to ANPN Security HQ', 'Two-way satellite SMS to family', '100-hour battery life in 10-min tracking'],
      conditionChecklist: ['Lithium battery charged 100%', 'Screen & rugged body crack-free', 'Neck lanyard & carabiner attached', 'Iridium satellite sync verified'],
    },
    ar: {
      name: 'جهاز تتبع GPS وطوارئ بالأقمار الصناعية SOS',
      partnerName: 'سلامة ANPN والغابون للاتصالات الفضائية',
      pickupLocation: 'مقر ANPN باتري 4 أو شاربوناج',
      specs: ['تغطية فضائية 100% في الغابون بدون 4G', 'زر طوارئ SOS مرتبط بمركز ANPN', 'رسائل نصية فضائية للأقارب', 'بطارية تدوم 100 ساعة'],
      conditionChecklist: ['شحن البطارية 100%', 'شاشة وهيكل خاليان من الكسور', 'حبل تعليق ومشبك أمان', 'نجاح اختبار المزامنة الفضائية Iridium'],
    },
  },
  'rent-5': {
    en: {
      name: 'Tropical Sleep Kit (Bag + Insulated Pad)',
      partnerName: 'EquipOutdoor Gabon — Charbonnages',
      pickupLocation: 'Charbonnages Roundabout (opp. Pharmacy)',
      specs: ['Breathable fabric for equatorial humidity', 'Ultra-compact 520g inflatable mat', 'Freshly washed cotton liner', 'Waterproof compression sack'],
      conditionChecklist: ['Clean sleeping bag with no tears', 'Pad air valve leak-tested', 'Patch repair kit included in sack'],
    },
    ar: {
      name: 'طقم نوم استوائي (كيس نوم + بساط عازل)',
      partnerName: 'إيكيب أوتدور الغابون — شاربوناج',
      pickupLocation: 'دوار شاربوناج (مقابل الصيدلية)',
      specs: ['قماش مسامي مناسب للرطوبة الاستوائية', 'بساط هوائي خفيف 520 غ', 'ملاءة قطنية نظيفة ومعقمة', 'حقيبة ضغط مقاومة للماء'],
      conditionChecklist: ['كيس نوم نظيف وخالٍ من التمزق', 'اختبار صمام الهواء في البساط', 'توفر عدة الترقيع داخل الحقيبة'],
    },
  },
  'rent-6': {
    en: {
      name: 'Waterproof 4K Action Camera Photo Kit',
      partnerName: 'Gabon Lens Outdoor — Batterie 4',
      pickupLocation: 'Batterie 4 (near Consulate)',
      specs: ['Stabilized 5.3K video waterproof to 10m', '128GB high-speed microSD included', 'Floating pole + backpack mount', '3 Enduro batteries + dive housing'],
      conditionChecklist: ['Lens and rear screen scratch-free', '3 batteries charged to 100%', 'Battery door seal inspected'],
    },
    ar: {
      name: 'طقم تصوير وكاميرا حركة 4K مقاومة للماء',
      partnerName: 'عدسة الغابون — باتري 4',
      pickupLocation: 'باتري 4 (قرب القنصلية)',
      specs: ['فيديو 5.3K مستقر مقاوم للماء حتى 10م', 'بطاقة ذاكرة 128 غيغا مرفقة', 'عصا عائمة وحامل حقيبة', '3 بطاريات وغطاء غوص'],
      conditionChecklist: ['العدسة والشاشة خاليتان من الخدوش', 'شحن 3 بطاريات 100%', 'فحص عازل باب البطارية'],
    },
  },
};

export function localizeRental(rental: RentalItem, lang: AppLanguage): RentalItem {
  if (lang === 'fr') return rental;
  const entry = RENTAL_TRANSLATIONS[rental.id]?.[lang];
  if (!entry) return rental;
  return {
    ...rental,
    name: entry.name,
    partnerName: entry.partnerName,
    pickupLocation: entry.pickupLocation,
    specs: entry.specs,
    conditionChecklist: entry.conditionChecklist,
  };
}

const SHUTTLE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    type: string;
    vehicleType?: string;
    departurePoint: string;
    destination: string;
    departureHub?: string;
    destinationHub?: string;
    pickupStops?: string[];
    vehicleStatus: string;
  }>
> = {
  'shut-1': {
    en: {
      type: '15-Seat Minibus',
      vehicleType: 'Air-Conditioned 15-Seat Minibus',
      departurePoint: 'Charbonnages Roundabout (opp. gas station)',
      destination: 'Mondah National Park (ANPN Post)',
      departureHub: 'Libreville · Charbonnages',
      destinationHub: 'Mondah / Cap Estérias',
      pickupStops: ['Charbonnages', 'Okala', 'Angondjé', 'Mondah ANPN'],
      vehicleStatus: 'Last seats',
    },
    ar: {
      type: 'حافلة صغيرة 15 مقعدًا',
      vehicleType: 'حافلة صغيرة مكيفة 15 مقعدًا',
      departurePoint: 'دوار شاربوناج (مقابل المحطة)',
      destination: 'محمية موندا الوطنية (مركز ANPN)',
      departureHub: 'ليبرفيل · شاربوناج',
      destinationHub: 'موندا / كاب إستيرياس',
      pickupStops: ['شاربوناج', 'أوكالا', 'أنغوندجي', 'موندا ANPN'],
      vehicleStatus: 'المقاعد الأخيرة',
    },
  },
  'shut-2': {
    en: {
      type: '4x4 Off-Road',
      vehicleType: '4x4 Safari Off-Road SUV',
      departurePoint: 'Okala Junction (bakery)',
      destination: 'Cap Estérias / Mondah Lighthouse',
      departureHub: 'Akanda · Okala',
      destinationHub: 'Mondah / Cap Estérias',
      pickupStops: ['Okala Junction', 'La Sablière', 'Cap Estérias'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'دفع رباعي 4x4',
      vehicleType: 'سيارة سفاري دفع رباعي 4x4',
      departurePoint: 'مفترق أوكالا (المخبز)',
      destination: 'كاب إستيرياس / منارة موندا',
      departureHub: 'أكاندا · أوكالا',
      destinationHub: 'موندا / كاب إستيرياس',
      pickupStops: ['مفترق أوكالا', 'لا سابليير', 'كاب إستيرياس'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-3': {
    en: {
      type: 'Fast Certified Pirogue',
      vehicleType: 'SOLAS-Certified Fast Pirogue',
      departurePoint: 'Libreville Port-Môle (South Pier)',
      destination: 'Pointe Denis / Pongara Park Wharf',
      departureHub: 'Libreville · Port-Môle',
      destinationHub: 'Pointe-Denis / Pongara',
      pickupStops: ['Port-Môle South Pier', 'Pointe-Denis', 'Pongara ANPN'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'قارب سريع معتمد',
      vehicleType: 'قارب سريع معتمد SOLAS',
      departurePoint: 'ميناء Port-Môle ليبرفيل (الرصيف الجنوبي)',
      destination: 'بوانت دينيس / رصيف محمية بونغارا',
      departureHub: 'ليبرفيل · Port-Môle',
      destinationHub: 'بوانت دينيس / بونغارا',
      pickupStops: ['ميناء Port-Môle', 'بوانت دينيس', 'بونغارا ANPN'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-4': {
    en: {
      type: 'Owendo Express Shuttle',
      vehicleType: 'Air-Conditioned Express Van',
      departurePoint: 'Owendo Railway Station',
      destination: 'Kango / Komo Ecotourism Base',
      departureHub: 'Owendo · Station',
      destinationHub: 'Kango',
      pickupStops: ['Owendo Station', 'PK12', 'Ntoum', 'Kango / Komo'],
      vehicleStatus: 'Last seats',
    },
    ar: {
      type: 'حافلة أويندو السريعة',
      departurePoint: 'محطة قطار أويندو',
      destination: 'قاعدة كانغو / كومو للسياحة البيئية',
      departureHub: 'أويندو · المحطة',
      destinationHub: 'كانغو',
      pickupStops: ['محطة أويندو', 'PK12', 'نتوم', 'كانغو / كومو'],
      vehicleStatus: 'المقاعد الأخيرة',
    },
  },
  'shut-5': {
    en: {
      type: '15-Seat Minibus',
      departurePoint: 'PK8 Bus Terminal (Libreville)',
      destination: 'Cocobeach / Muni-Mondah Bay Pier',
      departureHub: 'Libreville · PK8',
      destinationHub: 'Cocobeach',
      pickupStops: ['PK8 Terminal', 'PK12 Junction', 'Ntoum', 'Kouamé', 'Cocobeach'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة صغيرة 15 مقعدًا',
      departurePoint: 'محطة حافلات PK8 (ليبرفيل)',
      destination: 'كوكوبيتش / رصيف خليج موندا-موني',
      departureHub: 'ليبرفيل · PK8',
      destinationHub: 'كوكوبيتش',
      pickupStops: ['محطة PK8', 'مفترق PK12', 'نتوم', 'كوامي', 'كوكوبيتش'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-6': {
    en: {
      type: '4x4 Off-Road',
      departurePoint: 'Léon Mba Junction / Airport (Libreville)',
      destination: 'Cocobeach · Seafront & Corisco Pier',
      departureHub: 'Libreville · Léon Mba',
      destinationHub: 'Cocobeach',
      pickupStops: ['Léon Mba Junction', 'Charbonnages', 'Ntoum', 'Cocobeach'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'دفع رباعي 4x4',
      departurePoint: 'مفترق ليون مبا / المطار (ليبرفيل)',
      destination: 'كوكوبيتش · الواجهة البحرية ورصيف كوريسكو',
      departureHub: 'ليبرفيل · ليون مبا',
      destinationHub: 'كوكوبيتش',
      pickupStops: ['مفترق ليون مبا', 'شاربوناج', 'نتوم', 'كوكوبيتش'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-7': {
    en: {
      type: '15-Seat Minibus',
      departurePoint: 'Ntoum Town Center Junction (Petro Station)',
      destination: 'Cocobeach / Komo-Ocean Beaches',
      departureHub: 'Ntoum · Center',
      destinationHub: 'Cocobeach',
      pickupStops: ['Ntoum Center', 'Kouamé', 'Cocobeach'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة صغيرة 15 مقعدًا',
      departurePoint: 'وسط نتوم (محطة بترو)',
      destination: 'كوكوبيتش / شواطئ كومو-أوسيان',
      departureHub: 'نتوم · المركز',
      destinationHub: 'كوكوبيتش',
      pickupStops: ['مركز نتوم', 'كوامي', 'كوكوبيتش'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-8': {
    en: {
      type: '15-Seat Minibus',
      departurePoint: 'PK8 Bus Terminal (Libreville)',
      destination: 'Kango Center / Komo River Bridge',
      departureHub: 'Libreville · PK8',
      destinationHub: 'Kango',
      pickupStops: ['PK8 Terminal', 'PK12', 'Ntoum', 'Kango Fork', 'Kango'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة صغيرة 15 مقعدًا',
      departurePoint: 'محطة حافلات PK8 (ليبرفيل)',
      destination: 'وسط كانغو / جسر نهر كومو',
      departureHub: 'ليبرفيل · PK8',
      destinationHub: 'كانغو',
      pickupStops: ['محطة PK8', 'PK12', 'نتوم', 'مفرق كانغو', 'كانغو'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-9': {
    en: {
      type: '4x4 Off-Road',
      departurePoint: 'Kango (Komo Pier & Market Square)',
      destination: 'Kinguélé Falls / Monts de Cristal',
      departureHub: 'Kango · Center',
      destinationHub: 'Monts de Cristal / Kinguélé',
      pickupStops: ['Kango Market', 'Andock Foula', 'Kinguélé'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'دفع رباعي 4x4',
      departurePoint: 'كانغو (الرصيف وساحة السوق)',
      destination: 'شلالات كينغويلي / جبال الكريستال',
      departureHub: 'كانغو · المركز',
      destinationHub: 'جبال الكريستال / كينغويلي',
      pickupStops: ['سوق كانغو', 'أندوك فولا', 'كينغويلي'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-10': {
    en: {
      type: 'Fast Certified Pirogue',
      departurePoint: 'Owendo Port (Michel Marine Pier)',
      destination: 'Nyonié / Wonga-Wongué Coastal Reserve',
      departureHub: 'Owendo · Port',
      destinationHub: 'Nyonié',
      pickupStops: ['Owendo Port', 'South Pointe-Denis', 'Nyonié'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'قارب سريع معتمد',
      departurePoint: 'ميناء أويندو (رصيف ميشيل مارين)',
      destination: 'نيونييه / محمية وونغا وونغي الساحلية',
      departureHub: 'أويندو · الميناء',
      destinationHub: 'نيونييه',
      pickupStops: ['ميناء أويندو', 'جنوب بوانت دينيس', 'نيونييه'],
      vehicleStatus: 'مؤكد',
    },
  },
  'shut-11': {
    en: {
      type: '4x4 Off-Road',
      departurePoint: 'Owendo Railway Station (North Lot)',
      destination: 'Lopé National Park (Mikongo Gate)',
      departureHub: 'Owendo · Station',
      destinationHub: 'Lopé',
      pickupStops: ['Owendo Station', 'Ntoum', 'Kango', 'Ndjolé', 'Lopé'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'دفع رباعي 4x4',
      departurePoint: 'محطة قطار أويندو (الموقف الشمالي)',
      destination: 'محمية لوبي الوطنية (مدخل ميكونغو)',
      departureHub: 'أويندو · المحطة',
      destinationHub: 'لوبي',
      pickupStops: ['محطة أويندو', 'نتوم', 'كانغو', 'ندجولي', 'لوبي'],
      vehicleStatus: 'مؤكد',
    },
  },
  'gabtour-lbv-cocobeach': {
    en: {
      type: 'Marcopolo Coach Shuttle',
      departurePoint: 'Libreville · GABTOUR Departure Point (Ntoum Axis)',
      destination: 'Cocobeach · Seafront & I ♥ COCOBEACH',
      departureHub: 'Libreville · Coach Station',
      destinationHub: 'Cocobeach',
      pickupStops: ['Libreville (GABTOUR)', 'Ntoum (Junction)', 'Cocobeach (Seafront)'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة ماركوبولو',
      departurePoint: 'ليبرفيل · نقطة انطلاق غابتور (محور نتوم)',
      destination: 'كوكوبيتش · الواجهة البحرية ومعلم كوكوبيتش',
      departureHub: 'ليبرفيل · المحطة',
      destinationHub: 'كوكوبيتش',
      pickupStops: ['ليبرفيل (غابتور)', 'نتوم (التقاطع)', 'كوكوبيتش (الواجهة البحرية)'],
      vehicleStatus: 'مؤكد',
    },
  },
  'gabtour-lbv-ntoum': {
    en: {
      type: 'Marcopolo Coach Shuttle',
      departurePoint: 'Libreville · GABTOUR Departure Point',
      destination: 'Ntoum · Central Junction',
      departureHub: 'Libreville · Coach Station',
      destinationHub: 'Ntoum',
      pickupStops: ['Libreville (GABTOUR)', 'PK12', 'Ntoum (Junction)'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة ماركوبولو',
      departurePoint: 'ليبرفيل · نقطة انطلاق غابتور',
      destination: 'نتوم · التقاطع المركزي',
      departureHub: 'ليبرفيل · المحطة',
      destinationHub: 'نتوم',
      pickupStops: ['ليبرفيل (غابتور)', 'PK12', 'نتوم (التقاطع)'],
      vehicleStatus: 'مؤكد',
    },
  },
  'gabtour-ntoum-cocobeach': {
    en: {
      type: 'Marcopolo Coach Shuttle',
      departurePoint: 'Ntoum · Junction (GABTOUR Stop)',
      destination: 'Cocobeach · Seafront & I ♥ COCOBEACH',
      departureHub: 'Ntoum · Junction',
      destinationHub: 'Cocobeach',
      pickupStops: ['Ntoum (Junction)', 'Kouamé', 'Cocobeach (Seafront)'],
      vehicleStatus: 'Confirmed',
    },
    ar: {
      type: 'حافلة ماركوبولو',
      departurePoint: 'نتوم · التقاطع (محطة غابتور)',
      destination: 'كوكوبيتش · الواجهة البحرية ومعلم كوكوبيتش',
      departureHub: 'نتوم · التقاطع',
      destinationHub: 'كوكوبيتش',
      pickupStops: ['نتوم (التقاطع)', 'كوامي', 'كوكوبيتش (الواجهة البحرية)'],
      vehicleStatus: 'مؤكد',
    },
  },
};

export function localizeShuttle(shuttle: ShuttleService, lang: AppLanguage): ShuttleService {
  if (lang === 'fr') return shuttle;
  const entry = SHUTTLE_TRANSLATIONS[shuttle.id]?.[lang];
  if (!entry) return shuttle;
  const localizedDetail = shuttle.pickupStopsDetail?.map((stop, idx) => ({
    ...stop,
    name: entry.pickupStops?.[idx] || stop.name,
  }));
  return {
    ...shuttle,
    ...entry,
    ...(localizedDetail ? { pickupStopsDetail: localizedDetail } : {}),
    vehicleStatus: entry.vehicleStatus as ShuttleService['vehicleStatus'],
  };
}

const INCIDENT_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ title: string; description: string; reportedAt: string }>
> = {
  'inc-1': {
    en: {
      title: 'Freshwater River Swell (Mondah)',
      description:
        'High water level following heavy thunderstorms in Cap Estérias. Slippery ford crossing at km 4.2.',
      reportedAt: 'Today at 08:20',
    },
    ar: {
      title: 'ارتفاع منسوب النهر العذب (موندا)',
      description:
        'منسوب مياه مرتفع بعد العواصف الرعدية في كاب إستيرياس. معبر زلق عند الكيلومتر 4.2.',
      reportedAt: 'اليوم الساعة 08:20',
    },
  },
  'inc-2': {
    en: {
      title: 'Forest Elephant Herd Reported',
      description:
        'Herd of 4 elephants foraging between markers 12 and 14 on the botanical trail. Keep at least 80m distance.',
      reportedAt: 'Yesterday at 17:45',
    },
    ar: {
      title: 'رصد عبور أفيال الغابة',
      description:
        'قطيع من 4 أفيال يتغذى بين العلامتين 12 و14 على المسار النباتي. حافظ على مسافة 80م على الأقل.',
      reportedAt: 'أمس الساعة 17:45',
    },
  },
  'inc-3': {
    en: {
      title: 'Fixed ANPN Ranger Post',
      description:
        'Checkpoint with emergency VHF radio, first-aid kit, and mandatory hiker check-in desk.',
      reportedAt: '24/7 Duty',
    },
    ar: {
      title: 'مركز حراس ANPN الثابت',
      description:
        'نقطة مراقبة مزودة براديو طوارئ VHF وحقيبة إسعافات أولية وتسجيل إلزامي للمتنزهين.',
      reportedAt: 'مناوبة 24/7',
    },
  },
  'inc-4': {
    en: {
      title: 'Fallen Giant Ozigo Tree Across Trail',
      description:
        'Large tree trunk blocking the Kinguélé ridge trail. Detour marked by local guides.',
      reportedAt: '2 days ago',
    },
    ar: {
      title: 'سقوط شجرة عملاقة عبر المسار',
      description:
        'جذع شجرة يغلق مسار قمم كينغويلي. تم تحديد مسار بديل من قبل المرشدين المحليين.',
      reportedAt: 'منذ يومين',
    },
  },
};

export function localizeIncident(inc: SafetyIncident, lang: AppLanguage): SafetyIncident {
  if (lang === 'fr') return inc;
  const entry = INCIDENT_TRANSLATIONS[inc.id]?.[lang];
  return entry ? { ...inc, ...entry } : inc;
}

const GUIDE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    title: string;
    languages: string[];
    expertiseTags: string[];
    parks: string[];
    availabilityNote: string;
    bio: string;
  }>
> = {
  'exp-1': {
    en: {
      title: 'Master Botanist & Canopy Guide',
      languages: ['French', 'Fang', 'English'],
      expertiseTags: ['Botany & Sacred Trees', 'Medicinal Plants', 'Night Spotting', 'Bivouac Survival'],
      parks: ['Mondah National Park', 'Cap Estérias', 'Crystal Mountains'],
      availabilityNote: 'Available this weekend for Mondah & Cap Estérias treks',
      bio: 'Over 22 years exploring Mondah Forest. Trainer for ANPN rangers on century-old okoume trees, water lianas, and sacred flora.',
    },
    ar: {
      title: 'كبير المرشدين النباتيين وظلة الغابة',
      languages: ['الفرنسية', 'الفانغ', 'الإنجليزية'],
      expertiseTags: ['علم النبات والأشجار المقدسة', 'النباتات الطبية', 'الرصد الليلي', 'البقاء في التخييم'],
      parks: ['محمية موندا', 'كاب إستيرياس', 'جبال الكريستال'],
      availabilityNote: 'متاح نهاية الأسبوع لرحلات موندا وكاب إستيرياس',
      bio: 'أكثر من 22 عامًا من الخبرة في غابة موندا ومدرب لحراس ANPN على التعرف على الأشجار المعمرة والنباتات.',
    },
  },
  'exp-2': {
    en: {
      title: 'Master Elephant & Big Game Tracker',
      languages: ['French', 'Punu', 'Kota', 'English'],
      expertiseTags: ['Forest Elephant Tracking', 'Track Reading', 'River Crossings', 'Baï Immersion'],
      parks: ['Ivindo National Park', 'Langoué Baï', 'La Lopé'],
      availabilityNote: 'Open slots for Makokou & Djidji expeditions',
      bio: 'Native of Makokou, elite WCS & ANPN certified tracker. Specialist in silent approaches to forest elephants and lowland gorillas.',
    },
    ar: {
      title: 'متتبع خبير للأفيال والحياة البرية الكبرى',
      languages: ['الفرنسية', 'البونو', 'الكوتا', 'الإنجليزية'],
      expertiseTags: ['تتبع أفيال الغابة', 'قراءة الآثار', 'عبور الأنهار', 'استكشاف الباي'],
      parks: ['محمية إيفيندو', 'باي لانغوي', 'لا لوبي'],
      availabilityNote: 'مواعيد متاحة لرحلات ماكوكو ودجيدجي',
      bio: 'من أبناء ماكوكو ومتتبع معتمد من WCS وANPN، متخصص في الاقتراب الهادئ من الأفيال والغوريلا.',
    },
  },
  'exp-3': {
    en: {
      title: 'Ornithologist & Leatherback Turtle Specialist',
      languages: ['French', 'Myènè', 'English', 'Spanish'],
      expertiseTags: ['Equatorial Ornithology', 'Leatherback Nesting', 'Mangrove Kayaking', 'Coastal Ecology'],
      parks: ['Pongara National Park', 'Pointe Denis', 'Nyonié'],
      availabilityNote: 'Night turtle-nesting watch scheduled',
      bio: 'Field biologist from UOB Libreville. Co-founder of citizen monitoring for marine leatherback turtles and silent mangrove paddles.',
    },
    ar: {
      title: 'عالمة طيور ومختصة بالسلاحف الجلدية',
      languages: ['الفرنسية', 'المييني', 'الإنجليزية', 'الإسبانية'],
      expertiseTags: ['طيور خط الاستواء', 'تعشيش السلاحف', 'التجديف في المانغروف', 'البيئة الساحلية'],
      parks: ['محمية بونغارا', 'بوانت دينيس', 'نيونيي'],
      availabilityNote: 'جولات ليلية لمراقبة تعشيش السلاحف',
      bio: 'باحثة بيولوجية ميدانية ومؤسسة مشاركة لمتابعة السلاحف البحرية والتجديف الهادئ في المانغروف.',
    },
  },
  'exp-4': {
    en: {
      title: 'Wildlife Photographer & Video Expedition Guide',
      languages: ['French', 'Fang', 'English'],
      expertiseTags: ['Forest Photo Safari', 'Canopy Hide', 'Orchid & Insect Macro', 'Night Lighting'],
      parks: ['Crystal Mountains', 'Mondah', 'Ivindo'],
      availabilityNote: '48h advance booking required (hide setup)',
      bio: 'Nature photographer published in National Geographic Africa. Technical guide for low-light rainforest settings and canopy hides.',
    },
    ar: {
      title: 'مصور حياة برية ومرشد رحلات تصوير',
      languages: ['الفرنسية', 'الفانغ', 'الإنجليزية'],
      expertiseTags: ['سفاري التصوير', 'مخابئ الظلة', 'تصوير الماكرو والأوركيد', 'الإضاءة الليلية'],
      parks: ['جبال الكريستال', 'موندا', 'إيفيندو'],
      availabilityNote: 'يتطلب الحجز قبل 48 ساعة لتجهيز المخفي',
      bio: 'مصور طبيعة منشور دوليًا ومرشد تقني لضبط التصوير في الإضاءة الخافتة داخل الغابات الكثيفة.',
    },
  },
  'exp-5': {
    en: {
      title: 'Independent Botanist · Flora & Pharmacopoeia',
      languages: ['French', 'Punu', 'English'],
      expertiseTags: ['Equatorial Flora', 'Wild Orchids', 'Forest Pharmacopoeia', 'Periurban Trails'],
      parks: ['Raponda Walker Arboretum', 'Cap Estérias', 'Wongha-Wongué Reserve'],
      availabilityNote: 'Available weekdays & weekends for accessible botanical walks',
      bio: 'Independent researcher in Gabonese ethnobotany. Leads educational walks outside ANPN-regulated core zones on medicinal flora and orchids.',
    },
    ar: {
      title: 'باحثة نباتية مستقلة · النباتات والطب التقليدي',
      languages: ['الفرنسية', 'البونو', 'الإنجليزية'],
      expertiseTags: ['النباتات الاستوائية', 'الأوركيد البري', 'النباتات الطبية', 'مسارات قريبة'],
      parks: ['مشجر رابوندا ووكر', 'كاب إستيرياس', 'محمية وونغا وونغي'],
      availabilityNote: 'متاحة طوال الأسبوع لجولات نباتية تعليمية',
      bio: 'باحثة مستقلة في علم النبات الغابوني تقدم جولات تعليمية حول النباتات الطبية والأوركيد خارج المناطق الخاضعة لتراخيص ANPN.',
    },
  },
  'exp-6': {
    en: {
      title: 'Community Trekking Guide & Mangrove Wildlife',
      languages: ['French', 'Myènè', 'Fang'],
      expertiseTags: ['Coastal Hiking', 'Mangrove Wildlife', 'Traditional Pirogue', 'Coastal Bivouac'],
      parks: ['Akanda National Park', 'Cap Santa Clara', 'Coniquet Island'],
      availabilityNote: 'Fully booked until Dec 24 · Next slot opens Dec 26',
      bio: 'Community eco-guide from Akanda. Specialist in traditional pirogue coastal circuits and mangrove wildlife awareness.',
    },
    ar: {
      title: 'مرشد مشي مجتمعي وحياة المانغروف البرية',
      languages: ['الفرنسية', 'المييني', 'الفانغ'],
      expertiseTags: ['المشي الساحلي', 'حيوانات المانغروف', 'الزورق التقليدي', 'تخييم ساحلي'],
      parks: ['محمية أكاندا', 'كاب سانتا كلارا', 'جزيرة كونيكيه'],
      availabilityNote: 'مكتمل حتى 24 ديسمبر · الموعد التالي 26 ديسمبر',
      bio: 'مرشد بيئي مجتمعي من أكاندا متخصص في الجولات البحرية التقليدية وحماية حيوانات المانغروف.',
    },
  },
};

export function localizeGuide(guide: ExpertGuide, lang: AppLanguage): ExpertGuide {
  if (lang === 'fr') return guide;
  const entry = GUIDE_TRANSLATIONS[guide.id]?.[lang];
  return entry ? { ...guide, ...entry } : guide;
}

const PHOTO_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ title: string; expeditionName: string; parkName: string; date: string; caption: string }>
> = {
  'photo-1': {
    en: {
      title: 'Misty Canopy at Daybreak',
      expeditionName: 'Mondah Bivouac & Canopy',
      parkName: 'Mondah National Park',
      date: 'Oct 14, 2026',
      caption: 'First sunbeams filtering through coastal rainforest after a night under tent in Mondah.',
    },
    ar: {
      title: 'ظلة ضبابية عند الفجر',
      expeditionName: 'تخييم وظلة غابة موندا',
      parkName: 'محمية موندا الوطنية',
      date: '14 أكتوبر 2026',
      caption: 'أولى أشعة الشمس تتسلل عبر الغابة الساحلية بعد ليلة تخييم هادئة.',
    },
  },
  'photo-2': {
    en: {
      title: 'Great Djidji Falls in Flood',
      expeditionName: 'Djidji Waterfalls Expedition',
      parkName: 'Ivindo National Park',
      date: 'Sep 02, 2026',
      caption: 'Raw power of the Ogooué-Ivindo deep inside UNESCO-listed primary rainforest.',
    },
    ar: {
      title: 'شلالات دجيدجي الكبرى في ذروة التدفق',
      expeditionName: 'رحلة استكشافية إلى شلالات دجيدجي',
      parkName: 'محمية إيفيندو الوطنية',
      date: '02 سبتمبر 2026',
      caption: 'القوة المهيبة لنهر أوغوي-إيفيندو في قلب الغابة البكر المصنفة باليونسكو.',
    },
  },
  'photo-3': {
    en: {
      title: 'Wild Bivouac & Atlantic Ocean',
      expeditionName: 'Nyonié Coastal Safari & Bivouac',
      parkName: 'Pongara National Park (Nyonié)',
      date: 'Aug 18, 2026',
      caption: 'Camp pitched facing Atlantic waves where forest elephants stroll down at dusk.',
    },
    ar: {
      title: 'تخييم بري على المحيط الأطلسي',
      expeditionName: 'سفاري ساحلي وتخييم نيونيي',
      parkName: 'محمية بونغارا الوطنية (نيونيي)',
      date: '18 أغسطس 2026',
      caption: 'مخيم مقابل أمواج الأطلسي حيث تقترب أفيال الغابة عند الغسق.',
    },
  },
  'photo-4': {
    en: {
      title: 'Mangrove Labyrinth by Pirogue',
      expeditionName: 'Wonga Mangrove Restoration',
      parkName: 'Wonga-Wongué Reserve',
      date: 'Jul 29, 2026',
      caption: 'Silent glide through mangrove channels with rangers during our replanting mission.',
    },
    ar: {
      title: 'متاهة المانغروف بالقارب',
      expeditionName: 'إعادة تأهيل المانغروف وونغا',
      parkName: 'محمية وونغا-وونغي',
      date: '29 يوليو 2026',
      caption: 'إبحار هادئ عبر قنوات المانغروف مع حراس المحمية لإعادة التشجير.',
    },
  },
  'photo-5': {
    en: {
      title: 'Misty Ridges & Kinguélé Cascades',
      expeditionName: 'Kinguélé & Crystal Ridges Trek',
      parkName: 'Crystal Mountains',
      date: 'Jun 12, 2026',
      caption: 'Highland trail surrounded by Central Africa’s richest variety of wild orchids.',
    },
    ar: {
      title: 'القمم الضبابية وشلالات كينغويلي',
      expeditionName: 'مسير قمم كينغويلي وجبال الكريستال',
      parkName: 'جبال الكريستال',
      date: '12 يونيو 2026',
      caption: 'مسار مرتفع وسط أغنى تنوع لأزهار الأوركيد البرية في وسط أفريقيا.',
    },
  },
  'photo-6': {
    en: {
      title: 'Forest Elephant Family at the Baï',
      expeditionName: 'Langoué Baï Expedition',
      parkName: 'Ivindo National Park',
      date: 'May 20, 2026',
      caption: 'Natural mineral clearing where forest elephants gather for essential salts.',
    },
    ar: {
      title: 'عائلة أفيال الغابة في الفسحة المعدنية',
      expeditionName: 'رحلة باي لانغوي',
      parkName: 'محمية إيفيندو الوطنية',
      date: '20 مايو 2026',
      caption: 'فسحة طبيعية غنية بالمعادن تتجمع فيها أفيال الغابة.',
    },
  },
  'photo-7': {
    en: {
      title: 'Lantern Camp Under the Canopy',
      expeditionName: 'Cap Estérias Night Bivouac',
      parkName: 'Cap Estérias',
      date: 'May 05, 2026',
      caption: 'Forest stories shared around camp lanterns with elders and local guides.',
    },
    ar: {
      title: 'مخيم الفوانيس تحت ظلة الغابة',
      expeditionName: 'تخييم ليلي كاب إستيرياس',
      parkName: 'كاب إستيرياس',
      date: '05 مايو 2026',
      caption: 'قصص الغابة المتبادلة حول المخيم برفقة المرشدين المحليين.',
    },
  },
  'photo-8': {
    en: {
      title: 'Sunset Over Komo Estuary',
      expeditionName: 'Port-Môle Estuary Crossing',
      parkName: 'Loango National Park',
      date: 'Apr 15, 2026',
      caption: 'Fast pirogue return across the lagoon after a weekend of wildlife exploration.',
    },
    ar: {
      title: 'غروب الشمس فوق مصب كومو',
      expeditionName: 'عبور مصب Port-Môle',
      parkName: 'محمية لوانغو الوطنية',
      date: '15 أبريل 2026',
      caption: 'عودة سريعة بالقارب عبر البحيرة بعد عطلة نهاية أسبوع استكشافية.',
    },
  },
};

export function localizePhoto(photo: ExpeditionPhoto, lang: AppLanguage): ExpeditionPhoto {
  if (lang === 'fr') return photo;
  const entry = PHOTO_TRANSLATIONS[photo.id]?.[lang];
  return entry ? { ...photo, ...entry } : photo;
}

const REVIEW_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ comment: string; createdAtLabel: string }>
> = {
  'rev-seed-1': {
    en: {
      comment: 'Very well-marked trail in Mondah; the giant okoumes and night bivouac were unforgettable.',
      createdAtLabel: 'Nov 10, 2026',
    },
    ar: {
      comment: 'مسار محدد بوضوح في موندا، أشجار الأوكومي العملاقة وسهرة التخييم كانت لا تُنسى.',
      createdAtLabel: '10 نوفمبر 2026',
    },
  },
  'rev-seed-2': {
    en: {
      comment: 'Djidji Falls are breathtaking! Bring sturdy trekking boots for river crossings.',
      createdAtLabel: 'Nov 04, 2026',
    },
    ar: {
      comment: 'شلالات دجيدجي مذهلة! أنصح بأحذية مشي متينة لعبور الأنهار.',
      createdAtLabel: '04 نوفمبر 2026',
    },
  },
  'rev-seed-3': {
    en: {
      comment: 'Smooth crossing from Port-Môle and elephants spotted right on the beach at sunset.',
      createdAtLabel: 'Oct 29, 2026',
    },
    ar: {
      comment: 'عبور سلس من ميناء Port-Môle ومشاهدة الأفيال على الشاطئ عند غروب الشمس.',
      createdAtLabel: '29 أكتوبر 2026',
    },
  },
  'rev-seed-4': {
    en: {
      comment: 'Awesome citizen initiative with ANPN rangers replanting mangroves in Wonga-Wongué.',
      createdAtLabel: 'Oct 21, 2026',
    },
    ar: {
      comment: 'مبادرة بيئية رائعة مع حراس ANPN لإعادة غرس المانغروف في وونغا-وونغي.',
      createdAtLabel: '21 أكتوبر 2026',
    },
  },
  'rev-seed-5': {
    en: {
      comment: 'Challenging climb but incredible views over misty Crystal Mountains and wild orchids.',
      createdAtLabel: 'Oct 12, 2026',
    },
    ar: {
      comment: 'صعود يتطلب مجهودًا لكن الإطلالات على جبال الكريستال والأوركيد البرية مدهشة.',
      createdAtLabel: '12 أكتوبر 2026',
    },
  },
};

export function localizeReview(review: ExpeditionReview, lang: AppLanguage): ExpeditionReview {
  if (lang === 'fr') return review;
  const entry = REVIEW_TRANSLATIONS[review.id]?.[lang];
  return entry ? { ...review, ...entry } : review;
}

const CHECKLIST_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ title: string; category: string }>
> = {
  c1: {
    en: { title: 'Waterproof double-wall bivouac tent (>3000mm)', category: 'Camp' },
    ar: { title: 'خيمة تخييم مزدوجة مقاومة للماء (>3000 مم)', category: 'المخيم' },
  },
  c2: {
    en: { title: 'Insulated sleeping pad & cotton/silk liner', category: 'Camp' },
    ar: { title: 'بساط نوم عازل وملاءة قطن أو حرير', category: 'المخيم' },
  },
  c3: {
    en: { title: 'Filter water bottle or Micropur tablets', category: 'Hydration' },
    ar: { title: 'زمزمية ترشيح أو أقراص تنقية المياه', category: 'المياه' },
  },
  c4: {
    en: { title: 'Mosquito & sandfly repellent (DEET 50%)', category: 'Health' },
    ar: { title: 'طارد البعوض وذباب الرمل', category: 'الصحة' },
  },
  c5: {
    en: { title: 'Waterproof headlamp + spare batteries', category: 'Lighting' },
    ar: { title: 'مصباح رأس مقاوم للماء + بطاريات احتياطية', category: 'الإضاءة' },
  },
  c6: {
    en: { title: 'High-ankle trekking boots with deep lugs', category: 'Apparel' },
    ar: { title: 'أحذية مشي عالية الكاحل بنعل عميق', category: 'الملابس' },
  },
  c7: {
    en: { title: 'Emergency whistle & survival blanket', category: 'Safety' },
    ar: { title: 'صافرة طوارئ وبطانية نجاة', category: 'السلامة' },
  },
  c8: {
    en: { title: 'Waterproof lighter or storm firestarter', category: 'Camp' },
    ar: { title: 'ولاعة مقاومة للماء أو مشعل عواصف', category: 'المخيم' },
  },
  c9: {
    en: { title: 'Solar Powerbank (20,000 mAh)', category: 'Tech' },
    ar: { title: 'بنك طاقة شمسي (20,000 مللي أمبير)', category: 'التقنية' },
  },
  c10: {
    en: { title: 'Waterproof zip dry-bags for ID & phone', category: 'Protection' },
    ar: { title: 'أكياس محكمة ضد الماء للهاتف والوثائق', category: 'الحماية' },
  },
  c11: {
    en: { title: 'First-aid kit (gauze, antiseptic, bandage)', category: 'Health' },
    ar: { title: 'حقيبة إسعافات أولية (شاش، مطهر، ضمادات)', category: 'الصحة' },
  },
  c12: {
    en: { title: 'ANPN permit or downloaded MANGOREMA pass', category: 'Documents' },
    ar: { title: 'تصريح ANPN أو تذكرة MANGOREMA المحفوظة', category: 'الوثائق' },
  },
};

export function localizeChecklistItem<T extends { id: string; title: string; category: string; essential: boolean }>(
  item: T,
  lang: AppLanguage
): T {
  if (lang === 'fr') return item;
  const entry = CHECKLIST_TRANSLATIONS[item.id]?.[lang];
  return entry ? { ...item, ...entry } : item;
}

const BADGE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ name: string; desc: string; requirementText?: string }>
> = {
  b1: {
    en: { name: 'Mondah Pioneer', desc: 'Completed all 4 coastal forest trails in Mondah' },
    ar: { name: 'رائد موندا', desc: 'أكمل المسارات الأربعة في غابة موندا الساحلية' },
  },
  b2: {
    en: { name: 'Ivindo Guardian', desc: 'Validated bivouac at Djidji Waterfalls' },
    ar: { name: 'حارس إيفيندو', desc: 'تخييم موثق عند شلالات دجيدجي' },
  },
  b3: {
    en: { name: 'ANPN Eco-Steward', desc: 'Volunteered in a mangrove cleanup mission' },
    ar: { name: 'راعي بيئي ANPN', desc: 'مشاركة تطوعية في تنظيف المانغروف' },
  },
  b4: {
    en: { name: 'Bivouac Master', desc: 'Over 5 nights under tent in Gabonese forests' },
    ar: { name: 'خبير التخييم', desc: 'أكثر من 5 ليالٍ في المخيمات الغابونية' },
  },
  'badge-zero-mondah': {
    en: { name: 'Mondah Guardian', desc: 'Mondah expedition completed with zero waste left behind', requirementText: 'Complete Mondah Bivouac waste-free' },
    ar: { name: 'حامي موندا', desc: 'رحلة موندا منجزة دون ترك أي نفايات', requirementText: 'إنجاز رحلة موندا بلا نفايات' },
  },
  'badge-zero-ivindo': {
    en: { name: 'Ivindo Sentinel', desc: 'Djidji Waterfalls trek completed zero-waste', requirementText: 'Complete Djidji Falls Expedition waste-free' },
    ar: { name: 'حارس إيفيندو البيئي', desc: 'مسير شلالات دجيدجي منجز بلا أي مخلفات', requirementText: 'إنجاز رحلة شلالات دجيدجي بلا نفايات' },
  },
  'badge-zero-pongara': {
    en: { name: 'Leatherback Protector', desc: 'Nyonié coastal camp certified zero marine plastic', requirementText: 'Complete Nyonié Coastal Safari waste-free' },
    ar: { name: 'حامي السلاحف الجلدية', desc: 'مخيم نيونيي الساحلي معتمد بلا بلاستيك بحري', requirementText: 'إنجاز سفاري نيونيي بلا نفايات' },
  },
  'badge-zero-wonga': {
    en: { name: 'Mangrove Ally', desc: 'Wonga-Wongué mangrove mission completed leave-no-trace', requirementText: 'Complete Wonga Mangrove Restoration waste-free' },
    ar: { name: 'حليف المانغروف', desc: 'مهمة المانغروف في وونغا-وونغي بلا أثر سلبي', requirementText: 'إنجاز تشجير وونغا بلا نفايات' },
  },
  'badge-zero-cristal': {
    en: { name: 'Crystal Mountains Watcher', desc: 'Kinguélé ascent validated zero-waste at altitude', requirementText: 'Complete Kinguélé Trek waste-free' },
    ar: { name: 'مراقب جبال الكريستال', desc: 'صعود كينغويلي معتمد بلا نفايات', requirementText: 'إنجاز مسير كينغويلي بلا نفايات' },
  },
  'badge-eco-pioneer': {
    en: { name: 'Zero-Waste Starter', desc: 'First certified zero-waste forest expedition', requirementText: '1 zero-waste expedition' },
    ar: { name: 'مبتدئ بلا نفايات', desc: 'أول رحلة غابية معتمدة دون نفايات', requirementText: 'رحلة واحدة بلا نفايات' },
  },
  'badge-eco-ambassador': {
    en: { name: 'Clean Forest Ambassador', desc: 'Consistent commitment across at least 3 Gabon expeditions', requirementText: '3 zero-waste expeditions' },
    ar: { name: 'سفير الغابة النظيفة', desc: 'التزام مستمر في 3 رحلات على الأقل في الغابون', requirementText: '3 رحلات بلا نفايات' },
  },
  'badge-eco-master': {
    en: { name: 'ANPN Leave-No-Trace Master', desc: 'All 5 park eco-challenges validated leave-no-trace', requirementText: '5 zero-waste expeditions' },
    ar: { name: 'خبير ANPN بلا أثر', desc: 'توثيق جميع التحديات الخمسة دون ترك أي نفايات', requirementText: '5 رحلات بلا نفايات' },
  },
  'badge-hebdo-mondah-plastique': {
    en: { name: 'Mondah Weekly Watch', desc: 'Weekly zero-plastic challenge completed in Mondah Forest', requirementText: 'Weekly Mondah challenge' },
    ar: { name: 'مراقب موندا الأسبوعي', desc: 'إنجاز التحدي الأسبوعي بلا بلاستيك في موندا', requirementText: 'تحدي موندا الأسبوعي' },
  },
  'badge-hebdo-pongara-littoral': {
    en: { name: 'Shoreline Sentinel', desc: 'Weekly coastal cleanup challenge completed at Pongara', requirementText: 'Weekly Pongara challenge' },
    ar: { name: 'حارس الساحل', desc: 'إنجاز تحدي تنظيف الشواطئ الأسبوعي في بونغارا', requirementText: 'تحدي بونغارا الأسبوعي' },
  },
  'badge-hebdo-cristal-eau': {
    en: { name: 'Springs Guardian', desc: 'Weekly waterfall protection challenge in Crystal Mountains', requirementText: 'Weekly Kinguélé challenge' },
    ar: { name: 'حامي الينابيع', desc: 'إنجاز تحدي حماية الشلالات في جبال الكريستال', requirementText: 'تحدي كينغويلي الأسبوعي' },
  },
  'badge-hebdo-akanda-mangrove': {
    en: { name: 'Akanda Pathfinder', desc: 'Weekly zero-waste challenge completed in Akanda mangroves', requirementText: 'Weekly Akanda challenge' },
    ar: { name: 'كشاف أكاندا', desc: 'إنجاز التحدي الأسبوعي بلا نفايات في مانغروف أكاندا', requirementText: 'تحدي أكاندا الأسبوعي' },
  },
  'badge-hebdo-cap-bivouac': {
    en: { name: 'Model Camper', desc: 'Weekly clean campsite challenge validated at Cap Estérias', requirementText: 'Weekly Cap Estérias challenge' },
    ar: { name: 'مخيم مثالي', desc: 'إنجاز تحدي نظافة المخيم الأسبوعي في كاب إستيرياس', requirementText: 'تحدي كاب إستيرياس الأسبوعي' },
  },
  'badge-hebdo-ivindo-autonomie': {
    en: { name: 'UNESCO Clean Tracker', desc: 'Weekly self-sufficient leave-no-trace challenge in Ivindo', requirementText: 'Weekly Ivindo challenge' },
    ar: { name: 'متتبع اليونسكو النظيف', desc: 'إنجاز التحدي الأسبوعي للاكتفاء النظيف في إيفيندو', requirementText: 'تحدي إيفيندو الأسبوعي' },
  },
  'badge-hebdo-wonga-savane': {
    en: { name: 'Savanna Watcher', desc: 'Weekly clean savanna challenge completed at Wonga-Wongué', requirementText: 'Weekly Wonga challenge' },
    ar: { name: 'مراقب السافانا', desc: 'إنجاز تحدي السافانا النظيفة في وونغا-وونغي', requirementText: 'تحدي وونغا الأسبوعي' },
  },
  'badge-hebdo-loango-lagune': {
    en: { name: 'Loango Protector', desc: 'Weekly zero-discharge challenge completed in Loango Lagoon', requirementText: 'Weekly Loango challenge' },
    ar: { name: 'حامي لوانغو', desc: 'إنجاز التحدي الأسبوعي بلا مخلفات في بحيرة لوانغو', requirementText: 'تحدي لوانغو الأسبوعي' },
  },
  'badge-hebdo-lope-mont': {
    en: { name: 'Leave-No-Trace Climber', desc: 'Weekly clean summit challenge completed at La Lopé', requirementText: 'Weekly Lopé challenge' },
    ar: { name: 'متسلق بلا أثر', desc: 'إنجاز تحدي الصعود النظيف في محمية لا لوبي', requirementText: 'تحدي لا لوبي الأسبوعي' },
  },
};

export function localizeUserBadge(badge: UserBadge, lang: AppLanguage): UserBadge {
  if (lang === 'fr') return badge;
  const entry = BADGE_TRANSLATIONS[badge.id]?.[lang];
  return entry ? { ...badge, name: entry.name, desc: entry.desc } : badge;
}

export function localizeVirtualBadge(badge: VirtualEcoBadge, lang: AppLanguage): VirtualEcoBadge {
  if (lang === 'fr') return badge;
  const entry = BADGE_TRANSLATIONS[badge.id]?.[lang];
  return entry
    ? {
        ...badge,
        name: entry.name,
        desc: entry.desc,
        requirementText: entry.requirementText ?? badge.requirementText,
      }
    : badge;
}

const ECO_CHALLENGE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    eventTitle: string;
    parkName: string;
    challengeTitle: string;
    challengeRules: string;
  }>
> = {
  'eco-evt-1': {
    en: {
      eventTitle: 'Mondah Bivouac & Canopy',
      parkName: 'Mondah National Park',
      challengeTitle: 'Leave-No-Trace Bivouac — Mondah',
      challengeRules: 'Bring back 100% of wrappers, wipes, batteries, and butts to the Cap Estérias sorting hub.',
    },
    ar: {
      eventTitle: 'تخييم وظلة غابة موندا',
      parkName: 'محمية موندا الوطنية',
      challengeTitle: 'تخييم بلا أثر — موندا',
      challengeRules: 'أعد 100% من الأغلفة والمناديل والبطاريات إلى نقطة الفرز في كاب إستيرياس.',
    },
  },
  'eco-evt-2': {
    en: {
      eventTitle: 'Djidji Waterfalls Expedition',
      parkName: 'Ivindo National Park (UNESCO)',
      challengeTitle: 'Pristine River & Jungle — Ivindo',
      challengeRules: 'Zero chemical soap in tributaries and zero food scraps near Djidji Waterfalls.',
    },
    ar: {
      eventTitle: 'رحلة شلالات دجيدجي',
      parkName: 'محمية إيفيندو الوطنية (اليونسكو)',
      challengeTitle: 'نهر وغابة نقية — إيفيندو',
      challengeRules: 'يُمنع استخدام الصابون الكيميائي في الروافد أو ترك بقايا الطعام قرب الشلالات.',
    },
  },
  'eco-evt-3': {
    en: {
      eventTitle: 'Nyonié Coastal Safari & Bivouac',
      parkName: 'Pongara National Park',
      challengeTitle: 'Clean Shore & Leatherback Turtles',
      challengeRules: 'Zero plastic left along the Nyonié shoreline to protect turtle nesting grounds.',
    },
    ar: {
      eventTitle: 'سفاري ساحلي وتخييم نيونيي',
      parkName: 'محمية بونغارا الوطنية',
      challengeTitle: 'شاطئ نظيف وسلاحف بحرية',
      challengeRules: 'صفر بلاستيك على ساحل نيونيي لحماية مواقع تعشيش السلاحف الجلدية.',
    },
  },
  'eco-evt-4': {
    en: {
      eventTitle: 'Wonga Mangrove & Lagoon Restoration',
      parkName: 'Wonga-Wongué Reserve',
      challengeTitle: 'Zero-Plastic Mangrove',
      challengeRules: 'Replant mangrove seedlings and bring back all marine debris collected across the lagoon.',
    },
    ar: {
      eventTitle: 'إعادة تأهيل المانغروف وبحيرة وونغا',
      parkName: 'محمية وونغا-وونغي',
      challengeTitle: 'مانغروف بلا بلاستيك',
      challengeRules: 'إعادة غرس أشجار المانغروف وإخراج جميع المخلفات البحرية التي تم جمعها في البحيرة.',
    },
  },
  'eco-evt-5': {
    en: {
      eventTitle: 'Kinguélé & Crystal Ridges Trek',
      parkName: 'Crystal Mountains National Park',
      challengeTitle: 'Protected Ridges & Wild Orchids',
      challengeRules: 'Carry down all reusable containers and strictly respect rare orchid habitats.',
    },
    ar: {
      eventTitle: 'مسير قمم كينغويلي وجبال الكريستال',
      parkName: 'محمية جبال الكريستال الوطنية',
      challengeTitle: 'قمم وأزهار أوركيد محمية',
      challengeRules: 'إعادة جميع العبوات القابلة للاستخدام واحترام موائل الأوركيد النادرة تمامًا.',
    },
  },
};

export function localizeEcoChallenge(
  challenge: EcoChallengeDefinition,
  lang: AppLanguage
): EcoChallengeDefinition {
  if (lang === 'fr') return challenge;
  const entry = ECO_CHALLENGE_TRANSLATIONS[challenge.challengeId]?.[lang];
  return {
    ...challenge,
    ...(entry || {}),
    badge: localizeVirtualBadge(challenge.badge, lang),
  };
}

export function localizeEcoRankLabel(rankLabel: string, lang: AppLanguage): string {
  if (lang === 'fr') return rankLabel;
  const map: Record<string, { en: string; ar: string }> = {
    'Explorateur Engagé': { en: 'Committed Explorer', ar: 'مستكشف ملتزم' },
    'Sentinelle Zéro Déchet': { en: 'Zero-Waste Sentinel', ar: 'حارس بلا نفايات' },
    'Ambassadeur Forêt Propre': { en: 'Clean Forest Ambassador', ar: 'سفير الغابة النظيفة' },
    'Maître ANPN Sans Trace': { en: 'ANPN Leave-No-Trace Master', ar: 'خبير ANPN بلا أثر' },
  };
  return map[rankLabel]?.[lang] || rankLabel;
}

const WEEKLY_TEMPLATE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    eventTitle: string;
    parkName: string;
    challengeTitle: string;
    challengeRules: string;
    targetAction: string;
  }>
> = {
  'plastique-mondah': {
    en: {
      eventTitle: 'Mondah Botanical Trail Sprint',
      parkName: 'Mondah National Park',
      challengeTitle: '0-Plastic Mission — Mondah Canopy',
      challengeRules: 'Complete the loop with a reusable flask and collect any wrapper found between markers 1 and 10.',
      targetAction: '100% reusable containers',
    },
    ar: {
      eventTitle: 'جولة المسار النباتي في موندا',
      parkName: 'محمية موندا الوطنية',
      challengeTitle: 'مهمة صفر بلاستيك — ظلة موندا',
      challengeRules: 'أكمل المسار بزمزمية قابلة لإعادة الاستخدام واجمع أي أغلفة بين العلامتين 1 و10.',
      targetAction: '100% عبوات قابلة لإعادة الاستخدام',
    },
  },
  'littoral-pongara': {
    en: {
      eventTitle: 'Pointe Denis Coastal Walk',
      parkName: 'Pongara National Park',
      challengeTitle: 'Clean Shore — Leatherback Turtles',
      challengeRules: 'Collect one bag of microplastics and washed-up nets between Pointe Denis and coastal camp.',
      targetAction: '1 coastal cleanup bag',
    },
    ar: {
      eventTitle: 'مشي ساحلي بوانت دينيس',
      parkName: 'محمية بونغارا الوطنية',
      challengeTitle: 'ساحل نظيف — السلاحف الجلدية',
      challengeRules: 'اجمع كيسًا من المخلفات البلاستيكية والشباك العالقة بين بوانت دينيس والمخيم الساحلي.',
      targetAction: 'كيس جمع ساحلي واحد',
    },
  },
  'eau-cristal': {
    en: {
      eventTitle: 'Crystal Mountains Waterfalls Hike',
      parkName: 'Crystal Mountains National Park',
      challengeTitle: 'Pure Waters of Kinguélé',
      challengeRules: 'Zero soap or wipes near waterfalls; full sorted waste carried back to Libreville.',
      targetAction: 'Watershed protection',
    },
    ar: {
      eventTitle: 'جولة شلالات جبال الكريستال',
      parkName: 'محمية جبال الكريستال الوطنية',
      challengeTitle: 'المياه النقية في كينغويلي',
      challengeRules: 'منع الصابون والمناديل قرب الشلالات وإعادة جميع النفايات مفروزة إلى ليبرفيل.',
      targetAction: 'حماية الأحواض المائية',
    },
  },
  'mangrove-akanda': {
    en: {
      eventTitle: 'Akanda Mangrove Kayak Outing',
      parkName: 'Akanda National Park',
      challengeTitle: 'Leave-No-Trace Mangrove — Akanda',
      challengeRules: 'Explore Akanda channels while retrieving floating bottles trapped in mangrove roots.',
      targetAction: 'Channel mangrove cleanup',
    },
    ar: {
      eventTitle: 'رحلة قوارب في مانغروف أكاندا',
      parkName: 'محمية أكاندا الوطنية',
      challengeTitle: 'مانغروف بلا أثر — أكاندا',
      challengeRules: 'استكشف قنوات أكاندا مع إزالة القوارير العائمة العالقة في جذور المانغروف.',
      targetAction: 'تنظيف قنوات المانغروف',
    },
  },
  'megots-cap-esterias': {
    en: {
      eventTitle: 'Cap Estérias Bivouac',
      parkName: 'Estuaire & Cap Estérias',
      challengeTitle: 'Zero-Butt Campsite Zone',
      challengeRules: 'Leave the bivouac cleaner than you found it and sort dry and organic waste at trail bins.',
      targetAction: '100% spotless campsite',
    },
    ar: {
      eventTitle: 'تخييم كاب إستيرياس',
      parkName: 'إستوير وكاب إستيرياس',
      challengeTitle: 'منطقة تخييم خالية من المخلفات',
      challengeRules: 'اترك موقع التخييم أنظف مما وجدته وضع النفايات في الحاويات المخصصة.',
      targetAction: 'موقع تخييم نظيف 100%',
    },
  },
  'ivindo-riviere': {
    en: {
      eventTitle: 'Ivindo Forest Track',
      parkName: 'Ivindo National Park (UNESCO)',
      challengeTitle: 'Full Autonomy — Ivindo Forest',
      challengeRules: 'Carry a sealed food container and keep 100% of batteries and wrappers back to Makokou.',
      targetAction: 'Zero-residue autonomy',
    },
    ar: {
      eventTitle: 'مسار غابة إيفيندو',
      parkName: 'محمية إيفيندو الوطنية (اليونسكو)',
      challengeTitle: 'اكتفاء كامل — غابة إيفيندو',
      challengeRules: 'استخدم علبًا محكمة للطعام واحتفظ بجميع البطاريات والأغلفة حتى ماكوكو.',
      targetAction: 'اكتفاء بلا مخلفات',
    },
  },
  'wonga-oiseaux': {
    en: {
      eventTitle: 'Wonga Wildlife & Savanna Hide',
      parkName: 'Wonga-Wongué Reserve',
      challengeTitle: 'Preserved Savanna & Lagoon',
      challengeRules: 'Keep acoustic silence, zero food wrappers dropped, and hand your full waste bag to the ranger.',
      targetAction: 'Waste bag handed to ANPN',
    },
    ar: {
      eventTitle: 'مرصد الحياة البرية والسافانا في وونغا',
      parkName: 'محمية وونغا-وونغي',
      challengeTitle: 'سافانا وبحيرة محميتان',
      challengeRules: 'الهدوء الصوتي، عدم رمي أي أغلفة طعام وتسليم كيس الفرز للحارس عند العودة.',
      targetAction: 'تسليم كيس الفرز لحراس ANPN',
    },
  },
  'loango-piste': {
    en: {
      eventTitle: 'Loango Lagoon Exploration',
      parkName: 'Loango National Park',
      challengeTitle: 'Living Lagoon — Zero Discharge',
      challengeRules: 'Protect Loango wetlands using only certified biodegradable soap and reusable bags.',
      targetAction: '100% reusable gear',
    },
    ar: {
      eventTitle: 'استكشاف بحيرة لوانغو',
      parkName: 'محمية لوانغو الوطنية',
      challengeTitle: 'بحيرة حية — صفر تلوث',
      challengeRules: 'احمِ الأراضي الرطبة في لوانغو باستخدام منتجات قابلة للتحلل وأكياس قابلة لإعادة الاستخدام فقط.',
      targetAction: 'معدات قابلة لإعادة الاستخدام 100%',
    },
  },
  'lope-crete': {
    en: {
      eventTitle: 'Mount Brazza Ascent — La Lopé',
      parkName: 'La Lopé National Park (UNESCO)',
      challengeTitle: 'Leave-No-Trace Ridge — La Lopé',
      challengeRules: 'Morning climb with zero disposable snack wrappers; every hiker packs containers back to basecamp.',
      targetAction: 'Zero single-use wrappers',
    },
    ar: {
      eventTitle: 'صعود جبل برازا — لا لوبي',
      parkName: 'محمية لا لوبي الوطنية (اليونسكو)',
      challengeTitle: 'قمة بلا أثر — لا لوبي',
      challengeRules: 'صعود صباحي دون أغلفة فردية ذات استخدام واحد؛ كل متنزه يعيد عبواته إلى المخيم.',
      targetAction: 'صفر أغلفة فردية',
    },
  },
};

export function localizeWeeklyChallenge(
  challenge: WeeklyEcoChallengeDefinition,
  lang: AppLanguage
): WeeklyEcoChallengeDefinition {
  const localizedBadge = localizeVirtualBadge(challenge.badge, lang);
  if (lang === 'fr') return challenge;

  const slug = Object.keys(WEEKLY_TEMPLATE_TRANSLATIONS).find((key) =>
    challenge.challengeId.endsWith(`-${key}`)
  );
  const entry = slug ? WEEKLY_TEMPLATE_TRANSLATIONS[slug]?.[lang] : undefined;

  return {
    ...challenge,
    ...(entry || {}),
    badge: localizedBadge,
  };
}

export function localizeWeekLabel(weekWindow: WeekWindowInfo, lang: AppLanguage): string {
  if (lang === 'fr') return weekWindow.label;
  const loc = getLocaleForLang(lang);
  const start = new Date(weekWindow.startsAtMs).toLocaleDateString(loc, {
    day: '2-digit',
    month: 'short',
  });
  const end = new Date(weekWindow.endsAtMs).toLocaleDateString(loc, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return lang === 'en'
    ? `Week ${weekWindow.isoWeek} · ${start} – ${end}`
    : `الأسبوع ${weekWindow.isoWeek} · ${start} – ${end}`;
}

export function localizeCountdownCompact(parts: CountdownParts, lang: AppLanguage): string {
  if (lang === 'fr') return parts.formattedCompact;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (lang === 'en') {
    return parts.days > 0
      ? `${parts.days}d ${pad(parts.hours)}h ${pad(parts.minutes)}m ${pad(parts.seconds)}s`
      : `${pad(parts.hours)}h ${pad(parts.minutes)}m ${pad(parts.seconds)}s`;
  }
  return parts.days > 0
    ? `${parts.days}ي ${pad(parts.hours)}س ${pad(parts.minutes)}د ${pad(parts.seconds)}ث`
    : `${pad(parts.hours)}س ${pad(parts.minutes)}د ${pad(parts.seconds)}ث`;
}

const WILDLIFE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{
    species: string;
    title: string;
    parkOrZone: string;
    seasonLabel: string;
    summary: string;
    observationRule: string;
    safetyDistance: string;
    bestWindow: string;
  }>
> = {
  'wl-tortues-luth': {
    en: {
      species: 'Leatherback Turtle (Dermochelys coriacea)',
      title: 'Leatherback Turtle Nesting Season on Beaches',
      parkOrZone: 'Pongara · Nyonié · Mayumba',
      seasonLabel: 'November – March',
      summary:
        'Hundreds of females come ashore at night to nest along Gabon’s sandy beaches—one of the world’s largest nesting grounds.',
      observationRule:
        'No camera flash, red-filter headlamp mandatory, never touch the shell or block the turtle’s path back to the ocean.',
      safetyDistance: 'Min. 10 m behind the turtle',
      bestWindow: '20:30 – 03:00 (falling tide)',
    },
    ar: {
      species: 'السلحفاة الجلدية الظهر (Dermochelys coriacea)',
      title: 'موسم تعشيش السلاحف الجلدية على الشواطئ',
      parkOrZone: 'بونغارا · نيونيي · مايومبا',
      seasonLabel: 'نوفمبر – مارس',
      summary:
        'تصعد مئات الإناث ليلاً لوضع البيض على الشواطئ الرملية في الغابون، التي تعد من أهم مواقع التعشيش عالميًا.',
      observationRule:
        'يُمنع فلاش التصوير، يُلزم مصباح بفلتر أحمر، ولا تلمس الصدفة أو تعترض طريقها نحو المحيط.',
      safetyDistance: 'مسافة لا تقل عن 10 م خلف السلحفاة',
      bestWindow: '20:30 – 03:00 (انحسار المد)',
    },
  },
  'wl-baleines-bosse': {
    en: {
      species: 'Humpback Whale (Megaptera novaeangliae)',
      title: 'Humpback Whale Migration & Calving Offshore',
      parkOrZone: 'Off Cap Estérias · Pongara · Port-Gentil · Mayumba',
      seasonLabel: 'July – October',
      summary:
        'Whales migrate north from Antarctica into warm Gabonese coastal waters for breeding, spectacular breaches, and nursing calves.',
      observationRule:
        'ANPN-guided boat approach only, idle engine speed, never pursue head-on or encircle mother-calf pairs.',
      safetyDistance: 'Min. boat distance 100 m (300 m with calf)',
      bestWindow: '07:00 – 11:30 & 15:00 – 17:30',
    },
    ar: {
      species: 'الحوت الأحدب (Megaptera novaeangliae)',
      title: 'هجرة وولادة الحيتان الحدباء قبالة السواحل',
      parkOrZone: 'كاب إستيرياس · بونغارا · بورت جنتيل · مايومبا',
      seasonLabel: 'يوليو – أكتوبر',
      summary:
        'تهاجر الحيتان من القطب الجنوبي إلى مياه الغابون الساحلية الدافئة للتكاثر وإرضاع الصغار.',
      observationRule:
        'الاقتراب بالقوارب تحت إشراف ANPN وبسرعة منخفضة دون مطاردة أو محاصرة الأم وصغيرها.',
      safetyDistance: 'مسافة قارب 100 م على الأقل (300 م مع صغير)',
      bestWindow: '07:00 – 11:30 و 15:00 – 17:30',
    },
  },
  'wl-elephants-foret': {
    en: {
      species: 'Forest Elephant (Loxodonta cyclotis)',
      title: 'High Forest Elephant Activity (Baïs & Beaches)',
      parkOrZone: 'Loango · Pongara · Lopé · Mondah',
      seasonLabel: 'September – March (fruiting peak)',
      summary:
        'Frequent movements along forest trails, mineral clearings, and coastal beaches drawn by wild mangoes and rainy-season fruits.',
      observationRule:
        'Stay in single file behind the ANPN guide, speak softly, mute phones, and never come between a mother and calf.',
      safetyDistance: 'Min. safety distance 30 m (50 m downwind)',
      bestWindow: '06:00 – 09:30 & 16:00 – 18:15',
    },
    ar: {
      species: 'فيل الغابات (Loxodonta cyclotis)',
      title: 'نشاط مرتفع لأفيال الغابة (الفسحات والشواطئ)',
      parkOrZone: 'لوانغو · بونغارا · لوبي · موندا',
      seasonLabel: 'سبتمبر – مارس (ذروة الإثمار)',
      summary:
        'تحركات متكررة عبر مسارات الغابة والشواطئ بحثًا عن المانجو البري وثمار موسم الأمطار.',
      observationRule:
        'السير في صف خلف المرشد المعتمد، التحدث بهدوء وإغلاق رنين الهواتف وعدم الوقوف بين الأم وصغيرها.',
      safetyDistance: 'مسافة أمان لا تقل عن 30 م (50 م باتجاه الريح)',
      bestWindow: '06:00 – 09:30 و 16:00 – 18:15',
    },
  },
  'wl-oiseaux-migrateurs': {
    en: {
      species: 'Grey-necked Picathartes, Pelicans & Great Hornbills',
      title: 'Peak Birdwatching & Migratory Shorebirds',
      parkOrZone: 'Akanda · Crystal Mountains · Pongara · Lopé',
      seasonLabel: 'October – February',
      summary:
        'Palearctic waders arrive across Akanda mangroves while hornbills and grey-necked picathartes peak near rocky forest overhangs.',
      observationRule:
        'Wear neutral khaki/green clothing, use binoculars, and keep complete silence near cliff nesting sites.',
      safetyDistance: 'Min. 15 m from nesting sites',
      bestWindow: '05:45 – 09:00 (sunrise)',
    },
    ar: {
      species: 'طائر البيكاثارتي والبجع وأبو قرن العملاق',
      title: 'ذروة مراقبة الطيور والطيور المهاجرة',
      parkOrZone: 'أكاندا · جبال الكريستال · بونغارا · لوبي',
      seasonLabel: 'أكتوبر – فبراير',
      summary:
        'وصول الطيور الخواضة إلى مانغروف أكاندا ونشاط صوتي كبير لطيور الغابات النادرة.',
      observationRule:
        'ارتداء ملابس بألوان محايدة واستخدام المناظير والحفاظ على الهدوء التام قرب مواقع التعشيش.',
      safetyDistance: '15 م على الأقل عن مواقع التعشيش',
      bestWindow: '05:45 – 09:00 (شروق الشمس)',
    },
  },
  'wl-orchidees-monts': {
    en: {
      species: 'Epiphytic Orchids & Forest Begonias',
      title: 'Orchid Bloom & Cloud-Forest Flora',
      parkOrZone: 'Crystal Mountains · Kinguélé · Belinga',
      seasonLabel: 'September – December',
      summary:
        'High humidity during the short rainy season triggers the bloom of over 80 wild orchid species on mossy trunks.',
      observationRule:
        'Photography only: zero picking or removing rhizomes. Stay strictly on boardwalks and marked trails.',
      safetyDistance: 'No-touch observation (0 sampling)',
      bestWindow: '08:00 – 14:00 (mist cleared)',
    },
    ar: {
      species: 'أزهار الأوركيد والبيغونيا الغابية',
      title: 'تفتح أزهار الأوركيد ونباتات غابات الضباب',
      parkOrZone: 'جبال الكريستال · كينغويلي · بيلينغا',
      seasonLabel: 'سبتمبر – ديسمبر',
      summary:
        'تؤدي الرطوبة العالية إلى تفتح أكثر من 80 نوعًا من الأوركيد البرية على جذوع الأشجار.',
      observationRule:
        'التصوير فقط: يُمنع القطف تمامًا مع الالتزام الكامل بالممرات الخشبية والمسارات المحددة.',
      safetyDistance: 'مراقبة دون لمس (صفر اقتلاع)',
      bestWindow: '08:00 – 14:00 (بعد انقشاع الضباب)',
    },
  },
  'wl-gorilles-mandrills': {
    en: {
      species: 'Western Lowland Gorillas & Mandrills',
      title: 'Mandrill Super-Groups & Forest-Edge Gorillas',
      parkOrZone: 'La Lopé · Moukalaba-Doudou · Ivindo',
      seasonLabel: 'May – Sep & Nov – Dec',
      summary:
        'Large mandrill troops gather across La Lopé gallery forests alongside habituated gorilla family sightings in clearings.',
      observationRule:
        'Surgical/FFP2 mask mandatory to protect great apes from human respiratory viruses. Groups capped at 4 visitors.',
      safetyDistance: 'Strict min. distance 7 m',
      bestWindow: '06:30 – 11:00',
    },
    ar: {
      species: 'غوريلا السهول الغربية والماندريل',
      title: 'تجمعات الماندريل ومتابعة الغوريلا على أطراف الغابة',
      parkOrZone: 'لا لوبي · موكالابا-دودو · إيفيندو',
      seasonLabel: 'مايو – سبتمبر ونوفمبر – ديسمبر',
      summary:
        'تجمعات كبيرة لقرود الماندريل في غابات لا لوبي وظهور عائلات الغوريلا المعتادة في الفسحات.',
      observationRule:
        'ارتداء الكمامة الطبية إلزامي لحماية القردة العليا من الفيروسات. الحد الأقصى 4 زوار للمجموعة.',
      safetyDistance: 'مسافة صارمة لا تقل عن 7 م',
      bestWindow: '06:30 – 11:00',
    },
  },
};

export function localizeWildlifeAlert(
  alert: WildlifeSeasonalAlert,
  lang: AppLanguage
): WildlifeSeasonalAlert {
  if (lang === 'fr') return alert;
  const entry = WILDLIFE_TRANSLATIONS[alert.id]?.[lang];
  return entry ? { ...alert, ...entry } : alert;
}

const MONTH_NAMES: Record<AppLanguage, string[]> = {
  fr: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};

export function getLocalizedSeasonalAlertStatus(
  alert: WildlifeSeasonalAlert,
  lang: AppLanguage,
  now: Date = new Date()
): { state: 'ACTIVE' | 'UPCOMING' | 'OFF_SEASON'; label: string; helperText: string } {
  const currentMonth = now.getMonth() + 1;
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
  const months = MONTH_NAMES[lang] || MONTH_NAMES.fr;
  const localized = localizeWildlifeAlert(alert, lang);

  if (alert.activeMonths.includes(currentMonth)) {
    return {
      state: 'ACTIVE',
      label: pickLang(
        lang,
        `Saison active · ${months[currentMonth - 1]}`,
        `Active season · ${months[currentMonth - 1]}`,
        `موسم نشط · ${months[currentMonth - 1]}`
      ),
      helperText: pickLang(
        lang,
        'Fenêtre d’observation optimale en cours ce mois-ci.',
        'Optimal viewing window active this month.',
        'نافذة مشاهدة مثالية نشطة خلال هذا الشهر.'
      ),
    };
  }

  if (alert.activeMonths.includes(nextMonth)) {
    return {
      state: 'UPCOMING',
      label: pickLang(
        lang,
        `Démarre en ${months[nextMonth - 1]}`,
        `Starts in ${months[nextMonth - 1]}`,
        `يبدأ في ${months[nextMonth - 1]}`
      ),
      helperText: pickLang(
        lang,
        'Préparez votre sortie pour l’ouverture prochaine de la saison.',
        'Plan your expedition ahead of next month’s season opening.',
        'جهّز رحلتك استعدادًا لافتتاح الموسم الشهر المقبل.'
      ),
    };
  }

  return {
    state: 'OFF_SEASON',
    label: pickLang(lang, 'Veille hors pic', 'Off-peak watch', 'مراقبة خارج الذروة'),
    helperText: pickLang(
      lang,
      `Période principale : ${localized.seasonLabel}.`,
      `Main season: ${localized.seasonLabel}.`,
      `الفترة الرئيسية: ${localized.seasonLabel}.`
    ),
  };
}

const SITE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ name: string; shortName: string; province: string; highlights: string }>
> = {
  mondah: {
    en: {
      name: 'Mondah National Park & Cap Estérias',
      shortName: 'Mondah',
      province: 'Estuaire · North Libreville',
      highlights: 'Canopy trails, coastal mangroves, and seaside forest clearings.',
    },
    ar: {
      name: 'محمية موندا الوطنية وكاب إستيرياس',
      shortName: 'موندا',
      province: 'إستوير · شمال ليبرفيل',
      highlights: 'مسارات الظلة الغابية والمانغروف الساحلي والفسحات الشاطئية.',
    },
  },
  ivindo: {
    en: {
      name: 'Ivindo National Park',
      shortName: 'Ivindo',
      province: 'Ogooué-Ivindo · Makokou',
      highlights: 'Kongou Waterfalls, Mingouli Falls, and Langoué Baï.',
    },
    ar: {
      name: 'محمية إيفيندو الوطنية',
      shortName: 'إيفيندو',
      province: 'أوغوي-إيفيندو · ماكوكو',
      highlights: 'شلالات كونغو وشلالات مينغولي وفسحة باي لانغوي.',
    },
  },
  pongara: {
    en: {
      name: 'Pongara National Park & Pointe-Denis',
      shortName: 'Pongara',
      province: 'Estuaire · South Shore',
      highlights: 'Leatherback turtle nesting, wild beaches, and estuary crossing.',
    },
    ar: {
      name: 'محمية بونغارا الوطنية وبوانت دينيس',
      shortName: 'بونغارا',
      province: 'إستوير · الضفة الجنوبية',
      highlights: 'تعشيش السلاحف الجلدية والشواطئ البرية والعبور البحري.',
    },
  },
  cristal: {
    en: {
      name: 'Crystal Mountains National Park',
      shortName: 'Crystal Mts',
      province: 'Estuaire · Woleu-Ntem',
      highlights: 'Kinguélé waterfalls, cloud forest, and endemic wild orchids.',
    },
    ar: {
      name: 'محمية جبال الكريستال الوطنية',
      shortName: 'جبال الكريستال',
      province: 'إستوير · ووليو-نتم',
      highlights: 'شلالات كينغويلي وغابات الضباب والأوركيد المتوطنة.',
    },
  },
  loango: {
    en: {
      name: 'Loango National Park',
      shortName: 'Loango',
      province: 'Ogooué-Maritime',
      highlights: 'Beach elephants and hippos, Iguéla Lagoon.',
    },
    ar: {
      name: 'محمية لوانغو الوطنية',
      shortName: 'لوانغو',
      province: 'أوغوي البحرية',
      highlights: 'الأفيال وأفراس النهر على الشاطئ وبحيرة إيغيلا.',
    },
  },
  lope: {
    en: {
      name: 'La Lopé National Park',
      shortName: 'La Lopé',
      province: 'Ogooué-Ivindo · UNESCO',
      highlights: 'Ancient savannas, Mount Brazza, and large mandrill troops.',
    },
    ar: {
      name: 'محمية لا لوبي الوطنية',
      shortName: 'لا لوبي',
      province: 'أوغوي-إيفيندو · اليونسكو',
      highlights: 'سافانا تاريخية وجبل برازا وتجمعات كبيرة لقرود الماندريل.',
    },
  },
  wonga: {
    en: {
      name: 'Wonga-Wongué Presidential Reserve',
      shortName: 'Wonga-Wongué',
      province: 'Estuaire · Moyen-Ogooué',
      highlights: 'Erosion canyons, inland savannas, and forest buffaloes.',
    },
    ar: {
      name: 'محمية وونغا-وونغي الرئاسية',
      shortName: 'وونغا-وونغي',
      province: 'إستوير · أوغوي الوسطى',
      highlights: 'أخاديد طبيعية وسافانا داخلية وجاموس الغابات.',
    },
  },
  akanda: {
    en: {
      name: 'Akanda National Park',
      shortName: 'Akanda',
      province: 'Estuaire · North Libreville',
      highlights: 'Ramsar wetlands, migratory birds, and lush mangroves.',
    },
    ar: {
      name: 'محمية أكاندا الوطنية',
      shortName: 'أكاندا',
      province: 'إستوير · شمال ليبرفيل',
      highlights: 'أراضٍ رطبة محمية وطيور مهاجرة وغابات مانغروف.',
    },
  },
  mayumba: {
    en: {
      name: 'Mayumba National Park',
      shortName: 'Mayumba',
      province: 'Nyanga · Far South',
      highlights: '60 km dune spit, humpback whales, and marine sanctuary.',
    },
    ar: {
      name: 'محمية مايومبا الوطنية',
      shortName: 'مايومبا',
      province: 'نيانغا · أقصى الجنوب',
      highlights: 'شريط رملي بطول 60 كم والحيتان الحدباء ومحمية بحرية.',
    },
  },
};

export function localizeGabonSite(
  site: GabonSiteDefinition,
  lang: AppLanguage
): GabonSiteDefinition {
  if (lang === 'fr') return site;
  const entry = SITE_TRANSLATIONS[site.id]?.[lang];
  return entry ? { ...site, ...entry } : site;
}

const LANDSCAPE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ name: string; shortName: string; province: string; alt: string }>
> = {
  loango: {
    en: {
      name: 'Loango Lagoon',
      shortName: 'Loango',
      province: 'Ogooué-Maritime',
      alt: 'Coastal lagoon and savanna of Loango National Park in Gabon',
    },
    ar: {
      name: 'بحيرة لوانغو',
      shortName: 'لوانغو',
      province: 'أوغوي البحرية',
      alt: 'البحيرة الساحلية وسافانا محمية لوانغو الوطنية في الغابون',
    },
  },
  ivindo: {
    en: {
      name: 'Kongou Falls · Ivindo',
      shortName: 'Ivindo',
      province: 'Ogooué-Ivindo',
      alt: 'Kongou Waterfalls deep inside Ivindo National Park rainforest',
    },
    ar: {
      name: 'شلالات كونغو · إيفيندو',
      shortName: 'إيفيندو',
      province: 'أوغوي-إيفيندو',
      alt: 'شلالات كونغو في قلب الغابة الاستوائية بمحمية إيفيندو الوطنية',
    },
  },
  pongara: {
    en: {
      name: 'Pongara Estuary',
      shortName: 'Pongara',
      province: 'Estuaire · Pointe-Denis',
      alt: 'Mangroves and calm waters of Pongara Reserve facing Libreville',
    },
    ar: {
      name: 'مصب بونغارا',
      shortName: 'بونغارا',
      province: 'إستوير · بوانت دينيس',
      alt: 'غابات المانغروف والمياه الهادئة في محمية بونغارا مقابل ليبرفيل',
    },
  },
  cristal: {
    en: {
      name: 'Crystal Mountains',
      shortName: 'Crystal Mts',
      province: 'Woleu-Ntem · Estuaire',
      alt: 'Misty ridges and dense rainforest of the Crystal Mountains in Gabon',
    },
    ar: {
      name: 'جبال الكريستال',
      shortName: 'الكريستال',
      province: 'ووليو-نتم · إستوير',
      alt: 'القمم الضبابية والغابة الكثيفة في جبال الكريستال بالغابون',
    },
  },
  mondah: {
    en: {
      name: 'Mondah Canopy',
      shortName: 'Mondah',
      province: 'North Libreville',
      alt: 'Golden equatorial canopy of Mondah National Park',
    },
    ar: {
      name: 'ظلة غابة موندا',
      shortName: 'موندا',
      province: 'شمال ليبرفيل',
      alt: 'الظلة الاستوائية الذهبية لمحمية موندا الوطنية',
    },
  },
};

export function localizeGabonLandscape(
  landscape: GabonLandscape,
  lang: AppLanguage
): GabonLandscape {
  if (lang === 'fr') return landscape;
  const entry = LANDSCAPE_TRANSLATIONS[landscape.id]?.[lang];
  return entry ? { ...landscape, ...entry } : landscape;
}

const ZONE_TRANSLATIONS: Record<
  string,
  LocalizedTriplet<{ label: string; shortLabel: string; etaLabel: string; sampleLandmark: string }>
> = {
  lbv_centre: {
    en: {
      label: 'Libreville Center · Glass / Louis / Batterie 4',
      shortLabel: 'Libreville Center',
      etaLabel: '45 min – 1h30',
      sampleLandmark: 'Waterfront, near PetroGabon Station / Roundabout',
    },
    ar: {
      label: 'وسط ليبرفيل · غلاس / لويس / باتري 4',
      shortLabel: 'وسط ليبرفيل',
      etaLabel: '45 د – 1س30',
      sampleLandmark: 'الواجهة البحرية، قرب محطة بتروغابون',
    },
  },
  lbv_nord: {
    en: {
      label: 'North Libreville · Charbonnages / Okala / Sablière',
      shortLabel: 'Charbonnages / Okala',
      etaLabel: '1h – 2h',
      sampleLandmark: 'Charbonnages, opp. Pharmacy / Okala Junction',
    },
    ar: {
      label: 'شمال ليبرفيل · شاربوناج / أوكالا / سابليير',
      shortLabel: 'شاربوناج / أوكالا',
      etaLabel: '1س – 2س',
      sampleLandmark: 'شاربوناج مقابل الصيدلية / مفترق أوكالا',
    },
  },
  owendo: {
    en: {
      label: 'Owendo · Port / Nzeng-Ayong / PK5–PK12',
      shortLabel: 'Owendo / Nzeng',
      etaLabel: '1h30 – 2h30',
      sampleLandmark: 'SNI Owendo Junction / Octra Station',
    },
    ar: {
      label: 'أويندو · الميناء / نزينغ-أيونغ / PK5–PK12',
      shortLabel: 'أويندو / نزينغ',
      etaLabel: '1س30 – 2س30',
      sampleLandmark: 'مفترق SNI أويندو / محطة أوكترا',
    },
  },
  akanda: {
    en: {
      label: 'Akanda · Angondjé / Malibé / Cap Estérias',
      shortLabel: 'Akanda / Cap',
      etaLabel: '1h30 – 3h',
      sampleLandmark: 'Angondjé Stadium / Cap Estérias Entrance',
    },
    ar: {
      label: 'أكاندا · أنغوندجي / ماليبي / كاب إستيرياس',
      shortLabel: 'أكاندا / كاب',
      etaLabel: '1س30 – 3س',
      sampleLandmark: 'ملعب أنغوندجي / مدخل كاب إستيرياس',
    },
  },
  ntoum: {
    en: {
      label: 'Ntoum / Kango (Crystal Mountains Corridor)',
      shortLabel: 'Ntoum / Kango',
      etaLabel: 'Within 24h',
      sampleLandmark: 'Ntoum Market / Kango Junction',
    },
    ar: {
      label: 'نتوم / كانغو (ممر جبال الكريستال)',
      shortLabel: 'نتوم / كانغو',
      etaLabel: 'خلال 24 ساعة',
      sampleLandmark: 'سوق نتوم / مفترق كانغو',
    },
  },
  province: {
    en: {
      label: 'Port-Gentil / Franceville / Lambaréné (Express Parcel)',
      shortLabel: 'Gabon Provinces',
      etaLabel: '24h – 48h',
      sampleLandmark: 'Port-Gentil Marine Agency / Setrag Station',
    },
    ar: {
      label: 'بورت جنتيل / فرانسفيل / لامباريني (طرد سريع)',
      shortLabel: 'مقاطعات الغابون',
      etaLabel: '24 – 48 ساعة',
      sampleLandmark: 'الوكالة البحرية بورت جنتيل / محطة سيتراغ',
    },
  },
};

export function localizeDeliveryZone(
  zone: GabonDeliveryZone,
  lang: AppLanguage
): GabonDeliveryZone {
  if (lang === 'fr') return zone;
  const entry = ZONE_TRANSLATIONS[zone.id]?.[lang];
  return entry ? { ...zone, ...entry } : zone;
}

const PRO_SPECIALTY_TRANSLATIONS: Record<
  ProfessionalSpecialty,
  LocalizedTriplet<{ label: string; shortLabel: string; defaultTitle: string }>
> = {
  guide_anpn: {
    en: { label: 'Tourist / ANPN Guide', shortLabel: 'ANPN Guide', defaultTitle: 'ANPN Certified Naturalist Guide' },
    ar: { label: 'مرشد سياحي / ANPN', shortLabel: 'مرشد ANPN', defaultTitle: 'مرشد طبيعي معتمد من ANPN' },
  },
  ornithologue: {
    en: { label: 'Ornithologist', shortLabel: 'Ornithologist', defaultTitle: 'Ornithologist · Equatorial Birds & Wetlands' },
    ar: { label: 'عالم طيور', shortLabel: 'عالم طيور', defaultTitle: 'عالم طيور · طيور استوائية ومناطق رطبة' },
  },
  botaniste: {
    en: { label: 'Botanist', shortLabel: 'Botanist', defaultTitle: 'Botanist · Endemic Flora & Gabon Orchids' },
    ar: { label: 'عالم نبات', shortLabel: 'عالم نبات', defaultTitle: 'عالم نبات · نباتات متوطنة وأوركيد الغابون' },
  },
  pisteur: {
    en: { label: 'Wildlife Tracker', shortLabel: 'Tracker', defaultTitle: 'Master Tracker · Elephants, Gorillas & Big Game' },
    ar: { label: 'متتبع أثر والحياة البرية', shortLabel: 'متتبع أثر', defaultTitle: 'متتبع خبير · الأفيال والغوريلا والطرائد الكبرى' },
  },
  photographe: {
    en: { label: 'Wildlife Photographer', shortLabel: 'Photographer', defaultTitle: 'Nature Photographer & Canopy Hide Guide' },
    ar: { label: 'مصور حياة برية', shortLabel: 'مصور', defaultTitle: 'مصور طبيعة ومرشد مخابئ الظلة الغابية' },
  },
  ecoguide: {
    en: { label: 'Community Eco-Guide', shortLabel: 'Eco-Guide', defaultTitle: 'Local Eco-Guide · Treks & Traditional Knowledge' },
    ar: { label: 'مرشد بيئي مجتمعي', shortLabel: 'مرشد بيئي', defaultTitle: 'مرشد بيئي محلي · رحلات ومعارف تقليدية' },
  },
  operateur: {
    en: { label: 'Expedition Operator / Agency', shortLabel: 'Operator', defaultTitle: 'Multi-Day Expedition Operator & Organizer' },
    ar: { label: 'منظم رحلات / وكالة', shortLabel: 'منظم رحلات', defaultTitle: 'منظم رحلات استكشافية متعددة الأيام' },
  },
  autre: {
    en: { label: 'Other Specialty', shortLabel: 'Other', defaultTitle: 'Gabon Field Specialist' },
    ar: { label: 'تخصص آخر', shortLabel: 'أخرى', defaultTitle: 'مختص ميداني في الغابون' },
  },
};

export function getLocalizedSpecialtyLabel(
  specialty: ProfessionalSpecialty,
  lang: AppLanguage,
  customSpecialty?: string
): string {
  if (specialty === 'autre' && customSpecialty?.trim()) {
    return customSpecialty.trim();
  }
  if (lang === 'fr') {
    const frMap: Record<ProfessionalSpecialty, string> = {
      guide_anpn: 'Guide Touristique / ANPN',
      ornithologue: 'Ornithologue',
      botaniste: 'Botaniste',
      pisteur: 'Pisteur Faune',
      photographe: 'Photographe Animalier',
      ecoguide: 'Écoguide Communautaire',
      operateur: 'Opérateur / Agence Expé',
      autre: 'Autre spécialité',
    };
    return frMap[specialty] || 'Professionnel Outdoor';
  }
  return PRO_SPECIALTY_TRANSLATIONS[specialty]?.[lang]?.label || specialty;
}

const STORE_CATEGORY_TRANSLATIONS: Record<
  StoreCategory,
  LocalizedTriplet<{ label: string; shortLabel: string; desc: string }>
> = {
  outdoor_shop: {
    en: {
      label: 'Outdoor Equipment Shop',
      shortLabel: 'Outdoor Shop',
      desc: 'Sales of boots, packs, lamps, apparel, and hiking accessories',
    },
    ar: {
      label: 'متجر معدات الطبيعة',
      shortLabel: 'متجر طبيعة',
      desc: 'بيع الأحذية والحقائب والمصابيح والملابس ومستلزمات المشي',
    },
  },
  rental_agency: {
    en: {
      label: 'Bivouac Gear Rental Agency',
      shortLabel: 'Gear Rental',
      desc: 'Rentals of waterproof tents, pads, MTBs, and camping packs with deposit',
    },
    ar: {
      label: 'وكالة تأجير معدات التخييم',
      shortLabel: 'تأجير معدات',
      desc: 'تأجير خيام مقاومة للماء ودراجات جبلية وحزم تخييم بتأمين محمي',
    },
  },
  optique_photo: {
    en: {
      label: 'Optics, Binoculars & Photo',
      shortLabel: 'Optics & Photo',
      desc: 'Birding binoculars, spotting scopes, tripods, and waterproof housings',
    },
    ar: {
      label: 'البصريات والمناظير والتصوير',
      shortLabel: 'بصريات وتصوير',
      desc: 'مناظير الطيور وتلسكوبات وحوامل وأغطية مقاومة للرطوبة الاستوائية',
    },
  },
  marine_nautique: {
    en: {
      label: 'Marine & Mangrove Gear',
      shortLabel: 'Marine',
      desc: 'Kayaks, SOLAS lifejackets, dry bags, and coastal gear',
    },
    ar: {
      label: 'معدات البحر والمانغروف',
      shortLabel: 'بحري',
      desc: 'قوارب كاياك وسترات نجاة SOLAS وحقائب مقاومة للماء',
    },
  },
  multi_sport: {
    en: {
      label: 'Multi-Service Expedition Store',
      shortLabel: 'Multi-Service',
      desc: 'New gear sales, short-term rentals, and Libreville expedition pickup',
    },
    ar: {
      label: 'متجر رحلات متعدد الخدمات',
      shortLabel: 'متعدد الخدمات',
      desc: 'بيع المعدات الجديدة والتأجير قصير الأمد والاستلام في ليبرفيل',
    },
  },
};

export function getLocalizedStoreCategoryMeta(
  cat: { id: StoreCategory; label: string; shortLabel: string; desc: string },
  lang: AppLanguage
): { id: StoreCategory; label: string; shortLabel: string; desc: string } {
  if (lang === 'fr') return cat;
  const entry = STORE_CATEGORY_TRANSLATIONS[cat.id]?.[lang];
  return entry ? { id: cat.id, ...entry } : cat;
}

export function localizeUserRoleLabel(role: string, lang: AppLanguage): string {
  if (lang === 'fr') return role;
  const map: Record<string, { en: string; ar: string }> = {
    'Explorateur Rang 3 · Gabon': { en: 'Rank 3 Explorer · Gabon', ar: 'مستكشف الفئة 3 · الغابون' },
    'Explorateur Particulier': { en: 'Individual Explorer', ar: 'مستكشف فردي' },
    'Commerce & Équipementier Outdoor': { en: 'Outdoor Store & Gear Partner', ar: 'متجر ومعدات الطبيعة' },
    'Guide & Professionnel Certifié': { en: 'Certified Guide & Specialist', ar: 'مرشد ومحترف معتمد' },
    'Écotouriste Gabon': { en: 'Gabon Ecotourist', ar: 'سائح بيئي في الغابون' },
  };
  return map[role]?.[lang] || role;
}

export function localizeSubscriptionLabel(sub: string, lang: AppLanguage): string {
  if (lang === 'fr') return sub;
  const map: Record<string, { en: string; ar: string }> = {
    'Gratuit (0 F)': { en: 'Free (0 F)', ar: 'مجاني (0 F)' },
    'Club Starter (3 500 F/mois)': { en: 'Club Starter (3,500 F/mo)', ar: 'نادي Starter (3,500 F/شهر)' },
    'Club Medium (7 500 F/mois)': { en: 'Club Medium (7,500 F/mo)', ar: 'نادي Medium (7,500 F/شهر)' },
    'Club Pro Expé (15 000 F/mois)': { en: 'Club Pro Exp (15,000 F/mo)', ar: 'نادي Pro Expé (15,000 F/شهر)' },
  };
  return map[sub]?.[lang] || sub;
}
