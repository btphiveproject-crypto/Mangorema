/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Radio,
  Send,
  ShieldCheck,
  CloudRain,
  Footprints,
  Binoculars,
  PhoneCall,
  Trash2,
  LogIn,
  Loader2,
} from 'lucide-react';
import {
  CommunityTrail,
  MapFieldMarker,
  RangerChannelId,
  RangerChatMessage,
  RangerTopic,
  SafetyIncident,
  UserProfile,
} from '../types';
import {
  RANGER_CHANNELS,
  generateRangerSupportReply,
  getRangerChannel,
  getRangerQuickPrompts,
  getWelcomeRangerMessage,
} from '../utils/rangerSupportAgent';
import {
  clearRangerChatHistoryInFirestore,
  deleteRangerChatMessageFromFirestore,
  saveRangerChatMessageToFirestore,
  subscribeRangerChatMessages,
} from '../firebase';
import { useLanguage } from '../contexts/LanguageContext';

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface RangerChatSectionProps {
  authUser: AuthUserSummary | null;
  userProfile?: UserProfile;
  incidents: SafetyIncident[];
  communityTrails?: CommunityTrail[];
  mapFieldMarkers?: MapFieldMarker[];
  onSignInGoogle?: () => void;
  onNotifyToast?: (title: string, desc: string) => void;
}

