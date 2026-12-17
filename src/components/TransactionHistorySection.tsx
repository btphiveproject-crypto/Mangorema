/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ReceiptText,
  Search,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  QrCode,
  ShoppingBag,
  Compass,
  Bus,
  Tent,
  UserCheck,
  CreditCard,
  Smartphone,
  Wallet,
  X,
  Filter,
} from 'lucide-react';
import {
  Booking,
  MarketplaceOrder,
  PaymentMethodType,
  PaymentStatus,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { OrderTrackingStepper } from './OrderTrackingStepper';

export type TransactionCategory =
  | 'expedition'
  | 'product'
  | 'rental'
  | 'shuttle'
  | 'guide'
  | 'accommodation'
  | 'multi';

export interface TransactionLineItem {
  title: string;
  subtitle?: string;
  quantity: number;
  unitAmount: number;
  totalAmount: number;
  depositAmount?: number;
}

export interface TransactionRecord {
  id: string;
  source: 'order' | 'booking';
  refNumber: string;
  category: TransactionCategory;
  title: string;
  subtitle: string;
  amount: number;
  subtotal: number;
  deliveryFee: number;
  depositTotal: number;
  paymentMethod: PaymentMethodType;
  payerLabel: string;
  paymentStatus: PaymentStatus;
  ticketUsed?: boolean;
  fulfillmentStatus?: string;
  timestamp: string;
  sortTimeMs: number;
  receiptHash: string;
  locationLabel?: string;
  refundReason?: string;
  refundedAtLabel?: string;
  items: TransactionLineItem[];
  order?: MarketplaceOrder;
  booking?: Booking;
}

function parseTimestampFallbackMs(raw?: string): number {
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) return parsed;
  // Support French short months like "07 Nov 2026, 14:32"
  const normalized = raw
    .replace(/\bjanv\.?/i, 'Jan')
    .replace(/\bfévr\.?/i, 'Feb')
    .replace(/\bmars\b/i, 'Mar')
    .replace(/\bavr\.?/i, 'Apr')
    .replace(/\bmai\b/i, 'May')
    .replace(/\bjuin\b/i, 'Jun')
    .replace(/\bjuil\.?/i, 'Jul')
    .replace(/\baoût\b/i, 'Aug')
    .replace(/\bsept\.?/i, 'Sep')
    .replace(/\boct\.?/i, 'Oct')
    .replace(/\bnov\.?/i, 'Nov')
    .replace(/\bdéc\.?/i, 'Dec');
  const retry = Date.parse(normalized);
  return Number.isNaN(retry) ? 0 : retry;
}

function classifyBookingCategory(b: Booking): TransactionCategory {
  const seed = b.qrCodeSeed || '';
  const title = b.eventTitle || '';
  if (seed.startsWith('MANGOREMA-EXPERT:') || title.startsWith('Guide :')) {
    return 'guide';
  }
  if (seed.startsWith('MANGOREMA-RENTAL:') || title.startsWith('Location :')) {
    return 'rental';
  }
  if (seed.startsWith('MANGOREMA-SHUTTLE:') || title.startsWith('Navette') || title.startsWith('Shuttle')) {
    return 'shuttle';
  }
  return 'expedition';
}

function classifyOrderCategory(ord: MarketplaceOrder): TransactionCategory {
  const kinds = Array.from(new Set(ord.items.map((it) => it.kind)));
  if (kinds.length > 1) return 'multi';
  const only = kinds[0];
  if (only === 'product') return 'product';
  if (only === 'rental') return 'rental';
  if (only === 'shuttle') return 'shuttle';
  if (only === 'accommodation') return 'accommodation';
  return 'expedition';
}

