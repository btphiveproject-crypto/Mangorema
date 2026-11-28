import React, { useState } from 'react';
import { Compass, Bus, ShieldAlert, ArrowRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [slide, setSlide] = useState(0);
  const { tr } = useLanguage();

  const slides = [
    {
      icon: <Compass className="w-10 h-10 text-amber-400" />,
      tag: tr('ÉCOTOURISME AUTHENTIQUE', 'AUTHENTIC ECOTOURISM', 'سياحة بيئية أصيلة'),
      title: tr('Vivez le Gabon en Pleine Nature', 'Experience Gabon in the Wild', 'عِش الغابون في قلب الطبيعة'),
      desc: tr(
        "Parcs Nationaux de la Mondah, de l'Ivindo et de Pongara : parcourez les plus beaux sentiers équatoriaux en toute confiance.",
        'Mondah, Ivindo, and Pongara National Parks: explore Central Africa’s finest equatorial trails with total confidence.',
        'محميات موندا وإيفيندو وبونغارا الوطنية: استكشف أجمل المسارات الاستوائية بكل ثقة.'
      ),
    },
    {
      icon: <Bus className="w-10 h-10 text-amber-500" />,
      tag: tr('LOGISTIQUE FACILITÉE', 'SEAMLESS LOGISTICS', 'تنقل ولوجستيك ميسر'),
      title: tr('Navettes & Mobile Money Intégrés', 'Integrated Shuttles & Mobile Money', 'نقل مشترك ودفع Mobile Money مدمج'),
      desc: tr(
        'Départs groupés depuis Charbonnages et Okala, tentes de bivouac et écoguides ANPN payables en un clic via Airtel, Moov Money & GhettoPay.',
        'Shared departures from Charbonnages & Okala, bivouac tents, and ANPN eco-guides payable in one tap via Airtel, Moov Money & GhettoPay.',
        'رحلات جماعية من شاربوناج وأوكالا وخيام تخييم ومرشدو ANPN بالدفع الفوري عبر Airtel وMoov Money.'
      ),
    },
    {
      icon: <ShieldAlert className="w-10 h-10 text-emerald-400" />,
      tag: tr('SÉCURITÉ & CONSERVATION', 'SAFETY & CONSERVATION', 'السلامة والحفاظ على الطبيعة'),
      title: tr('Connaître pour Mieux Protéger', 'Know to Better Protect', 'اعرف لتُحسن الحماية'),
      desc: tr(
        'Balise de détresse SOS satellite, signalement en direct des crues et respect de la faune sauvage aux côtés des gardes des parcs.',
        'Satellite SOS emergency beacon, live river flood alerts, and wildlife protection protocols alongside park rangers.',
        'منارة طوارئ SOS بالأقمار الصناعية وتنبيهات الفيضانات وحماية الحياة البرية مع حراس المحميات.'
      ),
    },
  ];

  const handleNext = () => {
    if (slide < slides.length - 1) {
      setSlide(slide + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] h-[100dvh] overflow-y-auto no-scrollbar bg-[#f5f3ef] dark:bg-[#080B09] flex items-center justify-center px-5 py-6 pt-[calc(1.5rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))] px-safe animate-in fade-in">
      <div className="w-full max-w-md flex flex-col justify-between min-h-full sm:min-h-[78dvh] max-h-[760px] my-auto">
        {/* Top Brand Mark with Official Logo */}
        <div className="pt-2 sm:pt-4 flex flex-col items-center text-center space-y-3">
          <div className="w-36 h-36 sm:w-48 sm:h-48 rounded-3xl overflow-hidden border-2 border-amber-500/80 p-1 bg-white dark:bg-[#101412] shadow-xl transition-transform duration-500 hover:scale-105">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_vn51dfvn51dfvn51__1__8a19ee16.jpeg"
              alt={tr(
                'Logo Officiel MANGOREMA - Connaître pour mieux protéger',
                'MANGOREMA Official Logo - Know to better protect',
                'الشعار الرسمي MANGOREMA - اعرف لتُحسن الحماية'
              )}
              className="w-full h-full object-cover rounded-2xl"
            />
          </div>

          <div className="pt-2">
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold tracking-[0.25em] uppercase block">
              {tr('SUPER-APP ÉCOTOURISME & PLEIN AIR · GABON', 'ECOTOURISM & OUTDOOR SUPER-APP · GABON', 'تطبيق السياحة البيئية والطبيعة · الغابون')}
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {tr('Parcs Nationaux · Randonnées · Navettes · Bivouac', 'National Parks · Hiking · Shuttles · Bivouac', 'المحميات الوطنية · المشي · النقل · التخييم')}
            </p>
          </div>
        </div>

        {/* Slide Content */}
        <div className="py-6 space-y-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900/90 border border-stone-200 dark:border-white/10 flex items-center justify-center mx-auto shadow-sm">
            {slides[slide].icon}
          </div>
          <div>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 tracking-wider uppercase block mb-1">
              {slides[slide].tag}
            </span>
            <h2 className="font-serif-display text-2xl text-slate-900 dark:text-white font-bold leading-tight">
              {slides[slide].title}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 max-w-xs mx-auto leading-relaxed">
              {slides[slide].desc}
            </p>
          </div>

          {/* Dots */}
          <div className="flex justify-center gap-1.5 pt-2">
            {slides.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === slide ? 'w-6 bg-amber-500' : 'w-1.5 bg-stone-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pb-4 space-y-2.5">
          <button
            type="button"
            onClick={onComplete}
            className="w-full min-h-[48px] py-3.5 copper-gradient text-slate-950 font-black rounded-2xl text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
          >
            <span>{tr("Entrer dans l'Application", 'Enter the App', 'الدخول إلى التطبيق')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>

          <div className="flex justify-between items-center px-1 text-xs">
            {slide < slides.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[36px] text-amber-700 dark:text-amber-400 hover:text-amber-600 dark:hover:text-amber-300 font-semibold flex items-center gap-1"
              >
                <span>
                  {tr('Découvrir les fonctionnalités', 'Explore features', 'اكتشف المزايا')} ({slide + 1}/{slides.length})
                </span>
                <span>→</span>
              </button>
            ) : (
              <span className="text-slate-500 text-[11px]">
                {tr('Présentation complète', 'Tour complete', 'اكتمل العرض')}
              </span>
            )}

            <button
              type="button"
              onClick={onComplete}
              className="min-h-[36px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition text-[11px]"
            >
              {tr("Passer l'intro", 'Skip intro', 'تخطي المقدمة')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
