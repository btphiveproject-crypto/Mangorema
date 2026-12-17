/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { OfflineMapPackage, OfflineParkMapData } from '../types';
import {
  OFFLINE_MAP_PACKAGES,
  getDownloadedMapIds,
  getStoredOfflineMaps,
  downloadMapPackage,
  downloadAllMapPackages,
  deleteMapPackage,
  getTotalStorageUsedMB,
  getLocalStorageMapKB,
  hydrateOfflineMapsFromIndexedDB,
  getOfflineStorageStats,
  buildEmergencyBriefForPark,
} from '../utils/offlineMapStorage';
import {
  X,
  Map,
  Download,
  Trash2,
  CheckCircle2,
  HardDrive,
  Wifi,
  WifiOff,
  RefreshCw,
  Shield,
  Eye,
  Compass,
  Phone,
  Bus,
  ChevronDown,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';

interface OfflineMapsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMapsUpdated?: () => void;
  onViewOfflineMap?: (parkId: string) => void;
}

export const OfflineMapsModal: React.FC<OfflineMapsModalProps> = ({
  isOpen,
  onClose,
  onMapsUpdated,
  onViewOfflineMap,
}) => {
  const { tr } = useLanguage();
  const isOnline = useOnlineStatus();
  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [storedMaps, setStoredMaps] = useState<Record<string, OfflineParkMapData>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [progress, setProgress] = useState<{ [key: string]: number }>({});
  const [currentTileCount, setCurrentTileCount] = useState<{ [key: string]: number }>({});
  const [totalMB, setTotalMB] = useState<number>(0);
  const [localKB, setLocalKB] = useState<number>(0);
  const [quotaMB, setQuotaMB] = useState<number | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [expandedBriefId, setExpandedBriefId] = useState<string | null>(null);

  const syncLocalState = () => {
    setDownloadedIds(getDownloadedMapIds());
    setStoredMaps(getStoredOfflineMaps());
    setTotalMB(getTotalStorageUsedMB());
    setLocalKB(getLocalStorageMapKB());
    void getOfflineStorageStats().then((stats) => {
      setLocalKB(stats.serializedKB);
      setQuotaMB(stats.quotaMB);
    });
  };

  useEffect(() => {
    if (isOpen) {
      void hydrateOfflineMapsFromIndexedDB().then(() => {
        syncLocalState();
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownload = async (pkg: OfflineMapPackage) => {
    setDownloadingId(pkg.id);
    setProgress((prev) => ({ ...prev, [pkg.id]: 0 }));

    try {
      await downloadMapPackage(pkg, (pct, current) => {
        setProgress((prev) => ({ ...prev, [pkg.id]: pct }));
        setCurrentTileCount((prev) => ({ ...prev, [pkg.id]: current }));
      });

      syncLocalState();
      setFeedbackMsg(
        tr(
          `✓ Carte, sentiers GPS et repères ANPN de ${pkg.name} enregistrés dans IndexedDB.`,
          `✓ Map, GPS trails & ANPN waypoints for ${pkg.name} saved to IndexedDB.`,
          `✓ تم حفظ خريطة ${pkg.name} ومسارات GPS ونقاط ANPN في IndexedDB.`
        )
      );
      onMapsUpdated?.();
    } catch {
      setFeedbackMsg(
        tr(
          'Erreur lors du téléchargement local.',
          'Error during local download.',
          'حدث خطأ أثناء التنزيل المحلي.'
        )
      );
    } finally {
      setDownloadingId(null);
      setTimeout(() => setFeedbackMsg(null), 3500);
    }
  };

  const handleDownloadAll = async () => {
    setIsDownloadingAll(true);
    try {
      await downloadAllMapPackages((done, total, currentName) => {
        if (currentName) {
          setFeedbackMsg(
            tr(
              `Téléchargement IndexedDB (${done + 1}/${total}) : ${currentName}...`,
              `Downloading to IndexedDB (${done + 1}/${total}): ${currentName}...`,
              `جارٍ التنزيل إلى IndexedDB (${done + 1}/${total}): ${currentName}...`
            )
          );
        }
      });
      syncLocalState();
      setFeedbackMsg(
        tr(
          `✓ Toutes les cartes des ${OFFLINE_MAP_PACKAGES.length} parcs nationaux sont disponibles hors-ligne.`,
          `✓ All ${OFFLINE_MAP_PACKAGES.length} national park maps are now available offline.`,
          `✓ جميع خرائط المنتزهات الوطنية (${OFFLINE_MAP_PACKAGES.length}) متاحة الآن دون إنترنت.`
        )
      );
      onMapsUpdated?.();
    } catch {
      setFeedbackMsg(
        tr(
          'Erreur lors de la synchronisation globale.',
          'Error during full sync.',
          'حدث خطأ أثناء المزامنة الشاملة.'
        )
      );
    } finally {
      setIsDownloadingAll(false);
      setTimeout(() => setFeedbackMsg(null), 4000);
    }
  };

  const handleDelete = async (pkg: OfflineMapPackage) => {
    await deleteMapPackage(pkg.id);
    syncLocalState();
    setFeedbackMsg(
      tr(
        `Carte de ${pkg.name} retirée d’IndexedDB.`,
        `${pkg.name} map removed from IndexedDB.`,
        `تمت إزالة خريطة ${pkg.name} من IndexedDB.`
      )
    );
    onMapsUpdated?.();
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const allDownloaded = OFFLINE_MAP_PACKAGES.every((p) => downloadedIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in">
      <div className="bg-white dark:bg-[#121614] border border-amber-500/40 dark:border-amber-600/40 w-full max-w-lg rounded-3xl p-5 max-h-[92vh] overflow-y-auto no-scrollbar space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl copper-gradient text-slate-950 flex items-center justify-center font-bold shadow shrink-0">
              <Map className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-amber-700 dark:text-amber-500 font-bold uppercase tracking-wider block">
                {tr('INDEXEDDB & CACHE HORS-LIGNE', 'INDEXEDDB & OFFLINE CACHE', 'قاعدة IndexedDB والذاكرة دون اتصال')}
              </span>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tr('Cartes des Parcs Nationaux', 'National Park Maps', 'خرائط المنتزهات الوطنية')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Fermer', 'Close', 'إغلاق')}
            className="min-h-[40px] min-w-[40px] rounded-full bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Global Storage & Connection Status Card */}
        <div className="bg-stone-50 dark:bg-slate-950/80 border border-stone-200 dark:border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center text-xs gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {tr('Stockage IndexedDB utilisé :', 'IndexedDB storage used:', 'مساحة IndexedDB المستخدمة:')}
              </span>
            </div>
            <strong className="text-amber-700 dark:text-amber-400 font-mono text-xs tabular-nums">
              {totalMB.toFixed(1)} {tr('Mo', 'MB', 'م.ب')} · {localKB} {tr('Ko vecteurs', 'KB vectors', 'ك.ب بيانات')}
              {quotaMB ? ` / ${quotaMB} ${tr('Mo quota', 'MB quota', 'م.ب')}` : ''}
            </strong>
          </div>

          <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-slate-900 border border-stone-300 dark:border-white/5 overflow-hidden">
            <div
              className="h-full copper-gradient rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (totalMB / 150) * 100)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{tr('Connecté · Prêt pour téléchargement', 'Online · Ready to download', 'متصل · جاهز للتنزيل')}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="text-amber-700 dark:text-amber-300 font-semibold">
                    {tr('Hors-Ligne · Lecture depuis IndexedDB', 'Offline · Reading from IndexedDB', 'دون اتصال · قراءة من IndexedDB')}
                  </span>
                </>
              )}
            </span>
            <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums text-[10px]">
              {downloadedIds.length}/{OFFLINE_MAP_PACKAGES.length} {tr('parcs', 'parks', 'منتزهات')}
            </span>
          </div>

          {!allDownloaded && (
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={isDownloadingAll || Boolean(downloadingId)}
              className="w-full min-h-[42px] px-3 py-2 copper-gradient text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow active:scale-95 transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isDownloadingAll
                  ? tr('Téléchargement des 6 parcs...', 'Downloading all 6 parks...', 'جارٍ تنزيل 6 منتزهات...')
                  : tr(
                      `Tout télécharger dans IndexedDB (${OFFLINE_MAP_PACKAGES.length} parcs)`,
                      `Download all to IndexedDB (${OFFLINE_MAP_PACKAGES.length} parks)`,
                      `تنزيل الكل إلى IndexedDB (${OFFLINE_MAP_PACKAGES.length} منتزهات)`
                    )}
              </span>
            </button>
          )}
        </div>

        {/* Feedback Toast */}
        {feedbackMsg && (
          <div className="bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-500/50 rounded-2xl p-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-[11px] leading-tight font-medium">{feedbackMsg}</span>
          </div>
        )}

        {/* Explanation Banner */}
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/40 dark:border-amber-500/30 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">
          <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[11px]">
            {tr(
              <>Sans couverture 4G en forêt (Ivindo, Mondah, Loango, La Lopé), chaque pack téléchargé stocke les tracés GPS, postes ANPN, bivouacs et repères topographiques directement dans votre base locale <strong>IndexedDB</strong> + cache tuiles PWA sans saturer la mémoire navigateur.</>,
              <>Without 4G coverage in the forest (Ivindo, Mondah, Loango, La Lopé), each downloaded pack stores GPS trails, ANPN posts, camps, and landmarks directly in your local <strong>IndexedDB</strong> + PWA tile cache without hitting 5 MB storage limits.</>,
              <>دون تغطية 4G في الغابة (إيفيندو، موندا، لوانغو، لا لوبي)، تحفظ كل حزمة مسارات GPS ومراكز ANPN والمخيمات مباشرة في قاعدة <strong>IndexedDB</strong> المحلية وذاكرة البلاطات دون أي قيود.</>
            )}
          </p>
        </div>

        {/* List of Available Packages */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-300">
            {tr('Parcs Nationaux Disponibles', 'Available National Parks', 'المنتزهات الوطنية المتاحة')} ({OFFLINE_MAP_PACKAGES.length})
          </h4>

          {OFFLINE_MAP_PACKAGES.map((pkg) => {
            const isDownloaded = downloadedIds.includes(pkg.id);
            const mapData = storedMaps[pkg.id];
            const isDownloading = downloadingId === pkg.id;
            const currentPct = progress[pkg.id] ?? 0;
            const currentTiles = currentTileCount[pkg.id] ?? 0;

            return (
              <div
                key={pkg.id}
                className={`border rounded-2xl p-3.5 space-y-2.5 transition ${
                  isDownloaded
                    ? 'border-emerald-500/40 bg-gradient-to-r from-emerald-50 to-white dark:from-emerald-950/20 dark:to-slate-900/90'
                    : 'bg-stone-50 dark:bg-slate-900/80 border-stone-200 dark:border-white/10'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">
                      {pkg.region}
                    </span>
                    <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                      {pkg.name}
                    </h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
                      {pkg.description}
                    </p>
                  </div>

                  <div className="text-end shrink-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white block font-mono tabular-nums">
                      {pkg.sizeMB} {tr('Mo', 'MB', 'م.ب')}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono tabular-nums">
                      ~{pkg.estimatedTiles} {tr('tuiles', 'tiles', 'بلاطة')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-600 dark:text-slate-400 pt-1.5 border-t border-stone-200 dark:border-white/5">
                  <span>
                    {mapData
                      ? `${mapData.trails.length} ${tr('sentier(s) GPS', 'GPS trail(s)', 'مسار GPS')} · ${mapData.waypoints.length} ${tr('repères ANPN', 'ANPN waypoints', 'نقاط ANPN')}`
                      : pkg.zoomRange}
                  </span>
                  {isDownloaded && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr('Sauvé IndexedDB', 'Saved in IndexedDB', 'محفوظ في IndexedDB')}</span>
                    </span>
                  )}
                </div>

                {isDownloading && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[10px] text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                      <span>{tr('Sauvegarde tuiles & vecteurs GPS...', 'Saving tiles & GPS vectors...', 'جارٍ حفظ البلاطات وبيانات GPS...')}</span>
                      <span>
                        {currentPct}% ({currentTiles}/{pkg.estimatedTiles})
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-slate-950 overflow-hidden">
                      <div
                        className="h-full copper-gradient rounded-full transition-all duration-150"
                        style={{ width: `${currentPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {(() => {
                  const brief = mapData?.emergencyBrief || buildEmergencyBriefForPark(pkg.id);
                  const isBriefOpen = expandedBriefId === pkg.id;
                  return (
                    <div className="pt-1 space-y-2">
                      <button
                        type="button"
                        onClick={() => setExpandedBriefId(isBriefOpen ? null : pkg.id)}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950/70 border border-stone-200 dark:border-white/10 text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2 hover:border-amber-500/40 transition"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Shield className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="truncate">
                            {tr(
                              'Kit sécurité ANPN & arrêts navettes hors-ligne',
                              'Offline ANPN Safety Kit & Shuttle Stops',
                              'مجموعة السلامة ومحطات الحافلات دون اتصال'
                            )}
                          </span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                            isBriefOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isBriefOpen && (
                        <div className="rounded-xl bg-white dark:bg-slate-950/90 border border-stone-200 dark:border-white/10 p-3 space-y-2 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/80 dark:border-white/10">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {brief.rangerPostName}
                            </span>
                            <a
                              href={`tel:${brief.emergencyPhone}`}
                              className="inline-flex items-center gap-1 font-mono font-bold text-red-700 dark:text-red-400 hover:underline tabular-nums"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{tr('Urgence', 'Emergency', 'طوارئ')} {brief.emergencyPhone}</span>
                            </a>
                          </div>

                          <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc ps-4">
                            {brief.safetyRules.map((rule, idx) => (
                              <li key={idx}>{rule}</li>
                            ))}
                          </ul>

                          <div className="pt-1.5 border-t border-stone-200/80 dark:border-white/10 flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                            <Bus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-slate-900 dark:text-white">
                                {tr('Arrêts navettes :', 'Shuttle stops:', 'محطات الحافلات:')}
                              </strong>{' '}
                              {brief.shuttleStopNames.join(' · ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Action buttons */}
                <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                  {isDownloaded ? (
                    <>
                      {onViewOfflineMap && (
                        <button
                          type="button"
                          onClick={() => {
                            onViewOfflineMap(pkg.parkId);
                            onClose();
                          }}
                          className="min-h-[38px] px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{tr('Consulter hors-ligne', 'View offline', 'عرض دون اتصال')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownload(pkg)}
                        disabled={isDownloading || isDownloadingAll}
                        className="min-h-[38px] px-2.5 py-1.5 bg-stone-200 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                        title={tr('Mettre à jour le cache IndexedDB', 'Refresh IndexedDB cache', 'تحديث ذاكرة IndexedDB')}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{tr('MàJ', 'Update', 'تحديث')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(pkg)}
                        disabled={isDownloadingAll}
                        className="min-h-[38px] px-2.5 py-1.5 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-500/35 text-red-700 dark:text-red-300 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                        title={tr('Supprimer du stockage', 'Remove from storage', 'حذف من التخزين')}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{tr('Supprimer', 'Delete', 'حذف')}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownload(pkg)}
                      disabled={isDownloading || isDownloadingAll}
                      className="min-h-[40px] px-4 py-2 copper-gradient text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow active:scale-95 transition disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {isDownloading
                          ? tr('Téléchargement...', 'Downloading...', 'جارٍ التنزيل...')
                          : tr('Télécharger (IndexedDB)', 'Download (IndexedDB)', 'تنزيل (IndexedDB)')}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Close Button */}
        <div className="pt-2 border-t border-stone-200 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] py-2.5 bg-stone-200 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{tr('Fermer le gestionnaire hors-ligne', 'Close offline manager', 'إغلاق مدير الخرائط دون اتصال')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