export function buildUnifiedTransactions(
  bookings: Booking[],
  marketplaceOrders: MarketplaceOrder[]
): TransactionRecord[] {
  const records: TransactionRecord[] = [];
  const seenRefs = new Set<string>();

  for (const ord of marketplaceOrders) {
    const refKey = ord.refNumber || ord.id;
    if (seenRefs.has(refKey)) continue;
    seenRefs.add(refKey);

    const lineItems: TransactionLineItem[] = ord.items.map((item) => {
      const days =
        item.kind === 'rental' || item.kind === 'accommodation'
          ? Math.max(1, item.rentalDays || item.meta?.nights || 1)
          : 1;
      const lineTotal = item.unitPrice * days * Math.max(1, item.quantity);
      const depositAmt = (item.depositUnitAmount || 0) * Math.max(1, item.quantity);
      return {
        title: item.title,
        subtitle:
          item.kind === 'rental'
            ? `${days}j · ${item.subtitle}`
            : item.kind === 'accommodation'
            ? `${days} nuit${days > 1 ? 's' : ''} · ${item.subtitle}`
            : item.subtitle,
        quantity: item.quantity,
        unitAmount: item.unitPrice,
        totalAmount: lineTotal,
        depositAmount: depositAmt > 0 ? depositAmt : undefined,
      };
    });

    const summaryTitle =
      ord.items.length === 1
        ? ord.items[0].title
        : ord.items.map((i) => `${i.quantity}× ${i.title}`).join(' · ') || 'Commande MANGOREMA';

    records.push({
      id: `tx-ord-${ord.id}`,
      source: 'order',
      refNumber: ord.refNumber,
      category: classifyOrderCategory(ord),
      title: summaryTitle,
      subtitle: ord.deliveryZoneLabel || ord.deliveryAddress || ord.timestamp,
      amount: ord.grandTotalCharged,
      subtotal: ord.itemsSubtotal,
      deliveryFee: ord.deliveryFee,
      depositTotal: ord.depositTotal,
      paymentMethod: ord.paymentMethod,
      payerLabel: ord.payerLabel,
      paymentStatus: ord.paymentStatus,
      fulfillmentStatus: ord.fulfillmentStatus,
      timestamp: ord.timestamp,
      sortTimeMs: ord.createdAtMs || parseTimestampFallbackMs(ord.timestamp),
      receiptHash: ord.receiptHash,
      locationLabel: ord.deliveryAddress || ord.deliveryZoneLabel,
      refundReason: ord.refundReason,
      refundedAtLabel: ord.refundedAtLabel,
      items: lineItems,
      order: ord,
    });
  }

  for (const bk of bookings) {
    const refKey = bk.refNumber || bk.id;
    if (seenRefs.has(refKey)) continue;
    seenRefs.add(refKey);

    const options: string[] = [];
    if (bk.shuttleIncluded) options.push(bk.shuttleDetail || 'Navette A/R');
    if (bk.tentIncluded) options.push('Tente bivouac');
    if (bk.guideIncluded) options.push('Écoguide ANPN');

    records.push({
      id: `tx-bk-${bk.id}`,
      source: 'booking',
      refNumber: bk.refNumber,
      category: classifyBookingCategory(bk),
      title: bk.eventTitle,
      subtitle: `${bk.eventDate} · ${bk.location}`,
      amount: bk.totalAmount,
      subtotal: bk.totalAmount,
      deliveryFee: 0,
      depositTotal: 0,
      paymentMethod: bk.paymentMethod,
      payerLabel: bk.payerPhone,
      paymentStatus: 'CONFIRMED',
      ticketUsed: bk.status === 'USED',
      timestamp: bk.timestamp,
      sortTimeMs: bk.createdAtMs || parseTimestampFallbackMs(bk.timestamp),
      receiptHash: bk.qrCodeSeed,
      locationLabel: bk.location,
      items: [
        {
          title: bk.eventTitle,
          subtitle: options.length > 0 ? options.join(' · ') : bk.location,
          quantity: 1,
          unitAmount: bk.totalAmount,
          totalAmount: bk.totalAmount,
        },
      ],
      booking: bk,
    });
  }

  return records.sort((a, b) => b.sortTimeMs - a.sortTimeMs);
}