export const RangerChatSection: React.FC<RangerChatSectionProps> = ({
  authUser,
  userProfile,
  incidents,
  communityTrails = [],
  mapFieldMarkers = [],
  onSignInGoogle,
  onNotifyToast,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedChannelId, setSelectedChannelId] = useState<RangerChannelId>('dispatch');
  const [cloudMessages, setCloudMessages] = useState<RangerChatMessage[]>([]);
  const [guestMessages, setGuestMessages] = useState<RangerChatMessage[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRangerTyping, setIsRangerTyping] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const threadScrollRef = useRef<HTMLDivElement | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!authUser?.uid) {
      setCloudMessages([]);
      setLoadingCloud(false);
      return;
    }

    setLoadingCloud(true);
    setChatError(null);
    const unsub = subscribeRangerChatMessages(
      authUser.uid,
      (list) => {
        setCloudMessages(list);
        setLoadingCloud(false);
      },
      (err) => {
        setLoadingCloud(false);
        setChatError(err.message);
      }
    );

    return () => unsub();
  }, [authUser?.uid]);

  const activeChannel = useMemo(
    () => getRangerChannel(selectedChannelId),
    [selectedChannelId]
  );

  const allSourceMessages = authUser?.uid ? cloudMessages : guestMessages;

  const channelMessages = useMemo(() => {
    const filtered = allSourceMessages.filter((m) => m.channelId === selectedChannelId);
    const welcome = getWelcomeRangerMessage(
      selectedChannelId,
      lang,
      authUser?.uid || 'guest'
    );
    return [welcome, ...filtered];
  }, [allSourceMessages, selectedChannelId, lang, authUser?.uid]);

  useEffect(() => {
    const el = threadScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [channelMessages.length, isRangerTyping, selectedChannelId]);

  const latestSuggestedPrompts = useMemo(() => {
    for (let i = channelMessages.length - 1; i >= 0; i -= 1) {
      const m = channelMessages[i];
      if (m.senderRole !== 'USER' && m.suggestedPrompts && m.suggestedPrompts.length > 0) {
        return m.suggestedPrompts;
      }
    }
    return getRangerQuickPrompts(selectedChannelId, lang);
  }, [channelMessages, selectedChannelId, lang]);

  const topicLabel = (topic: RangerTopic): string => {
    switch (topic) {
      case 'WEATHER':
        return tr('Météo', 'Weather', 'الطقس');
      case 'TRAIL':
        return tr('Sentiers', 'Trails', 'المسارات');
      case 'WILDLIFE':
        return tr('Faune', 'Wildlife', 'الحياة البرية');
      case 'EMERGENCY':
        return tr('Urgence 1404', 'Emergency 1404', 'طوارئ 1404');
      default:
        return tr('Information', 'Info', 'معلومات');
    }
  };

  const formatTimeLabel = (): string => {
    const locale = lang === 'en' ? 'en-US' : lang === 'ar' ? 'ar-EG' : 'fr-FR';
    return new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  };

  const handleSendText = async (rawInput?: string) => {
    const cleanText = (rawInput ?? draftText).trim();
    if (!cleanText || isSending || isRangerTyping) return;

    setChatError(null);
    if (!rawInput) setDraftText('');
    setIsSending(true);

    const nowMs = Date.now();
    const timeLabel = formatTimeLabel();
    const senderDisplayName =
      userProfile?.name || authUser?.displayName || tr('Explorateur', 'Explorer', 'مستكشف');

    const reply = generateRangerSupportReply({
      messageText: cleanText,
      channelId: selectedChannelId,
      incidents,
      communityTrails,
      mapFieldMarkers,
      lang,
    });

    const targetChannelId = reply.resolvedChannelId;
    if (targetChannelId !== selectedChannelId) {
      setSelectedChannelId(targetChannelId);
    }

    const userMsg: RangerChatMessage = {
      id: `rm-u-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
      userId: authUser?.uid || 'guest',
      channelId: targetChannelId,
      senderRole: 'USER',
      senderName: senderDisplayName,
      topic: reply.topic,
      text: cleanText,
      createdAtLabel: timeLabel,
      createdAtMs: nowMs,
    };

    try {
      if (authUser?.uid) {
        await saveRangerChatMessageToFirestore(authUser.uid, userMsg);
      } else {
        setGuestMessages((prev) => [...prev, userMsg]);
      }

      setIsSending(false);
      setIsRangerTyping(true);

      replyTimerRef.current = window.setTimeout(async () => {
        const agentNow = Date.now();
        const agentMsg: RangerChatMessage = {
          id: `rm-a-${agentNow}-${Math.random().toString(36).slice(2, 7)}`,
          userId: authUser?.uid || 'guest',
          channelId: targetChannelId,
          senderRole: 'RANGER_AGENT',
          senderName: reply.rangerName,
          senderBadge: reply.rangerBadge,
          topic: reply.topic,
          text: reply.replyText,
          suggestedPrompts: reply.suggestedPrompts,
          createdAtLabel: formatTimeLabel(),
          createdAtMs: agentNow,
        };

        try {
          if (authUser?.uid) {
            await saveRangerChatMessageToFirestore(authUser.uid, agentMsg);
          } else {
            setGuestMessages((prev) => [...prev, agentMsg]);
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          setChatError(msg);
          setGuestMessages((prev) => [...prev, agentMsg]);
        } finally {
          setIsRangerTyping(false);
        }
      }, 650);
    } catch (err: unknown) {
      setIsSending(false);
      setIsRangerTyping(false);
      const msg = err instanceof Error ? err.message : tr('Envoi impossible.', 'Failed to send.', 'تعذر الإرسال.');
      setChatError(msg);
      onNotifyToast?.(
        tr('Messagerie Écogardes', 'Park Ranger Desk', 'مراسلة الحراس'),
        msg
      );
    }
  };

  const handleDeleteSingleMessage = async (msgId: string) => {
    if (msgId.startsWith('welcome-') || deletingId) return;
    setDeletingId(msgId);
    try {
      if (authUser?.uid) {
        await deleteRangerChatMessageFromFirestore(authUser.uid, msgId);
      } else {
        setGuestMessages((prev) => prev.filter((m) => m.id !== msgId));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setChatError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearChannelMessages = async () => {
    const removable = allSourceMessages.filter((m) => m.channelId === selectedChannelId);
    if (removable.length === 0) return;
    try {
      if (authUser?.uid) {
        await clearRangerChatHistoryInFirestore(
          authUser.uid,
          removable.map((m) => m.id)
        );
      } else {
        setGuestMessages((prev) => prev.filter((m) => m.channelId !== selectedChannelId));
      }
      onNotifyToast?.(
        tr('Fil réinitialisé', 'Conversation cleared', 'تم مسح المحادثة'),
        tr(
          'Les messages de ce poste écogarde ont été effacés.',
          'Messages in this ranger channel were cleared.',
          'تم مسح الرسائل في قناة الحراس هذه.'
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setChatError(msg);
    }
  };

  const channelDisplayName = (ch: (typeof RANGER_CHANNELS)[number]) =>
    tr(ch.labelFr, ch.labelEn, ch.labelAr);
  const stationDisplayName = (ch: (typeof RANGER_CHANNELS)[number]) =>
    tr(ch.stationFr, ch.stationEn, ch.stationAr);

  const removableCount = allSourceMessages.filter((m) => m.channelId === selectedChannelId).length;

  return (
    <section
      aria-label={tr('Messagerie Directe Écogardes ANPN', 'Live Park Ranger Messaging', 'المراسلة المباشرة مع حراس المنتزهات')}
      className="glass-card rounded-3xl border border-emerald-500/35 dark:border-emerald-500/25 overflow-hidden shadow-lg"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-white/10 bg-emerald-50/70 dark:bg-emerald-950/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                  {tr('Messagerie Directe Écogardes ANPN', 'Live Park Ranger Chat', 'الدردشة المباشرة مع حراس المنتزهات')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {activeChannel.rangerLead} · {stationDisplayName(activeChannel)}
                </p>
              </div>
            </div>
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-1.5">
              {activeChannel.radioFreq} · {tr('Météo, sentiers, faune & urgence', 'Weather, trails, wildlife & emergency', 'الطقس، المسارات، الحياة البرية والطوارئ')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {removableCount > 0 && (
              <button
                type="button"
                onClick={handleClearChannelMessages}
                className="min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10 flex items-center gap-1.5 transition cursor-pointer"
                title={tr('Effacer cet échange', 'Clear chat history', 'مسح المحادثة')}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr('Effacer', 'Clear', 'مسح')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Park / Ranger Station Selector */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {RANGER_CHANNELS.map((ch) => {
            const active = ch.id === selectedChannelId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChannelId(ch.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-white/10 hover:border-emerald-500/50'
                }`}
              >
                {channelDisplayName(ch)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Auth / Sync Notice if Guest */}
      {!authUser?.uid && (
        <div className="px-4 py-2.5 bg-amber-50/90 dark:bg-amber-950/35 border-b border-amber-200/80 dark:border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-amber-900 dark:text-amber-200">
            {tr(
              'Mode interactif immédiat · Connectez-vous pour synchroniser vos échanges avec les gardes sur le cloud.',
              'Interactive mode active · Sign in to sync your ranger conversations across devices.',
              'الوضع التفاعلي نشط · سجّل الدخول لمزامنة محادثاتك سحابياً.'
            )}
          </span>
          {onSignInGoogle && (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="min-h-[44px] px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{tr('Connexion Google', 'Google Sign-In', 'تسجيل الدخول')}</span>
            </button>
          )}
        </div>
      )}

      {/* Quick Category Buttons */}
      <div className="px-4 pt-3 pb-2 flex flex-wrap items-center gap-2 border-b border-stone-200/70 dark:border-white/5 bg-white/40 dark:bg-slate-950/30">
        <button
          type="button"
          onClick={() => handleSendText(latestSuggestedPrompts[0])}
          disabled={isSending || isRangerTyping}
          className="min-h-[44px] px-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/25 text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition cursor-pointer disabled:opacity-50"
        >
          <CloudRain className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Météo', 'Weather', 'الطقس')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSendText(latestSuggestedPrompts[1])}
          disabled={isSending || isRangerTyping}
          className="min-h-[44px] px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition cursor-pointer disabled:opacity-50"
        >
          <Footprints className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Sentiers', 'Trails', 'المسارات')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSendText(latestSuggestedPrompts[2])}
          disabled={isSending || isRangerTyping}
          className="min-h-[44px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition cursor-pointer disabled:opacity-50"
        >
          <Binoculars className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Faune', 'Wildlife', 'الحياة البرية')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSendText(latestSuggestedPrompts[3])}
          disabled={isSending || isRangerTyping}
          className="min-h-[44px] px-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/25 text-xs font-semibold flex items-center gap-1.5 hover:bg-red-100 dark:hover:bg-red-900/50 transition cursor-pointer disabled:opacity-50"
        >
          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('Urgence 1404', 'Emergency 1404', 'طوارئ 1404')}</span>
        </button>
      </div>

      {/* Message Thread */}
      <div
        ref={threadScrollRef}
        className="p-4 space-y-3 max-h-[380px] min-h-[240px] overflow-y-auto bg-stone-50/60 dark:bg-slate-950/40"
      >
        {loadingCloud && cloudMessages.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-xs text-slate-500 dark:text-slate-400 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>{tr('Connexion au poste écogarde...', 'Connecting to ranger station...', 'جارٍ الاتصال بمركز الحراس...')}</span>
          </div>
        ) : (
          channelMessages.map((msg) => {
            const isUser = msg.senderRole === 'USER';
            const isWelcome = msg.id.startsWith('welcome-');
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                    isUser
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-stone-200 dark:border-white/10 rounded-bl-sm'
                  }`}
                >
                  {/* Unboxed Metadata Header (Zero-Pill Discipline) */}
                  <div
                    className={`flex items-center justify-between gap-2 text-[11px] mb-1 ${
                      isUser ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-1 truncate">
                      {!isUser && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      <span className="truncate">{msg.senderName}</span>
                    </span>
                    <span className="shrink-0 font-medium">
                      {topicLabel(msg.topic)} · {msg.createdAtLabel}
                    </span>
                  </div>

                  {/* Message Body */}
                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line">
                    {msg.text}
                  </p>

                  {!isWelcome && (
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDeleteSingleMessage(msg.id)}
                        disabled={deletingId === msg.id}
                        aria-label={tr('Supprimer ce message', 'Delete message', 'حذف الرسالة')}
                        className={`text-[11px] inline-flex items-center gap-1 transition cursor-pointer ${
                          isUser
                            ? 'text-emerald-100/80 hover:text-white'
                            : 'text-slate-400 hover:text-red-500'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{tr('Supprimer', 'Delete', 'حذف')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isRangerTyping && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 shadow-sm">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              <span>
                {tr(
                  `${activeChannel.rangerLead} rédige une réponse...`,
                  `${activeChannel.rangerLead} is replying...`,
                  `${activeChannel.rangerLead} يكتب رداً...`
                )}
              </span>
            </div>
          </div>
        )}
      </div>

      {chatError && (
        <div className="px-4 py-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border-t border-red-200 dark:border-red-500/20">
          {chatError}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSendText();
        }}
        className="p-3 sm:p-4 bg-white dark:bg-slate-900/90 border-t border-stone-200 dark:border-white/10"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            maxLength={1000}
            placeholder={tr(
              'Question météo, sentier, faune ou urgence...',
              'Ask about weather, trail conditions, wildlife...',
              'اسأل عن الطقس، حالة المسار، الحياة البرية...'
            )}
            className="flex-1 min-h-[44px] rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-white/10 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={!draftText.trim() || isSending || isRangerTyping}
            aria-label={tr('Envoyer au poste écogarde', 'Send to park ranger', 'إرسال إلى حارس المنتزه')}
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">{tr('Envoyer', 'Send', 'إرسال')}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
