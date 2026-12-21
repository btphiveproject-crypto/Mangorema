/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingBag,
  Sparkles,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  GABTOUR_COCOBEACH_CIRCUIT,
  GABTOUR_PARTNER_INFO,
  GABTOUR_POSTER_IMAGE,
  GABTOUR_ROUTES,
  GABTOUR_SHUTTLE_SERVICES,
  type GabtourRouteOption,
} from '../data/gabtourData';
import type { ShuttleService } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface GabtourFeatureCardProps {
  variant?: 'compact' | 'full';
  onOpenTransports?: () => void;
  onAddRouteToCart?: (shuttle: ShuttleService) => void;
  onReserveRoute?: (shuttle: ShuttleService) => void;
}

export const GabtourFeatureCard: React.FC<GabtourFeatureCardProps> = ({
  variant = 'full',
  onOpenTransports,
  onAddRouteToCart,
  onReserveRoute,
}) => {
  const { lang, locale, tr } = useLanguage();
  const [posterOpen, setPosterOpen] = useState(false);

  const tagline =
    lang === 'en'
      ? GABTOUR_PARTNER_INFO.taglineEn
      : lang === 'ar'
      ? GABTOUR_PARTNER_INFO.taglineAr
      : GABTOUR_PARTNER_INFO.taglineFr;

  const motto =
    lang === 'en'
      ? GABTOUR_PARTNER_INFO.mottoEn
      : lang === 'ar'
      ? GABTOUR_PARTNER_INFO.mottoAr
      : GABTOUR_PARTNER_INFO.mottoFr;

  const pillars =
    lang === 'en'
      ? GABTOUR_PARTNER_INFO.pillarsEn
      : lang === 'ar'
      ? GABTOUR_PARTNER_INFO.pillarsAr
      : GABTOUR_PARTNER_INFO.pillarsFr;

  const getShuttleForRoute = (routeId: string): ShuttleService =>
    GABTOUR_SHUTTLE_SERVICES.find((s) => s.id === routeId) || GABTOUR_SHUTTLE_SERVICES[0];

  const handleBookRoute = (route: GabtourRouteOption, action: 'cart' | 'book') => {
    const shuttle = getShuttleForRoute(route.id);
    if (action === 'cart' && onAddRouteToCart) {
      onAddRouteToCart(shuttle);
    } else if (action === 'book' && onReserveRoute) {
      onReserveRoute(shuttle);
    } else if (onOpenTransports) {
      onOpenTransports();
    }
  };

  if (variant === 'compact') {
    return (
      <>
        <section
          aria-label="GABTOUR INTERNATIONAL"
          className="glass-card border border-emerald-500/35 dark:border-emerald-500/25 rounded-3xl p-4 sm:p-5 overflow-hidden"
        >
          <div className="flex flex-col md:flex-row gap-4 sm:gap-5 items-stretch">
            <button
              type="button"
              onClick={() => setPosterOpen(true)}
              className="relative w-full md:w-44 lg:w-48 aspect-[4/3] md:aspect-[3/4] rounded-2xl overflow-hidden bg-slate-900 shrink-0 group text-start"
            >
              <img
                src={GABTOUR_POSTER_IMAGE}
                alt="GABTOUR INTERNATIONAL — Visite Cocobeach"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <span className="absolute bottom-2 start-2.5 end-2.5 flex items-center justify-between text-[10.5px] font-bold text-amber-200">
                <span>{tr('Affiche officielle', 'Official flyer', 'الملصق الرسمي')}</span>
                <ZoomIn className="w-3.5 h-3.5 shrink-0" />
              </span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col justify-between gap-3.5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {GABTOUR_PARTNER_INFO.brandName} <span aria-hidden="true">·</span>{' '}
                  {pillars.join(' · ')}
                </p>
                <h3 className="font-serif-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                  {tagline}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {tr(
                    'Circuit découverte « Visite Cocobeach » et liaisons confort Libreville ↔ Ntoum ↔ Cocobeach en autocar Marcopolo.',
                    'Discovery "Visit Cocobeach" tour and comfortable Libreville ↔ Ntoum ↔ Cocobeach coach links.',
                    'جولة استكشافية إلى كوكوبيتش وخطوط نقل مريحة بين ليبرفيل ونتوم وكوكوبيتش.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-stone-200/80 dark:border-white/10">
                {GABTOUR_ROUTES.map((route) => (
                  <div
                    key={route.id}
                    className="flex sm:flex-col items-center sm:items-start justify-between gap-1 text-xs"
                  >
                    <span className="text-slate-600 dark:text-slate-400 font-medium truncate">
                      {route.label}
                    </span>
                    <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-black">
                      {route.priceFcfa.toLocaleString(locale)} FCFA
                    </strong>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <a
                    href={GABTOUR_PARTNER_INFO.phones[0].telHref}
                    className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-400 font-mono tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{GABTOUR_PARTNER_INFO.phones[0].display}</span>
                  </a>
                  <a
                    href={GABTOUR_PARTNER_INFO.whatsapp.waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-mono tabular-nums"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp {GABTOUR_PARTNER_INFO.whatsapp.display}</span>
                  </a>
                </div>

                {onOpenTransports && (
                  <button
                    type="button"
                    onClick={onOpenTransports}
                    className="min-h-[42px] px-4 py-2 copper-gradient text-slate-950 font-black text-xs rounded-xl inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
                  >
                    <span>{tr('Circuit Cocobeach & Tarifs', 'Cocobeach tour & fares', 'جولة كوكوبيتش والأسعار')}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {posterOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6"
            onClick={() => setPosterOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-950 border border-white/15 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setPosterOpen(false)}
                aria-label={tr('Fermer', 'Close', 'إغلاق')}
                className="absolute top-3 end-3 z-10 w-9 h-9 rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={GABTOUR_POSTER_IMAGE}
                alt="Affiche officielle GABTOUR INTERNATIONAL"
                className="w-full h-auto block"
              />
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <section
        aria-label="GABTOUR INTERNATIONAL — Circuit Cocobeach & Transport"
        className="glass-card border border-emerald-500/35 dark:border-emerald-500/25 rounded-3xl p-4 sm:p-6 space-y-5"
      >
        {/* Top Hero Band */}
        <div className="flex flex-col lg:flex-row gap-5 items-stretch">
          <button
            type="button"
            onClick={() => setPosterOpen(true)}
            className="relative w-full lg:w-64 aspect-[3/4] max-h-[380px] rounded-2xl overflow-hidden bg-slate-900 shrink-0 group text-start"
          >
            <img
              src={GABTOUR_POSTER_IMAGE}
              alt="GABTOUR INTERNATIONAL — Visite Cocobeach"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs font-bold text-amber-200">
              <span>{tr('Agrandir l’affiche', 'View full poster', 'تكبير الملصق')}</span>
              <ZoomIn className="w-4 h-4 shrink-0" />
            </div>
          </button>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {GABTOUR_PARTNER_INFO.brandName} <span aria-hidden="true">·</span>{' '}
                {pillars.join(' · ')}
              </p>
              <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                {tagline}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {motto}
              </p>
            </div>

            {/* Routes & Official Fares */}
            <div className="space-y-2 pt-2 border-t border-stone-200/80 dark:border-white/10">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Bus className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{tr('Nos dessertes & tarifs officiels', 'Official routes & fares', 'خطوطنا وأسعارنا الرسمية')}</span>
              </div>

              <div className="divide-y divide-stone-200/80 dark:divide-white/10">
                {GABTOUR_ROUTES.map((route) => {
                  const highlight =
                    lang === 'en'
                      ? route.highlightEn
                      : lang === 'ar'
                      ? route.highlightAr
                      : route.highlightFr;
                  return (
                    <div
                      key={route.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-sm font-bold text-slate-900 dark:text-white">
                            {route.label}
                          </strong>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {route.departureTime} · {route.estimatedDuration}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          {highlight}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <span className="font-mono font-black text-sm sm:text-base text-amber-700 dark:text-amber-400 tabular-nums me-1">
                          {route.priceFcfa.toLocaleString(locale)} FCFA
                        </span>
                        {onAddRouteToCart && (
                          <button
                            type="button"
                            onClick={() => handleBookRoute(route, 'cart')}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-amber-500/50 inline-flex items-center gap-1.5 transition"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{tr('Panier', 'Cart', 'السلة')}</span>
                          </button>
                        )}
                        {onReserveRoute && (
                          <button
                            type="button"
                            onClick={() => handleBookRoute(route, 'book')}
                            className="min-h-[40px] px-3.5 py-1.5 copper-gradient text-slate-950 font-black text-xs rounded-xl active:scale-95 transition whitespace-nowrap"
                          >
                            {tr('Réserver', 'Book', 'احجز')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Direct Booking Contacts */}
            <div className="pt-2 border-t border-stone-200/80 dark:border-white/10 flex flex-wrap items-center gap-2.5">
              {GABTOUR_PARTNER_INFO.phones.map((ph) => (
                <a
                  key={ph.telHref}
                  href={ph.telHref}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-white/8 border border-stone-200/80 dark:border-white/12 text-xs font-mono font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5 hover:border-emerald-500/50 transition tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{ph.display}</span>
                </a>
              ))}
              <a
                href={GABTOUR_PARTNER_INFO.whatsapp.waHref}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition tabular-nums"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp : {GABTOUR_PARTNER_INFO.whatsapp.display}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Circuit de visite Cocobeach Timeline */}
        <div className="pt-4 border-t border-stone-200/80 dark:border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h4 className="font-serif-display font-bold text-base text-slate-900 dark:text-white">
                {tr(
                  'Circuit de visite Cocobeach (aller-retour journée)',
                  'Cocobeach Sightseeing Tour (full-day round trip)',
                  'برنامج جولة كوكوبيتش (ذهاب وإياب)'
                )}
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              {GABTOUR_PARTNER_INFO.vehicleLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {GABTOUR_COCOBEACH_CIRCUIT.map((step, idx) => {
              const title = lang === 'en' ? step.titleEn : lang === 'ar' ? step.titleAr : step.titleFr;
              const detail = lang === 'en' ? step.detailEn : lang === 'ar' ? step.detailAr : step.detailFr;
              return (
                <div
                  key={step.id}
                  className="rounded-2xl bg-stone-50/90 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{step.time}</span>
                    <span aria-hidden="true">·</span>
                    <span>0{idx + 1}</span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                    {title}
                  </h5>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Services + Multi-Generation Comfort + Steward Welcome */}
        <div className="pt-4 border-t border-stone-200/80 dark:border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{tr('Nos services', 'Our services', 'خدماتنا')}</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {GABTOUR_PARTNER_INFO.services.map((svc) => (
                <li key={svc.id} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{lang === 'en' ? svc.en : lang === 'ar' ? svc.ar : svc.fr}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                {tr(
                  'Le confort pour toutes les générations',
                  'Comfort for every generation',
                  'راحة لجميع الأجيال'
                )}
              </span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-stone-50/90 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? GABTOUR_PARTNER_INFO.generations.youth.titleEn
                      : lang === 'ar'
                      ? GABTOUR_PARTNER_INFO.generations.youth.titleAr
                      : GABTOUR_PARTNER_INFO.generations.youth.titleFr}
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {lang === 'en'
                    ? GABTOUR_PARTNER_INFO.generations.youth.descEn
                    : lang === 'ar'
                    ? GABTOUR_PARTNER_INFO.generations.youth.descAr
                    : GABTOUR_PARTNER_INFO.generations.youth.descFr}
                </p>
              </div>
              <div className="rounded-xl bg-stone-50/90 dark:bg-white/5 border border-stone-200/80 dark:border-white/10 p-3 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? GABTOUR_PARTNER_INFO.generations.seniors.titleEn
                      : lang === 'ar'
                      ? GABTOUR_PARTNER_INFO.generations.seniors.titleAr
                      : GABTOUR_PARTNER_INFO.generations.seniors.titleFr}
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {lang === 'en'
                    ? GABTOUR_PARTNER_INFO.generations.seniors.descEn
                    : lang === 'ar'
                    ? GABTOUR_PARTNER_INFO.generations.seniors.descAr
                    : GABTOUR_PARTNER_INFO.generations.seniors.descFr}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
              {tr(
                `À bord, ${GABTOUR_PARTNER_INFO.stewardName}, alias « ${GABTOUR_PARTNER_INFO.stewardAlias} », votre steward, et toute l’équipe GABTOUR vous souhaitent la bienvenue.`,
                `On board, ${GABTOUR_PARTNER_INFO.stewardName}, known as "${GABTOUR_PARTNER_INFO.stewardAlias}", your steward, and the entire GABTOUR team welcome you.`,
                `على متن الحافلة، يرحب بكم المضيف ${GABTOUR_PARTNER_INFO.stewardName} وفريق GABTOUR بالكامل.`
              )}
            </p>
          </div>
        </div>
      </section>

      {posterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6"
          onClick={() => setPosterOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-950 border border-white/15 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPosterOpen(false)}
              aria-label={tr('Fermer', 'Close', 'إغلاق')}
              className="absolute top-3 end-3 z-10 w-9 h-9 rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={GABTOUR_POSTER_IMAGE}
              alt="Affiche officielle GABTOUR INTERNATIONAL"
              className="w-full h-auto block"
            />
          </div>
        </div>
      )}
    </>
  );
};
