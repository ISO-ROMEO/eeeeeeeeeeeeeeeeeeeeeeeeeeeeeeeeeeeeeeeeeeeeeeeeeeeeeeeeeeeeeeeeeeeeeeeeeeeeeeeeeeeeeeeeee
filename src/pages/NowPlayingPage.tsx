import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Heart,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sliders,
} from 'lucide-react';
import type { QuranVerse, Recitation, SleepTimerState } from '../types';
import {
  BASMALAH_TEXT,
  getSurahMeta,
  getSurahVerses,
} from '../data/quranData';
import { audioEngine, syncEngine } from '../engines';
import { cacheAudioFile, isAudioCached, removeCachedAudio } from '../services/audioCache';
import { isWifiConnectionAvailable, triggerHaptic } from '../platform';
import { formatArabicClock, toArabicDigits } from '../utils/arabicNumbers';
import { requestDeleteConfirmation } from '../components/ConfirmSheet';
import {
  Button,
  EmptyState,
  Segmented,
  Slider,
  Surface,
} from '../design/ui';
import { ReciterPortrait } from '../components/ReciterPortrait';
import { CameraZoomArcDial } from '../components/CameraZoomArcDial';
import { SyncCalibrationSheet } from '../components/SyncCalibrationSheet';
import { ShareCardModal, type ShareVerseInput } from '../components/ShareCardModal';
import {
  useDownloadsStore,
  usePlayerStore,
  useUiStore,
  useUserDataStore,
} from '../stores';
import {
  PlayerOptionsSheet,
  PlayerSleepTimerSheet,
  PlayerSurahPickerSheet,
} from '../features/nowPlaying';

interface NowPlayingPageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean) => void;
  onNextSurah: () => void;
  onPrevSurah: () => void;
  onTogglePlayPause: () => void;
  onSeekSec: (sec: number) => void;
  onSelectSleepTimer: (minutes: number | null) => void;
}