interface TransactionHistorySectionProps {
  bookings: Booking[];
  marketplaceOrders: MarketplaceOrder[];
  onConfirmPendingOrder?: (order: MarketplaceOrder) => Promise<void>;
  onRefundOrder?: (order: MarketplaceOrder, reason: string) => Promise<void>;
  onInspectBooking?: (booking: Booking) => void;
}

export const TransactionHistorySection: React.FC<TransactionHistorySectionProps> = ({
  bookings,
  marketplaceOrders,
  onConfirmPendingOrder,
  onRefundOrder,
  onInspectBooking,
}) => {
  const { locale, tr } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | PaymentMethodType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TransactionCategory>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const allTransactions = useMemo(
    () => buildUnifiedTransactions(bookings, marketplaceOrders),
    [bookings, marketplaceOrders]
  );

  const metrics = useMemo(() => {
    let totalPaid = 0;
    let confirmedCount = 0;
    let pendingCount = 0;
    let refundedAmount = 0;
    let refundedCount = 0;

    for (const tx of allTransactions) {
      if (tx.paymentStatus === 'CONFIRMED') {
        totalPaid += tx.amount;
        confirmedCount += 1;
      } else if (tx.paymentStatus === 'PENDING') {
        pendingCount += 1;
      } else if (tx.paymentStatus === 'REFUNDED') {
        refundedAmount += tx.amount;
        refundedCount += 1;
      }
    }

    return {
      totalPaid,
      confirmedCount,
      pendingCount,
      refundedAmount,
      refundedCount,
    };
  }, [allTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.paymentStatus !== statusFilter) return false;
      if (methodFilter !== 'ALL' && tx.paymentMethod !== methodFilter) return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tx.refNumber.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        tx.subtitle.toLowerCase().includes(q) ||
        tx.payerLabel.toLowerCase().includes(q) ||
        tx.receiptHash.toLowerCase().includes(q) ||
        (tx.locationLabel && tx.locationLabel.toLowerCase().includes(q))
      );
    });
  }, [allTransactions, searchQuery, statusFilter, methodFilter, categoryFilter]);

  const getMethodLabel = (method: PaymentMethodType) => {
    switch (method) {
      case 'AIRTEL':
        return 'Airtel Money';
      case 'MOOV':
        return 'Moov Money';
      case 'GHETTOPAY':
        return 'GhettoPay';
      case 'CARD':
        return tr('Carte bancaire', 'Bank card', 'بطاقة بنكية');
    }
  };

  const getCategoryMeta = (cat: TransactionCategory) => {
    switch (cat) {
      case 'product':
        return {
          label: tr('Boutique', 'Shop', 'المتجر'),
          icon: ShoppingBag,
          colorClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        };
      case 'rental':
        return {
          label: tr('Location', 'Rental', 'تأجير'),
          icon: Tent,
          colorClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
        };
      case 'shuttle':
        return {
          label: tr('Navette', 'Shuttle', 'حافلة'),
          icon: Bus,
          colorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        };
      case 'guide':
        return {
          label: tr('Guide ANPN', 'ANPN Guide', 'مرشد ANPN'),
          icon: UserCheck,
          colorClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
        };
      case 'accommodation':
        return {
          label: tr('Hébergement', 'Lodging', 'إقامة'),
          icon: Compass,
          colorClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
        };
      case 'multi':
        return {
          label: tr('Multi-services', 'Multi-service', 'متعدد الخدمات'),
          icon: Wallet,
          colorClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
        };
      default:
        return {
          label: tr('Expédition', 'Expedition', 'رحلة'),
          icon: Compass,
          colorClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        };
    }
  };

  const getStatusBadge = (tx: TransactionRecord) => {
    if (tx.paymentStatus === 'CONFIRMED') {
      return {
        label: tx.ticketUsed
          ? tr('Payé · Utilisé', 'Paid · Used', 'مدفوع · مستخدم')
          : tr('Confirmé', 'Confirmed', 'مؤكد'),
        icon: CheckCircle2,
        classes: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      };
    }
    if (tx.paymentStatus === 'PENDING') {
      return {
        label: tr('En attente USSD', 'Pending USSD', 'قيد الانتظار'),
        icon: Clock,
        classes: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
      };
    }
    if (tx.paymentStatus === 'REFUNDED') {
      return {
        label: tr('Remboursé', 'Refunded', 'مسترد'),
        icon: RotateCcw,
        classes: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      };
    }
    return {
      label: tr('Échoué', 'Failed', 'فشل'),
      icon: AlertCircle,
      classes: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    };
  };

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) return;
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const headers = [
      tr('Référence', 'Reference', 'المرجع'),
      tr('Date', 'Date', 'التاريخ'),
      tr('Catégorie', 'Category', 'الفئة'),
      tr('Libellé', 'Description', 'الوصف'),
      tr('Méthode', 'Method', 'الطريقة'),
      tr('Compte / Tél.', 'Payer', 'الحساب / الهاتف'),
      tr('Statut', 'Status', 'الحالة'),
      tr('Montant (FCFA)', 'Amount (FCFA)', 'المبلغ (FCFA)'),
    ];

    const rows = filteredTransactions.map((tx) => [
      tx.refNumber,
      tx.timestamp,
      getCategoryMeta(tx.category).label,
      tx.title,
      getMethodLabel(tx.paymentMethod),
      tx.payerLabel,
      getStatusBadge(tx).label,
      tx.amount,
    ]);

    const csv = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MANGOREMA_Transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'ALL' ||
    methodFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setMethodFilter('ALL');
    setCategoryFilter('ALL');
  };

  return (
    <div className="space-y-4">
      {/* Header & CSV Export */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl copper-gradient text-slate-950 flex items-center justify-center shadow-sm shrink-0">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                {tr('Historique des transactions', 'Transaction History', 'سجل المعاملات')}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {tr(
                  'Tous vos paiements Mobile Money, billets, locations et achats boutique.',
                  'All your Mobile Money payments, passes, rentals, and shop orders.',
                  'جميع مدفوعات Mobile Money والتذاكر والتأجير ومشتريات المتجر.'
                )}
              </p>
            </div>
          </div>

          {filteredTransactions.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="min-h-[38px] px-3 py-1.5 rounded-xl glass-surface hover:border-amber-500/50 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 transition shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{tr('Exporter CSV', 'Export CSV', 'تصدير CSV')}</span>
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="glass-surface rounded-2xl p-3 border border-amber-500/25">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {tr('Total payé (confirmé)', 'Total paid (confirmed)', 'إجمالي المدفوع (مؤكد)')}
            </span>
            <strong className="text-lg font-black font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-0.5 block">
              {metrics.totalPaid.toLocaleString(locale)} FCFA
            </strong>
          </div>

          <div className="glass-surface rounded-2xl p-3 border border-emerald-500/25">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {tr('Paiements validés', 'Confirmed payments', 'مدفوعات مؤكدة')}
            </span>
            <strong className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5 block">
              {metrics.confirmedCount} {tr('opérations', 'transactions', 'معاملة')}
            </strong>
          </div>

          <div className="glass-surface rounded-2xl p-3 border border-slate-300/60 dark:border-white/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              {tr('En attente / Remboursés', 'Pending / Refunded', 'معلقة / مستردة')}
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <strong className="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums">
                {metrics.pendingCount + metrics.refundedCount}
              </strong>
              {metrics.refundedAmount > 0 && (
                <span className="text-[11px] font-mono text-rose-600 dark:text-rose-400">
                  ({metrics.refundedAmount.toLocaleString(locale)} F {tr('remb.', 'ref.', 'مسترد')})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'Rechercher par réf., article, parc ou n° téléphone...',
                  'Search by ref, item, park, or phone...',
                  'ابحث بالمرجع أو المنتج أو المحمية أو الهاتف...'
                )}
                className="w-full min-h-[40px] ps-9 pe-8 rounded-xl glass-surface text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={tr('Effacer la recherche', 'Clear search', 'مسح البحث')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="sm:col-span-3">
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as 'ALL' | PaymentMethodType)}
                aria-label={tr('Filtrer par moyen de paiement', 'Filter by payment method', 'تصفية حسب وسيلة الدفع')}
                className="w-full min-h-[40px] px-3 rounded-xl glass-surface text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="ALL" className="bg-white dark:bg-slate-900">
                  {tr('Toutes méthodes', 'All methods', 'كل الوسائل')}
                </option>
                <option value="AIRTEL" className="bg-white dark:bg-slate-900">Airtel Money</option>
                <option value="MOOV" className="bg-white dark:bg-slate-900">Moov Money</option>
                <option value="GHETTOPAY" className="bg-white dark:bg-slate-900">GhettoPay</option>
                <option value="CARD" className="bg-white dark:bg-slate-900">
                  {tr('Carte bancaire', 'Bank card', 'بطاقة بنكية')}
                </option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | TransactionCategory)}
                aria-label={tr('Filtrer par catégorie', 'Filter by category', 'تصفية حسب الفئة')}
                className="w-full min-h-[40px] px-3 rounded-xl glass-surface text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="ALL" className="bg-white dark:bg-slate-900">
                  {tr('Toutes catégories', 'All categories', 'كل الفئات')}
                </option>
                <option value="expedition" className="bg-white dark:bg-slate-900">
                  {tr('Expéditions', 'Expeditions', 'الرحلات')}
                </option>
                <option value="product" className="bg-white dark:bg-slate-900">
                  {tr('Boutique', 'Shop', 'المتجر')}
                </option>
                <option value="rental" className="bg-white dark:bg-slate-900">
                  {tr('Locations', 'Rentals', 'التأجير')}
                </option>
                <option value="shuttle" className="bg-white dark:bg-slate-900">
                  {tr('Navettes', 'Shuttles', 'الحافلات')}
                </option>
                <option value="guide" className="bg-white dark:bg-slate-900">
                  {tr('Guides ANPN', 'ANPN Guides', 'المرشدون')}
                </option>
                <option value="accommodation" className="bg-white dark:bg-slate-900">
                  {tr('Hébergements', 'Lodging', 'الإقامة')}
                </option>
                <option value="multi" className="bg-white dark:bg-slate-900">
                  {tr('Multi-services', 'Multi-service', 'متعدد الخدمات')}
                </option>
              </select>
            </div>
          </div>

          {/* Status Segmented Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: tr('Tous', 'All', 'الكل'), count: allTransactions.length },
                  { id: 'CONFIRMED', label: tr('Confirmés', 'Confirmed', 'مؤكدة'), count: metrics.confirmedCount },
                  { id: 'PENDING', label: tr('En attente', 'Pending', 'معلقة'), count: metrics.pendingCount },
                  { id: 'REFUNDED', label: tr('Remboursés', 'Refunded', 'مستردة'), count: metrics.refundedCount },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                      active
                        ? 'copper-gradient text-slate-950 border-amber-400 shadow-xs'
                        : 'glass-surface text-slate-700 dark:text-slate-200 border-white/40 dark:border-white/10 hover:border-amber-500/40'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[10px] opacity-80 tabular-nums">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                <Filter className="w-3 h-3" />
                <span>{tr('Réinitialiser', 'Reset filters', 'إعادة تعيين')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-2.5">
          <ReceiptText className="w-9 h-9 text-slate-400 dark:text-slate-500 mx-auto" />
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">
            {allTransactions.length === 0
              ? tr('Aucune transaction enregistrée', 'No transactions yet', 'لا توجد معاملات مسجلة بعد')
              : tr('Aucun paiement ne correspond aux filtres', 'No payments match your filters', 'لا توجد مدفوعات تطابق التصفية')}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {allTransactions.length === 0
              ? tr(
                  'Vos futurs paiements d’expéditions, navettes, locations et achats boutique apparaîtront ici avec leur reçu détaillé.',
                  'Your expedition, shuttle, gear rental, and shop payments will appear here with itemized receipts.',
                  'ستظهر هنا مدفوعاتك المستقبلية للرحلات والحافلات والتأجير والمتجر مع الإيصالات التفصيلية.'
                )
              : tr(
                  'Modifiez ou réinitialisez vos critères de recherche pour afficher vos paiements passés.',
                  'Adjust or reset your search filters to view past payments.',
                  'عدّل أو أعد تعيين خيارات البحث لعرض المدفوعات السابقة.'
                )}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-xl copper-gradient text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
            >
              <span>{tr('Afficher toutes les transactions', 'Show all transactions', 'عرض كل المعاملات')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTransactions.map((tx) => {
            const catMeta = getCategoryMeta(tx.category);
            const CatIcon = catMeta.icon;
            const statusMeta = getStatusBadge(tx);
            const StatusIcon = statusMeta.icon;
            const isExpanded = expandedId === tx.id;

            return (
              <div
                key={tx.id}
                className="glass-card rounded-2xl p-3.5 sm:p-4 space-y-3 transition border border-white/50 dark:border-white/10 hover:border-amber-500/35"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${catMeta.colorClass}`}
                    >
                      <CatIcon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          {tx.refNumber}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-200">
                          {catMeta.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusMeta.classes}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>

                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">
                        {tx.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>{tx.timestamp}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          {tx.paymentMethod === 'CARD' ? (
                            <CreditCard className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <Smartphone className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          )}
                          <span>{getMethodLabel(tx.paymentMethod)}</span>
                          {tx.payerLabel && (
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              · {tx.payerLabel}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-end shrink-0 space-y-1">
                    <strong
                      className={`font-mono text-sm sm:text-base font-black tabular-nums block ${
                        tx.paymentStatus === 'REFUNDED'
                          ? 'text-rose-600 dark:text-rose-400 line-through'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {tx.amount.toLocaleString(locale)} F
                    </strong>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                      className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 inline-flex items-center gap-1"
                    >
                      <span>
                        {isExpanded
                          ? tr('Masquer reçu', 'Hide receipt', 'إخفاء الإيصال')
                          : tr('Détails reçu', 'Receipt details', 'تفاصيل الإيصال')}
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {tx.source === 'order' && tx.fulfillmentStatus && (
                  <OrderTrackingStepper status={tx.fulfillmentStatus} />
                )}

                {/* Expanded Receipt Details */}
                {isExpanded && (
                  <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-3 text-xs animate-in fade-in">
                    {/* Itemized Breakdown */}
                    <div className="glass-surface rounded-2xl p-3 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {tr('Détail des prestations & articles', 'Itemized breakdown', 'تفاصيل العناصر والخدمات')}
                      </span>
                      <div className="space-y-1.5">
                        {tx.items.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-100 block">
                                {item.quantity > 1 ? `${item.quantity}× ` : ''}
                                {item.title}
                              </span>
                              {item.subtitle && (
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                                  {item.subtitle}
                                </span>
                              )}
                            </div>
                            <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0 tabular-nums">
                              {item.totalAmount.toLocaleString(locale)} F
                            </span>
                          </div>
                        ))}
                      </div>

                      {(tx.deliveryFee > 0 || tx.depositTotal > 0) && (
                        <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 space-y-1 text-[11px]">
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>{tr('Sous-total', 'Subtotal', 'المجموع الفرعي')}</span>
                            <span className="font-mono tabular-nums">{tx.subtotal.toLocaleString(locale)} F</span>
                          </div>
                          {tx.deliveryFee > 0 && (
                            <div className="flex justify-between text-slate-600 dark:text-slate-300">
                              <span>{tr('Frais de livraison', 'Delivery fee', 'رسوم التوصيل')}</span>
                              <span className="font-mono tabular-nums">{tx.deliveryFee.toLocaleString(locale)} F</span>
                            </div>
                          )}
                          {tx.depositTotal > 0 && (
                            <div className="flex justify-between text-amber-700 dark:text-amber-300 font-semibold">
                              <span>{tr('Caution matériel (bloquée)', 'Equipment deposit (held)', 'تأمين المعدات')}</span>
                              <span className="font-mono tabular-nums">{tx.depositTotal.toLocaleString(locale)} F</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex justify-between font-black text-slate-900 dark:text-white">
                        <span>{tr('Total facturé', 'Total charged', 'الإجمالي المدفوع')}</span>
                        <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                          {tx.amount.toLocaleString(locale)} FCFA
                        </span>
                      </div>
                    </div>

                    {/* Metadata & Hash */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="space-y-0.5 min-w-0">
                        {tx.locationLabel && (
                          <p className="truncate">
                            <strong className="text-slate-700 dark:text-slate-300">
                              {tr('Lieu / Livraison :', 'Location / Delivery:', 'الموقع / التوصيل:')}
                            </strong>{' '}
                            {tx.locationLabel}
                          </p>
                        )}
                        {tx.fulfillmentStatus && (
                          <p>
                            <strong className="text-slate-700 dark:text-slate-300">
                              {tr('Statut logistique :', 'Fulfillment:', 'حالة التجهيز:')}
                            </strong>{' '}
                            <span className="font-mono">{tx.fulfillmentStatus}</span>
                          </p>
                        )}
                        <p className="font-mono text-[10px] truncate">
                          {tr('Empreinte reçu :', 'Receipt hash:', 'رمز الإيصال:')} {tx.receiptHash}
                        </p>
                      </div>
                    </div>

                    {tx.paymentStatus === 'REFUNDED' && (tx.refundReason || tx.refundedAtLabel) && (
                      <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-[11px] text-rose-800 dark:text-rose-300">
                        <strong>{tr('Remboursement :', 'Refund:', 'الاسترداد:')}</strong>{' '}
                        {tx.refundReason || tr('Annulé par le client', 'Cancelled by customer', 'تم الإلغاء من العميل')}
                        {tx.refundedAtLabel ? ` · ${tx.refundedAtLabel}` : ''}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {tx.booking && onInspectBooking && (
                        <button
                          type="button"
                          onClick={() => onInspectBooking(tx.booking!)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl glass-surface hover:border-amber-500/50 text-[11px] font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 transition"
                        >
                          <QrCode className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>{tr('Voir le billet QR', 'View QR Pass', 'عرض تذكرة QR')}</span>
                        </button>
                      )}

                      {tx.order && tx.paymentStatus === 'PENDING' && onConfirmPendingOrder && (
                        <button
                          type="button"
                          disabled={busyOrderId === tx.order.id}
                          onClick={async () => {
                            if (!tx.order) return;
                            setBusyOrderId(tx.order.id);
                            try {
                              await onConfirmPendingOrder(tx.order);
                            } finally {
                              setBusyOrderId(null);
                            }
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl copper-gradient text-slate-950 text-[11px] font-black flex items-center gap-1.5 transition disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{tr('Confirmer USSD', 'Confirm USSD', 'تأكيد USSD')}</span>
                        </button>
                      )}

                      {tx.order && tx.paymentStatus !== 'REFUNDED' && onRefundOrder && (
                        <button
                          type="button"
                          disabled={busyOrderId === tx.order.id}
                          onClick={async () => {
                            if (!tx.order) return;
                            setBusyOrderId(tx.order.id);
                            try {
                              await onRefundOrder(
                                tx.order,
                                tr(
                                  'Annulation client depuis Historique des transactions',
                                  'Customer cancellation from Transaction History',
                                  'إلغاء العميل من سجل المعاملات'
                                )
                              );
                            } finally {
                              setBusyOrderId(null);
                            }
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl glass-surface text-rose-700 dark:text-rose-400 hover:border-rose-500/40 text-[11px] font-bold flex items-center gap-1.5 transition disabled:opacity-60"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{tr('Demander remboursement', 'Request refund', 'طلب استرداد')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
