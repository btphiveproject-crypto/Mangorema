/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Package,
  Truck,
  Sparkles,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export type OrderStageResolution =
  | { kind: 'ACTIVE'; stepIndex: 0 | 1 | 2 | 3 | 4 }
  | { kind: 'TERMINAL'; status: 'REFUNDED' | 'CANCELLED' };

export function resolveFulfillmentStageIndex(status?: string): OrderStageResolution {
  const normalized = (status || 'PENDING_VENDOR').toUpperCase();
  if (normalized === 'REFUNDED') return { kind: 'TERMINAL', status: 'REFUNDED' };
  if (normalized === 'CANCELLED') return { kind: 'TERMINAL', status: 'CANCELLED' };
  if (normalized === 'COMPLETED') return { kind: 'ACTIVE', stepIndex: 4 };
  if (normalized === 'READY_PICKUP' || normalized === 'IN_DELIVERY') {
    return { kind: 'ACTIVE', stepIndex: 3 };
  }
  if (normalized === 'PREPARING') return { kind: 'ACTIVE', stepIndex: 2 };
  if (normalized === 'CONFIRMED') return { kind: 'ACTIVE', stepIndex: 1 };
  return { kind: 'ACTIVE', stepIndex: 0 };
}

interface OrderTrackingStepperProps {
  status?: string;
}

export const OrderTrackingStepper: React.FC<OrderTrackingStepperProps> = ({ status }) => {
  const { tr } = useLanguage();
  const resolution = resolveFulfillmentStageIndex(status);

  if (resolution.kind === 'TERMINAL') {
    const isRefund = resolution.status === 'REFUNDED';
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-rose-800 dark:text-rose-300">
        {isRefund ? (
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <XCircle className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>
          {isRefund
            ? tr('Commande remboursée · Suivi clôturé', 'Order refunded · Tracking closed', 'تم استرداد الطلب · إغلاق التتبع')
            : tr('Commande annulée · Suivi clôturé', 'Order cancelled · Tracking closed', 'تم إلغاء الطلب · إغلاق التتبع')}
        </span>
      </div>
    );
  }

  const normalized = (status || 'PENDING_VENDOR').toUpperCase();
  const isDelivery = normalized === 'IN_DELIVERY';

  const steps = [
    {
      label: tr('Reçue', 'Received', 'مستلم'),
      icon: ClipboardCheck,
    },
    {
      label: tr('Confirmée', 'Confirmed', 'مؤكد'),
      icon: CheckCircle2,
    },
    {
      label: tr('Préparation', 'Preparing', 'تجهيز'),
      icon: Package,
    },
    {
      label: isDelivery
        ? tr('En livraison', 'In delivery', 'قيد التوصيل')
        : tr('Prête / En route', 'Ready / En route', 'جاهز / في الطريق'),
      icon: Truck,
    },
    {
      label: tr('Livrée', 'Delivered', 'تم التسليم'),
      icon: Sparkles,
    },
  ];

  const currentIdx = resolution.stepIndex;

  return (
    <div
      className="rounded-2xl border border-stone-200/80 dark:border-white/10 bg-stone-50/70 dark:bg-slate-950/60 px-3 py-2.5 space-y-2"
      aria-label={tr('Suivi de livraison', 'Delivery tracking', 'تتبع التوصيل')}
    >
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <span className="font-bold text-slate-700 dark:text-slate-300">
          {tr('Suivi commande', 'Order tracking', 'تتبع الطلب')}
        </span>
        <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
          {tr(`Étape ${currentIdx + 1}/5`, `Step ${currentIdx + 1}/5`, `المرحلة ${currentIdx + 1}/5`)}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={step.label} className="flex flex-col items-center text-center gap-1 min-w-0">
              <div className="w-full flex items-center">
                <div
                  className={`h-1 flex-1 rounded-full ${
                    idx === 0
                      ? 'bg-transparent'
                      : idx <= currentIdx
                      ? 'bg-emerald-500'
                      : 'bg-stone-200 dark:bg-slate-800'
                  }`}
                />
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition ${
                    isCurrent
                      ? 'copper-gradient text-slate-950 border-amber-400 shadow-xs'
                      : isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-stone-200 dark:border-white/10'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                </div>
                <div
                  className={`h-1 flex-1 rounded-full ${
                    idx === steps.length - 1
                      ? 'bg-transparent'
                      : idx < currentIdx
                      ? 'bg-emerald-500'
                      : 'bg-stone-200 dark:bg-slate-800'
                  }`}
                />
              </div>
              <span
                className={`text-[9.5px] leading-tight truncate max-w-full ${
                  isCurrent
                    ? 'font-bold text-amber-800 dark:text-amber-300'
                    : isCompleted
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-500'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
