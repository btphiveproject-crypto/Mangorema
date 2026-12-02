import React, { useState } from 'react';
import {
  Compass,
  Bus,
  Users,
  ShieldAlert,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import imgMondah from '../assets/images/hero_mondah_canopy_1795342713775.jpg';
import imgPongara from '../assets/images/gabon_pongara_estuary_1795398444241.jpg';
import imgLoango from '../assets/images/gabon_loango_lagoon_1795398443917.jpg';
import imgIvindo from '../assets/images/gabon_ivindo_falls_1795398444066.jpg';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [logoSrc, setLogoSrc] = useState(
    '/assets/aistudio/Gemini_Generated_Image_vn51dfvn51dfvn51__1__8a19ee16.jpeg'
  );
  const { tr } = useLanguage();

  const chapters = [
    {
      num: '01',
      icon: Compass,
      accentClass: 'text-amber-600 dark:text-amber-400',
      image: imgMondah,
      parkLocation: tr(
        'Estuaire · Parc National de la Mondah',
        'Estuary · Mondah National Park',
        'المصب · محمية موندا الوطنية'
      ),
      kicker: tr('Parcs nationaux & cartographie', 'National parks & mapping', 'المحميات الوطنية والخرائط'),
      title: tr(
        'Vivez le Gabon en pleine nature',
        'Experience Gabon in the wild',
        'عِش الغابون في قلب الطبيعة'
      ),
      desc: tr(
        'Explorez Mondah, Ivindo, Pongara, Loango et les Monts de Cristal grâce aux cartes hors-ligne, tracés GPS et points de bivouac géolocalisés.',
        'Explore Mondah, Ivindo, Pongara, Loango, and Crystal Mountains with offline maps, GPS tracks, and geotagged camp spots.',
        'استكشف موندا وإيفيندو وبونغارا ولوانغو وجبال الكريستال بخرائط دون إنترنت ومسارات GPS ونقاط التخييم.'
      ),
      highlights: [
        tr('Cartes hors-ligne & suivi GPS en direct', 'Offline park maps & live GPS tracking', 'خرائط دون إنترنت وتتبع GPS مباشر'),
        tr('Météo par parc & sentiers balisés ANPN', 'Park-level weather & ANPN trail grades', 'طقس كل محمية ومسارات ANPN المصنفة'),
      ],
    },
    {
      num: '02',
      icon: Bus,
      accentClass: 'text-emerald-600 dark:text-emerald-400',
      image: imgPongara,
      parkLocation: tr(
        'Pointe Denis & Pongara · Mobilité Libreville',
        'Pointe Denis & Pongara · Libreville Transit',
        'بوانت دينيس وبونغارا · تنقل ليبرفيل'
      ),
      kicker: tr('Navettes, matériel & Mobile Money', 'Shuttles, gear & Mobile Money', 'النقل والمعدات وMobile Money'),
      title: tr(
        'Logistique complète sans friction',
        'End-to-end expedition logistics',
        'تنقل وحجوزات متكاملة بسهولة'
      ),
      desc: tr(
        'Réservez vos départs groupés depuis Charbonnages ou Okala, louez votre matériel vérifié et réglez instantanément via Airtel, Moov Money ou GhettoPay.',
        'Book shared departures from Charbonnages or Okala, rent verified outdoor gear, and pay instantly with Airtel, Moov Money, or GhettoPay.',
        'احجز رحلاتك الجماعية من شاربوناج وأوكالا واستأجر المعدات الموثقة وادفع فورًا عبر Airtel وMoov Money.'
      ),
      highlights: [
        tr('Billets QR vérifiables & historique des paiements', 'QR boarding passes & full payment history', 'تذاكر QR وسجل معاملات كامل'),
        tr('Commerces contrôlés par modération photo', 'Verified outdoor stores reviewed by moderators', 'متاجر خارجية خاضعة لمراجعة المشرفين'),
      ],
    },
    {
      num: '03',
      icon: Users,
      accentClass: 'text-amber-600 dark:text-amber-400',
      image: imgLoango,
      parkLocation: tr(
        'Ogooué-Maritime · Parc National de Loango',
        'Ogooué-Maritime · Loango National Park',
        'أوغووي البحرية · محمية لوانغو الوطنية'
      ),
      kicker: tr('Réseau social & écosystème 3 profils', 'Social network & 3 workspaces', 'الشبكة الاجتماعية وثلاث مساحات'),
      title: tr(
        'Particuliers, commerces & guides réunis',
        'Explorers, stores & certified guides united',
        'المستكشفون والمتاجر والمرشدون في منصة واحدة'
      ),
      desc: tr(
        'Publiez vos récits et photos de terrain, échangez dans les salons par parc en temps réel et contactez directement guides ANPN et boutiques outdoor.',
        'Share field stories and photos, join live park chat rooms, and message certified ANPN guides or local stores directly.',
        'شارك قصصك وصورك الميدانية وتواصل في غرف المحميات وراسل مرشدي ANPN والمتاجر مباشرة.'
      ),
      highlights: [
        tr('Profils Particulier, Commerce & Guide Pro séparés', 'Dedicated Explorer, Store & Guide Pro workspaces', 'حسابات مخصصة للأفراد والمتاجر والمرشدين'),
        tr('Offres personnalisées & annuaire vérifié', 'Personalized store offers & verified directory', 'عروض مخصصة ودليل أعضاء موثقين'),
      ],
    },
    {
      num: '04',
      icon: ShieldAlert,
      accentClass: 'text-emerald-600 dark:text-emerald-400',
      image: imgIvindo,
      parkLocation: tr(
        'Ogooué-Ivindo · Chutes de Kongou',
        'Ogooué-Ivindo · Kongou Waterfalls',
        'أوغووي إيفيندو · شلالات كونغو'
      ),
      kicker: tr('Sécurité & conservation active', 'Safety & active conservation', 'السلامة والحفاظ على البيئة'),
      title: tr(
        'Connaître pour mieux protéger',
        'Know to better protect',
        'اعرف لتُحسن الحماية'
      ),
      desc: tr(
        'Déclenchez la balise SOS géolocalisée, signalez crues ou obstacles faune en temps réel et participez aux défis Éco-Log zéro déchet dans chaque parc.',
        'Trigger a geolocated SOS beacon, report river floods or wildlife alerts live, and complete zero-waste Eco-Log challenges in every park.',
        'أطلق إشارة SOS محددة الموقع وأبلغ عن الفيضانات أو الحياة البرية مباشرة وشارك في تحديات الإيكولوجيا.'
      ),
      highlights: [
        tr('Alertes crues, faune & urgence terrain 24/7', '24/7 flood, wildlife & field SOS alerts', 'تنبيهات الفيضانات والحياة البرية وطوارئ 24/7'),
        tr('Défis zéro déchet & points conservation ANPN', 'Zero-waste challenges & conservation rewards', 'تحديات بلا نفايات ونقاط الحفاظ على الطبيعة'),
      ],
    },
  ];

  const current = chapters[activeIndex];
  const ActiveIcon = current.icon;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? chapters.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (activeIndex < chapters.length - 1) {
      setActiveIndex(activeIndex + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] min-h-[100dvh] overflow-y-auto no-scrollbar bg-[#F4F1EA] dark:bg-[#080B09] text-slate-900 dark:text-slate-100 flex flex-col justify-between px-4 sm:px-6 lg:px-8 pt-[calc(0.9rem+var(--safe-top))] pb-[calc(1.25rem+var(--safe-bottom))] px-safe animate-in fade-in">
      {/* Minimal Header Lockup */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-amber-500/80 bg-white dark:bg-[#101412] shrink-0 shadow-xs">
            <img
              src={logoSrc}
              onError={() => setLogoSrc('/logo-badge.png')}
              referrerPolicy="no-referrer"
              alt="MANGOREMA"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <span className="font-serif-display text-lg font-bold tracking-tight text-slate-900 dark:text-amber-400 block leading-none">
              MANGOREMA
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate block mt-0.5">
              {tr('Connaître pour mieux protéger · Gabon', 'Know to better protect · Gabon', 'اعرف لتُحسن الحماية · الغابون')}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/12 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
        >
          <span>{tr('Passer la présentation', 'Skip overview', 'تخطي العرض')}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Editorial 2-Column Presentation Stage */}
      <main className="w-full max-w-6xl mx-auto my-auto py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          {/* Visual Carrier Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
            <div className="relative flex-1 min-h-[240px] sm:min-h-[340px] lg:min-h-[430px] rounded-3xl overflow-hidden border border-stone-200 dark:border-white/12 bg-slate-950 shadow-lg">
              <img
                key={current.num}
                src={current.image}
                alt={current.parkLocation}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080B09] via-[#080B09]/45 to-transparent" />

              {/* Chapter Number & Location Overlay */}
              <div className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-medium text-amber-300">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{current.parkLocation}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-white/85 bg-black/55 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15 tabular-nums">
                    {current.num} / 0{chapters.length}
                  </span>
                </div>

                <div className="space-y-2 max-w-md">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <ActiveIcon className="w-4 h-4 shrink-0" />
                    <span>{current.kicker}</span>
                  </div>
                  <h2 className="font-serif-display text-2xl sm:text-3xl font-normal text-white leading-tight text-balance">
                    {current.title}
                  </h2>
                </div>
              </div>
            </div>

            {/* Proof Metrics Strip */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-stone-200 dark:border-white/10 p-3">
                <strong className="font-mono text-base sm:text-lg font-extrabold text-amber-600 dark:text-amber-400 block tabular-nums">
                  13
                </strong>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug block">
                  {tr('Parcs & réserves', 'Parks & reserves', 'محمية وموقع')}
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-stone-200 dark:border-white/10 p-3">
                <strong className="font-mono text-base sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400 block tabular-nums">
                  3
                </strong>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug block">
                  {tr('Profils métiers', 'Role workspaces', 'مساحات أدوار')}
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-stone-200 dark:border-white/10 p-3">
                <strong className="font-mono text-base sm:text-lg font-extrabold text-slate-900 dark:text-white block tabular-nums">
                  100%
                </strong>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug block">
                  {tr('Mobile Money Gabon', 'Gabon Mobile Money', 'الدفع عبر الجوال')}
                </span>
              </div>
            </div>
          </div>

          {/* Editorial Argument & Chapter Switcher Column */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900/95 border border-stone-200 dark:border-white/12 rounded-3xl p-5 sm:p-7 shadow-lg flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {tr(
                    'Plateforme écotourisme, logistique & communauté au Gabon',
                    'Gabon’s ecotourism, logistics & community platform',
                    'منصة السياحة البيئية واللوجستيات والمجتمع في الغابون'
                  )}
                </p>
                <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight text-balance">
                  {tr(
                    'Une seule interface pour explorer, équiper et protéger',
                    'One unified workspace to explore, equip, and protect',
                    'منصة واحدة للاستكشاف والتجهيز والحماية'
                  )}
                </h1>
              </div>

              {/* Active Chapter Detail */}
              <div className="rounded-2xl bg-[#F8F6F1] dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 p-4 space-y-3">
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {current.desc}
                </p>
                <ul className="space-y-1.5">
                  {current.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Interactive Numbered Chapter List */}
              <div
                role="tablist"
                aria-label={tr('Chapitres de présentation', 'Presentation chapters', 'فصول العرض التقديمي')}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              >
                {chapters.map((chap, idx) => {
                  const isActive = idx === activeIndex;
                  const ChapIcon = chap.icon;
                  return (
                    <button
                      key={chap.num}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIndex(idx)}
                      className={`min-h-[54px] p-3 rounded-2xl border text-start flex items-center gap-2.5 transition-all ${
                        isActive
                          ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-500 ring-1 ring-amber-500/40'
                          : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-white/10 hover:border-amber-500/60'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                          isActive
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {chap.num}
                      </span>
                      <ChapIcon className={`w-4 h-4 shrink-0 ${chap.accentClass}`} />
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                        {chap.kicker}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={tr('Chapitre précédent', 'Previous chapter', 'الفصل السابق')}
                  className="min-h-[48px] w-12 rounded-2xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-amber-500 flex items-center justify-center shrink-0 transition"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={onComplete}
                  className="flex-1 min-h-[48px] px-5 py-3 copper-gradient text-slate-950 font-black rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md hover:brightness-105 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <span>{tr("Entrer dans l'application", 'Enter the app', 'الدخول إلى التطبيق')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={tr('Chapitre suivant', 'Next chapter', 'الفصل التالي')}
                  className="min-h-[48px] px-3.5 rounded-2xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-amber-500 flex items-center justify-center gap-1 shrink-0 transition whitespace-nowrap"
                >
                  <span className="hidden sm:inline">
                    {activeIndex < chapters.length - 1
                      ? tr('Suivant', 'Next', 'التالي')
                      : tr('Terminer', 'Finish', 'إنهاء')}
                  </span>
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto text-center text-[11px] text-slate-500 dark:text-slate-400 pt-1">
        MANGOREMA · {tr('Parcs Nationaux · Navettes · Équipement · Réseau Social', 'National Parks · Shuttles · Gear · Social Network', 'المحميات الوطنية · النقل · المعدات · الشبكة الاجتماعية')}
      </footer>
    </div>
  );
};