export const NowPlayingPage: React.FC<NowPlayingPageProps> = ({
  onSelectSurah,
  onNextSurah,
  onPrevSurah,
  onTogglePlayPause,
  onSeekSec,
  onSelectSleepTimer,
}) => {
  const navigate = useNavigate();

  const recitations = usePlayerStore((s) => s.recitations);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const selectedSurahNumber = usePlayerStore((s) => s.selectedSurahNumber);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const sleepTimer = usePlayerStore((s) => s.sleepTimer);
  const abLoop = usePlayerStore((s) => s.abLoop);
  const setAbLoop = usePlayerStore((s) => s.setAbLoop);
  const clearAbLoop = usePlayerStore((s) => s.clearAbLoop);

  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const favorites = useUserDataStore((s) => s.favorites);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const toggleFavorite = useUserDataStore((s) => s.toggleFavorite);

  const showToast = useUiStore((s) => s.showToast);
  const setSyncModalRecitation = useUiStore((s) => s.setSyncModalRecitation);
  const refreshDownloadStats = useDownloadsStore((s) => s.refreshStats);

  const [activeTab, setActiveTab] = useState<'cover' | 'follow'>('cover');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [surahPickerOpen, setSurahPickerOpen] = useState(false);
  const [sleepSheetOpen, setSleepSheetOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [showArcScrubber, setShowArcScrubber] = useState(false);
  const [customSleepMin, setCustomSleepMin] = useState('25');
  const [shareVerse, setShareVerse] = useState<ShareVerseInput | null>(null);

  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [isCached, setIsCached] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [userScrolledAway, setUserScrolledAway] = useState(false);
  const [activeAyah, setActiveAyah] = useState<number | null>(null);

  // Scrubber & clock updated smoothly without parent App re-renders
  const [clockSec, setClockSec] = useState(() => audioEngine.getCurrentTimeSec());
  const [effectiveDuration, setEffectiveDuration] = useState(
    () => durationSec || audioEngine.getDurationSec()
  );
  const [dragPreviewSec, setDragPreviewSec] = useState<number | null>(null);

  const followContainerRef = useRef<HTMLDivElement | null>(null);
  const durationSecRef = useRef(durationSec);
  const dragPreviewTimerRef = useRef<number | null>(null);
  durationSecRef.current = durationSec;
  const userRole = user?.role || 'listener';

  const surahMeta = useMemo(
    () => getSurahMeta(selectedSurahNumber),
    [selectedSurahNumber]
  );

  const currentRecitation: Recitation | null = useMemo(() => {
    return (
      recitations.find(
        (r) => r.surahNumber === selectedSurahNumber && r.status !== 'draft'
      ) || null
    );
  }, [recitations, selectedSurahNumber]);

  const hasTiming = Boolean(
    currentRecitation?.timing &&
      currentRecitation.timing.segments.length > 0 &&
      currentRecitation.timing.timingMode !== 'none'
  );

  const isFavorite = favorites.includes(selectedSurahNumber);

  // Subscribe to throttled audio clock locally inside NowPlayingPage
  useEffect(() => {
    const unsub = audioEngine.subscribeTime((sec, dur) => {
      setClockSec(sec);
      setEffectiveDuration(dur > 0 ? dur : durationSecRef.current);
    });
    return () => {
      unsub();
      if (dragPreviewTimerRef.current !== null) {
        window.clearTimeout(dragPreviewTimerRef.current);
        dragPreviewTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (durationSec > 0) {
      setEffectiveDuration(durationSec);
    }
  }, [durationSec]);

  // Subscribe to syncEngine active ayah & scroll-away state
  useEffect(() => {
    const unsubAyah = syncEngine.subscribeActiveAyah(setActiveAyah);
    const unsubAway = syncEngine.subscribeScrollAway(setUserScrolledAway);
    return () => {
      unsubAyah();
      unsubAway();
    };
  }, []);

  // Load verses when switching to Follow-along tab or sharing
  useEffect(() => {
    let active = true;
    setLoadingVerses(true);
    getSurahVerses(selectedSurahNumber)
      .then((loaded) => {
        if (active) {
          setVerses(loaded);
          setLoadingVerses(false);
        }
      })
      .catch(() => {
        if (active) setLoadingVerses(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurahNumber]);

  // Attach follow-along container when tab is 'follow'
  useEffect(() => {
    if (activeTab === 'follow' && !loadingVerses && followContainerRef.current) {
      syncEngine.attachContainer(followContainerRef.current);
      return () => syncEngine.attachContainer(null);
    }
    syncEngine.attachContainer(null);
    return undefined;
  }, [activeTab, loadingVerses, selectedSurahNumber]);

  // Offline status for current recitation
  useEffect(() => {
    const url = currentRecitation?.audioUrl;
    if (!url) {
      setIsCached(false);
      return undefined;
    }
    let active = true;
    isAudioCached(url)
      .then((cached) => {
        if (active) setIsCached(cached);
      })
      .catch((err) => {
        console.warn('[NowPlayingPage] isAudioCached failed:', err);
        if (active) setIsCached(false);
      });
    return () => {
      active = false;
    };
  }, [currentRecitation?.audioUrl]);

  const displayedSec = dragPreviewSec ?? clockSec;
  const totalSec = effectiveDuration > 0 ? effectiveDuration : 0;

  const handleToggleDownload = useCallback(async () => {
    if (!currentRecitation?.audioUrl) return;
    triggerHaptic('light', settings.hapticsEnabled);

    if (isCached) {
      requestDeleteConfirmation({
        itemName: `تنزيل سورة ${surahMeta.name}`,
        description: 'يمكنك إعادة تنزيل التلاوة لاحقًا في أي وقت.',
        confirmLabel: 'حذف التنزيل',
        onConfirm: async () => {
          await removeCachedAudio(currentRecitation.audioUrl);
          setIsCached(false);
          showToast('تم حذف التلاوة من التنزيلات المحلية', 'info');
          refreshDownloadStats(
            recitations.filter((r) => r.status !== 'draft' && r.audioUrl).map((r) => r.audioUrl)
          );
        },
      });
      return;
    }

    if (settings.downloadWifiOnly && !isWifiConnectionAvailable()) {
      showToast('التنزيل مقيّد بشبكة Wi-Fi من الإعدادات', 'warning');
      return;
    }

    try {
      setDownloadPct(0);
      await cacheAudioFile(currentRecitation.audioUrl, (pct) => setDownloadPct(pct));
      setIsCached(true);
      setDownloadPct(null);
      showToast(`تم تنزيل سورة ${surahMeta.name} للاستماع دون اتصال`, 'success');
      refreshDownloadStats(
        recitations.filter((r) => r.status !== 'draft' && r.audioUrl).map((r) => r.audioUrl)
      );
    } catch (err) {
      console.warn('[NowPlayingPage] cacheAudioFile failed:', err);
      setDownloadPct(null);
      showToast('تعذّر تنزيل التلاوة حاليًا', 'danger');
    }
  }, [
    currentRecitation?.audioUrl,
    isCached,
    settings.hapticsEnabled,
    settings.downloadWifiOnly,
    surahMeta.name,
    recitations,
    refreshDownloadStats,
    showToast,
  ]);

  const handleTapAyahInFollow = (ayahNum: number) => {
    const startSec = syncEngine.getSegmentStartSec(ayahNum);
    if (startSec === null) return;
    triggerHaptic('light', settings.hapticsEnabled);
    onSeekSec(startSec);
    if (!isPlaying) {
      onTogglePlayPause();
    }
  };

  const handleShareCurrent = () => {
    const targetNum = activeAyah || 1;
    const verseObj = verses.find((v) => v.id === targetNum) || verses[0];
    if (!verseObj) return;
    setShareVerse({
      surahNumber: selectedSurahNumber,
      surahName: surahMeta.name,
      ayahNumber: verseObj.id,
      text: verseObj.text,
    });
  };

  const formatSleepLabel = (timer: SleepTimerState): string => {
    if (timer.mode === 'end_of_surah') return 'نهاية السورة';
    if (timer.mode === 'minutes' && timer.minutes) {
      return `${toArabicDigits(timer.minutes, settings.digitsMode)} د`;
    }
    return 'إيقاف';
  };

  const availableRecitationSurahs = useMemo(() => {
    const map = new Map<number, Recitation>();
    for (const r of recitations) {
      if (r.status !== 'draft') map.set(r.surahNumber, r);
    }
    return map;
  }, [recitations]);

  const showWordSpans = Boolean(
    currentRecitation?.timing?.timingMode === 'word' ||
      currentRecitation?.timing?.segments?.some((s) => s.words && s.words.length > 0)
  );

  const activeAyahVerse = useMemo(() => {
    if (!verses.length) return null;
    if (activeAyah) {
      return verses.find((v) => v.id === activeAyah) || verses[0];
    }
    return verses[0];
  }, [verses, activeAyah]);

  const remainingSec = totalSec > 0 ? Math.max(0, totalSec - displayedSec) : 0;

  const handleBackFromPlayer = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="relative min-h-dvh w-full flex flex-col justify-between bg-[var(--canvas)] text-[var(--ink)] overflow-x-clip">
      {/* Sanctuary Ambient Illumination & Ornate Corner Rosettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 52% at 50% 18%, rgba(14, 90, 74, 0.16) 0%, rgba(183, 147, 74, 0.08) 46%, transparent 78%), radial-gradient(ellipse 75% 42% at 50% 94%, rgba(183, 147, 74, 0.11) 0%, transparent 72%)',
        }}
      />
      <svg
        viewBox="0 0 240 240"
        className="pointer-events-none fixed -top-20 -end-20 w-72 h-72 text-[var(--gold)] opacity-[0.10]"
        aria-hidden="true"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="44" y="44" width="152" height="152" rx="4" />
          <rect x="44" y="44" width="152" height="152" rx="4" transform="rotate(45 120 120)" />
          <circle cx="120" cy="120" r="56" />
          <circle cx="120" cy="120" r="24" />
        </g>
      </svg>

      {/* Dedicated Full-Screen Header */}
      <header className="relative z-20 shrink-0 pt-safe pb-2 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackFromPlayer}
            className="miniplayer-ctrl-btn min-h-[42px] px-3 rounded-full inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--primary)] cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4.5 h-4.5" aria-hidden="true" />
            <span>رجوع</span>
          </button>

          <button
            type="button"
            onClick={() => setSurahPickerOpen(true)}
            className="min-h-[42px] px-3.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--primary)] flex items-center gap-2 text-center transition-colors cursor-pointer min-w-0 shadow-[var(--shadow-sm)]"
            aria-label="اختيار سورة أخرى"
          >
            <span className="min-w-0 flex flex-col leading-tight">
              <span className="font-amiri text-base font-bold text-[var(--ink)] truncate">
                سورة {surahMeta.name}
              </span>
            </span>
            <ChevronDown className="w-4 h-4 text-[var(--gold)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setOptionsOpen(true)}
            aria-label="خيارات التلاوة والمشغّل"
            className="miniplayer-ctrl-btn w-[42px] h-[42px] rounded-full flex items-center justify-center text-[var(--ink)] hover:text-[var(--primary)] cursor-pointer shrink-0"
          >
            <Sliders className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 pt-1 pb-3 flex flex-col justify-between gap-3">
        {/* Top Segmented Switcher: Cover vs Live Follow-Along */}
        <div className="flex items-center justify-center">
          <Segmented
            value={activeTab}
            onChange={(val) => {
              triggerHaptic('light', settings.hapticsEnabled);
              setActiveTab(val);
            }}
            ariaLabel="عرض المشغّل"
            options={[
              { value: 'cover', label: 'التلاوة' },
              { value: 'follow', label: 'المتابعة الحية' },
            ]}
          />
        </div>

        {/* Center Stage */}
        {activeTab === 'cover' ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-2">
            {/* Frameless Floating Sanctuary Portrait */}
            <div className="relative flex flex-col items-center justify-end w-full max-w-[300px] pt-2">
              {/* Soft breathing ambient aura behind the portrait (no ring, no border, no frame) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-4 w-56 h-56 rounded-full bg-gradient-to-tr from-[var(--primary)]/22 via-[var(--gold)]/18 to-[var(--primary)]/10 blur-3xl transition-opacity duration-700 ${
                  isPlaying ? 'animate-sanctuary-aura opacity-90' : 'opacity-45'
                }`}
              />
              <div className="relative flex items-center justify-center w-60 sm:w-68 mb-1">
                <ReciterPortrait
                  avatarUrl={reciterProfile.avatarUrl}
                  name={reciterProfile.name || 'القارئ فريد حسين'}
                  enable3d
                  stageClassName="w-full max-w-[260px]"
                  frameClassName="w-52 sm:w-56"
                />
              </div>
              <span className="relative z-10 mt-1 text-xs font-semibold tracking-wide text-[var(--gold)] tabular-nums">
                سورة رقم {toArabicDigits(selectedSurahNumber, settings.digitsMode)}
              </span>
            </div>

            {/* Title & Rich Metadata */}
            <div className="space-y-2 max-w-md pt-2">
              <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[var(--ink)] leading-snug">
                سورة {surahMeta.name}
              </h1>
              <p className="text-sm font-semibold text-[var(--primary)] dark:text-[var(--gold-soft)]">
                {reciterProfile.name || 'القارئ فريد حسين'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-[var(--surface)]/85 border border-[var(--line-strong)] text-[var(--ink-2)]">
                  {currentRecitation?.rewaya || 'حفص عن عاصم'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--surface)]/85 border border-[var(--line-strong)] text-[var(--ink-2)] tabular-nums">
                  {surahMeta.revelationType} · {toArabicDigits(surahMeta.ayahCount, settings.digitsMode)} آية
                </span>
                {sleepTimer.mode && (
                  <span className="px-2.5 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--primary)]/40 text-[var(--primary)]">
                    نوم: {formatSleepLabel(sleepTimer)}
                  </span>
                )}
                {abLoop.enabled && abLoop.startSec !== null && abLoop.endSec !== null && (
                  <span className="px-2.5 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--gold)]/50 text-[var(--gold)] tabular-nums">
                    تكرار {formatArabicClock(abLoop.startSec, settings.digitsMode)}–{formatArabicClock(abLoop.endSec, settings.digitsMode)}
                  </span>
                )}
              </div>
            </div>

            {/* Interactive Live Ayah Teaser Card */}
            {activeAyahVerse && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light', settings.hapticsEnabled);
                  setActiveTab('follow');
                }}
                className="w-full max-w-lg px-4 py-3 rounded-lg bg-[var(--surface)]/82 hover:bg-[var(--surface)] border border-[var(--gold)]/38 shadow-sm transition-all cursor-pointer text-center space-y-1"
              >
                <p className="font-quran text-lg sm:text-xl leading-[2.05] text-[var(--ink)] line-clamp-2">
                  {activeAyahVerse.text}
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gold)]">
                  <span>
                    {activeAyah
                      ? `الآية الجارية (${toArabicDigits(activeAyahVerse.id, settings.digitsMode)})`
                      : `الآية ${toArabicDigits(activeAyahVerse.id, settings.digitsMode)}`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--primary)]">اضغط للمتابعة الحية حرفًا بحرف</span>
                </span>
              </button>
            )}

            <div className="flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<BookOpen className="w-4 h-4" />}
                onClick={() => navigate(`/read/${selectedSurahNumber}`)}
              >
                فتح المصحف الكامل
              </Button>
            </div>

            {!currentRecitation?.audioUrl && (
              <p className="text-xs text-[var(--ink-2)] bg-[var(--surface-2)] px-4 py-2 rounded-md border border-[var(--line)]">
                لا يوجد تسجيل صوتي منشور لهذه السورة بعد — يمكنك قراءة النص الكريم كاملًا في المصحف.
              </p>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-3 min-h-[280px]">
            {!hasTiming && currentRecitation?.audioUrl && (
              <div className="px-3.5 py-2 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--ink-2)] flex items-center justify-between gap-2">
                <span>هذه التلاوة لا تحتوي على توقيت آيات مفعّل بعد.</span>
                <button
                  type="button"
                  onClick={() => navigate(`/read/${selectedSurahNumber}`)}
                  className="text-[var(--primary)] font-semibold whitespace-nowrap cursor-pointer"
                >
                  فتح المصحف
                </button>
              </div>
            )}

            <Surface
              variant="elevated"
              padding="md"
              className="flex-1 max-h-[54dvh] overflow-y-auto sheet-scroll-area border-[var(--gold)]/35 rounded-lg"
            >
              {loadingVerses ? (
                <p className="text-center py-10 text-sm text-[var(--ink-2)]">
                  جاري تحميل الآيات المباركة...
                </p>
              ) : (
                <div ref={followContainerRef} className="space-y-4">
                  {surahMeta.hasBasmalahHeader && (
                    <p className="font-quran text-center text-xl text-[var(--primary)]">
                      {BASMALAH_TEXT}
                    </p>
                  )}

                  <div
                    className="font-quran text-justify leading-[2.25] text-[var(--ink)]"
                    style={{ fontSize: `calc(1.3rem * ${settings.fontSizeScale})` }}
                  >
                    {verses.map((v) => (
                      <span
                        key={v.id}
                        data-ayah-el={v.id}
                        onClick={() => handleTapAyahInFollow(v.id)}
                        className="inline px-1 transition-colors duration-150 cursor-pointer"
                      >
                        {showWordSpans
                          ? v.words.map((word, wIdx) => (
                              <React.Fragment key={wIdx}>
                                <span data-word-el={`${v.id}-${wIdx}`} className="inline px-0.5">
                                  {word}
                                </span>{' '}
                              </React.Fragment>
                            ))
                          : `${v.text} `}
                        <span className="font-amiri text-[0.82em] text-[var(--primary)] mx-0.5">
                          ﴿{toArabicDigits(v.id, settings.digitsMode)}﴾
                        </span>{' '}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Surface>

            {userScrolledAway && isPlaying && hasTiming && (
              <div className="flex justify-center">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => syncEngine.scrollToCurrentAyah()}
                >
                  العودة للآية الجارية
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Elevated 3D Transport Deck */}
        <div className="nowplaying-deck-3d rounded-lg px-4 sm:px-6 pt-4 pb-[max(1.25rem,var(--nav-pad-bottom))] space-y-3.5">
          {showArcScrubber && totalSec > 0 ? (
            <div className="py-1">
              <CameraZoomArcDial
                min={0}
                max={totalSec}
                step={1}
                value={displayedSec}
                mode="timeline"
                size="compact"
                enableHapticTick={settings.hapticsEnabled}
                ariaLabel="قرص التمرير الصوتي"
                formatValue={(sec) => formatArabicClock(sec, settings.digitsMode)}
                onChange={(sec) => {
                  setDragPreviewSec(sec);
                  onSeekSec(sec);
                }}
                onScrubStateChange={(scrubbing) => {
                  if (!scrubbing) setDragPreviewSec(null);
                }}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Slider
                min={0}
                max={Math.max(1, Math.round(totalSec))}
                step={1}
                value={Math.min(Math.round(displayedSec), Math.max(1, Math.round(totalSec)))}
                disabled={!currentRecitation?.audioUrl}
                ariaLabel="شريط التقدم الزمني للتلاوة"
                onChange={(val) => {
                  setDragPreviewSec(val);
                  onSeekSec(val);
                  if (dragPreviewTimerRef.current !== null) {
                    window.clearTimeout(dragPreviewTimerRef.current);
                  }
                  dragPreviewTimerRef.current = window.setTimeout(() => {
                    dragPreviewTimerRef.current = null;
                    setDragPreviewSec(null);
                  }, 120);
                }}
              />
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-2)] tabular-nums">
                <span>{formatArabicClock(displayedSec, settings.digitsMode)}</span>
                <span className="text-[var(--gold)]">
                  {totalSec > 0 ? `متبقي ${formatArabicClock(remainingSec, settings.digitsMode)}` : ''}
                </span>
                <span>{formatArabicClock(totalSec, settings.digitsMode)}</span>
              </div>
            </div>
          )}

          {/* Balanced 5-Control Tactile 3D Transport Row */}
          <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => {
                toggleFavorite(selectedSurahNumber);
                triggerHaptic('light', settings.hapticsEnabled);
              }}
              aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
              className={`miniplayer-ctrl-btn w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${
                isFavorite ? 'text-[var(--danger)] border-[var(--danger)]/45' : 'text-[var(--ink-2)]'
              }`}
            >
              <Heart className={`w-4.5 h-4.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onPrevSurah}
              aria-label="السورة السابقة"
              className="miniplayer-ctrl-btn w-12 h-12 rounded-full text-[var(--ink)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            <button
              type="button"
              disabled={!currentRecitation?.audioUrl}
              onClick={() => {
                triggerHaptic('medium', settings.hapticsEnabled);
                onTogglePlayPause();
              }}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              className="btn-3d-emerald w-[76px] h-[76px] rounded-full disabled:opacity-45 flex items-center justify-center cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 fill-current" />
              ) : (
                <Play className="w-8 h-8 fill-current ms-1" />
              )}
            </button>

            <button
              type="button"
              onClick={onNextSurah}
              aria-label="السورة التالية"
              className="miniplayer-ctrl-btn w-12 h-12 rounded-full text-[var(--ink)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSleepSheetOpen(true)}
              aria-label="مؤقت النوم"
              className={`miniplayer-ctrl-btn w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${
                sleepTimer.mode ? 'text-[var(--primary)] border-[var(--primary)]/50' : 'text-[var(--ink-2)]'
              }`}
            >
              <Moon className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>

      <PlayerOptionsSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        surahNumber={selectedSurahNumber}
        currentRecitation={currentRecitation}
        isFavorite={isFavorite}
        isCached={isCached}
        downloadPct={downloadPct}
        sleepTimer={sleepTimer}
        abLoop={abLoop}
        totalSec={totalSec}
        playbackRate={settings.playbackRate}
        volume={settings.volume}
        showArcScrubber={showArcScrubber}
        repeatOne={settings.repeatOne}
        autoPlayNextSurah={settings.autoPlayNextSurah}
        syncOffsetMs={settings.syncOffsetMs}
        digitsMode={settings.digitsMode}
        hapticsEnabled={settings.hapticsEnabled}
        userRole={userRole}
        formatSleepLabel={formatSleepLabel}
        onToggleFavorite={() => toggleFavorite(selectedSurahNumber)}
        onToggleDownload={handleToggleDownload}
        onOpenSleepSheet={() => setSleepSheetOpen(true)}
        onShareCurrent={handleShareCurrent}
        onSeekSec={onSeekSec}
        onChangePlaybackRate={(rate) => updateSettings({ playbackRate: rate })}
        onChangeVolume={(val) => updateSettings({ volume: val })}
        onSetAbLoop={setAbLoop}
        onClearAbLoop={clearAbLoop}
        onChangeShowArcScrubber={setShowArcScrubber}
        onChangeRepeatOne={(v) => updateSettings({ repeatOne: v })}
        onChangeAutoPlayNext={(v) => updateSettings({ autoPlayNextSurah: v })}
        onOpenCalibration={() => setCalibrationOpen(true)}
        onOpenSyncStudio={(rec) => setSyncModalRecitation(rec)}
        onNotify={(msg, tone) => showToast(msg, tone)}
      />

      <PlayerSurahPickerSheet
        open={surahPickerOpen}
        onClose={() => setSurahPickerOpen(false)}
        selectedSurahNumber={selectedSurahNumber}
        availableRecitationSurahs={availableRecitationSurahs}
        digitsMode={settings.digitsMode}
        onSelectSurah={onSelectSurah}
      />

      <PlayerSleepTimerSheet
        open={sleepSheetOpen}
        onClose={() => setSleepSheetOpen(false)}
        sleepTimer={sleepTimer}
        customSleepMin={customSleepMin}
        digitsMode={settings.digitsMode}
        onChangeCustomSleepMin={setCustomSleepMin}
        onSelectSleepTimer={onSelectSleepTimer}
        onOpenDarkSleepMode={() => useUiStore.getState().setSleepOverlayOpen(true)}
      />

      <SyncCalibrationSheet
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        syncOffsetMs={settings.syncOffsetMs}
        digitsMode={settings.digitsMode}
        onSaveOffset={(offsetMs) => updateSettings({ syncOffsetMs: offsetMs })}
      />

      {shareVerse && (
        <ShareCardModal
          verse={shareVerse}
          reciterName={reciterProfile.name}
          rewaya={currentRecitation?.rewaya}
          onClose={() => setShareVerse(null)}
        />
      )}

      {!currentRecitation && !surahPickerOpen && recitations.length === 0 && (
        <div className="sr-only">
          <EmptyState title="جاري التحميل" />
        </div>
      )}
    </div>
  );
};
