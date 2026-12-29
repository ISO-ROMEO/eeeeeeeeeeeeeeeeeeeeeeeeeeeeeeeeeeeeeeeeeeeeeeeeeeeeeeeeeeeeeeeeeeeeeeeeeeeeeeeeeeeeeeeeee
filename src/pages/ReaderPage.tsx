import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { QuranVerse, RecitationTiming } from '../types';
import { BASMALAH_TEXT, getSurahMeta, getSurahVerses } from '../data/quranData';
import { syncEngine } from '../engines';
import { triggerHaptic } from '../platform';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  Button,
  IconButton,
  ScreenHeader,
  Segmented,
  Surface,
} from '../design/ui';
import { ShareCardModal, type ShareVerseInput } from '../components/ShareCardModal';
import { getLegalFontOption } from '../services/legalConfig';
import {
  usePlayerStore,
  useUiStore,
  useUserDataStore,
} from '../stores';
import {
  LINE_SPACING_KEY,
  PAPER_TONE_KEY,
  ReaderDisplaySheet,
  ReaderPageNavDeck,
  ReaderPagePickerSheet,
  ReaderVerseSheet,
  WORD_TRACK_KEY,
  normalizeReaderMode,
  readLocalPref,
  saveLastRead,
  type LineSpacing,
  type PaperTone,
} from '../features/reader';

interface ReaderPageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean) => void;
  onTogglePlayPause: () => void;
  onSeekSec: (sec: number) => void;
}

export const ReaderPage: React.FC<ReaderPageProps> = ({
  onSelectSurah,
  onTogglePlayPause,
  onSeekSec,
}) => {
  const { surah } = useParams();
  const navigate = useNavigate();

  const parsedSurah = Number(surah);
  const surahNumber =
    Number.isInteger(parsedSurah) && parsedSurah >= 1 && parsedSurah <= 114
      ? parsedSurah
      : 1;

  const recitations = usePlayerStore((s) => s.recitations);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const selectedSurahNumber = usePlayerStore((s) => s.selectedSurahNumber);
  const deepLinkAyah = usePlayerStore((s) => s.deepLinkAyah);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setDeepLinkAyah = usePlayerStore((s) => s.setDeepLinkAyah);
  const setSelectedSurahNumber = usePlayerStore((s) => s.setSelectedSurahNumber);
  const readingFontCss = useMemo(
    () => getLegalFontOption(makerConfig.readingFontFamily || 'amiri_quran').cssFamily,
    [makerConfig.readingFontFamily]
  );

  const settings = useUserDataStore((s) => s.settings);
  const bookmarks = useUserDataStore((s) => s.bookmarks);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const addBookmark = useUserDataStore((s) => s.addBookmark);
  const removeBookmark = useUserDataStore((s) => s.removeBookmark);
  const showToast = useUiStore((s) => s.showToast);

  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [displaySheetOpen, setDisplaySheetOpen] = useState(false);
  const [pagePickerOpen, setPagePickerOpen] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<QuranVerse | null>(null);
  const [shareVerse, setShareVerse] = useState<ShareVerseInput | null>(null);
  const [userScrolledAway, setUserScrolledAway] = useState(false);
  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [timingSource, setTimingSource] = useState<RecitationTiming['source'] | null>(null);

  const [paperTone, setPaperTone] = useState<PaperTone>(() =>
    readLocalPref(PAPER_TONE_KEY, 'default', ['default', 'parchment', 'sepia', 'night'])
  );
  const [lineSpacing, setLineSpacing] = useState<LineSpacing>(() =>
    readLocalPref(LINE_SPACING_KEY, 'relaxed', ['normal', 'relaxed', 'airy'])
  );
  const [wordTrackingEnabled, setWordTrackingEnabled] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem(WORD_TRACK_KEY);
      return val === null ? true : val === 'true';
    } catch {
      return true;
    }
  });

  const containerRef = useRef<HTMLElement | null>(null);
  const playFromVerseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (playFromVerseTimerRef.current !== null) {
        window.clearTimeout(playFromVerseTimerRef.current);
        playFromVerseTimerRef.current = null;
      }
    };
  }, []);

  const surahMeta = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);
  const mode = normalizeReaderMode(settings.readingMode);

  const [activePage, setActivePage] = useState<number>(surahMeta.startPage);
  const [focusedAyahIdx, setFocusedAyahIdx] = useState<number>(0);

  const surahRecitation = useMemo(
    () =>
      recitations.find((r) => r.surahNumber === surahNumber && r.status !== 'draft') ||
      null,
    [recitations, surahNumber]
  );

  const isCurrentPlayingSurah = selectedSurahNumber === surahNumber;
  const shouldHighlightWords = Boolean(
    isCurrentPlayingSurah && wordTrackingEnabled && timingSource !== null
  );

  // When navigating directly to /read/:surah while idle (e.g. from Tafsir, bookmarks, or links),
  // keep selectedSurahNumber aligned so MiniPlayer never lingers showing Surah 76 under another surah.
  useEffect(() => {
    const state = usePlayerStore.getState();
    if (!state.isPlaying && state.selectedSurahNumber !== surahNumber) {
      setSelectedSurahNumber(surahNumber);
    }
  }, [surahNumber, setSelectedSurahNumber]);

  const bookmarkedAyahSet = useMemo(() => {
    const set = new Set<number>();
    for (const b of bookmarks) {
      if (b.surahNumber === surahNumber) set.add(b.ayahNumber);
    }
    return set;
  }, [bookmarks, surahNumber]);

  const handlePaperToneChange = (next: PaperTone) => {
    setPaperTone(next);
    try {
      localStorage.setItem(PAPER_TONE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleLineSpacingChange = (next: LineSpacing) => {
    setLineSpacing(next);
    try {
      localStorage.setItem(LINE_SPACING_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleWordTrackingChange = (next: boolean) => {
    setWordTrackingEnabled(next);
    try {
      localStorage.setItem(WORD_TRACK_KEY, String(next));
    } catch {
      // ignore
    }
  };

  // Load verified Quran verses for this surah
  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedVerse(null);
    getSurahVerses(surahNumber)
      .then((loaded) => {
        if (!active) return;
        setVerses(loaded);
        setLoading(false);
        const targetAyah = deepLinkAyah
          ? loaded.find((v) => v.id === deepLinkAyah)
          : loaded[0];
        if (targetAyah) {
          setActivePage(targetAyah.page);
          setFocusedAyahIdx(Math.max(0, loaded.findIndex((v) => v.id === targetAyah.id)));
          saveLastRead(surahNumber, surahMeta.name, targetAyah.id, targetAyah.page);
        } else {
          setActivePage(surahMeta.startPage);
          setFocusedAyahIdx(0);
          saveLastRead(surahNumber, surahMeta.name, 1, surahMeta.startPage);
        }
      })
      .catch((err) => {
        console.warn('[ReaderPage] getSurahVerses failed:', err);
        if (active) {
          setLoading(false);
          showToast('تعذّر تحميل آيات السورة حاليًا', 'danger');
        }
      });
    return () => {
      active = false;
    };
  }, [surahNumber, surahMeta.name, surahMeta.startPage, deepLinkAyah]);

  // Save reading position whenever page or focused ayah changes
  useEffect(() => {
    if (verses.length === 0) return;
    if (mode === 'ayah') {
      const v = verses[focusedAyahIdx];
      if (v) saveLastRead(surahNumber, surahMeta.name, v.id, v.page);
    } else if (mode === 'pages') {
      const firstOnPage = verses.find((v) => v.page === activePage);
      if (firstOnPage) saveLastRead(surahNumber, surahMeta.name, firstOnPage.id, activePage);
    }
  }, [mode, activePage, focusedAyahIdx, verses, surahNumber, surahMeta.name]);

  // Scroll to deep-linked ayah after verses render
  useEffect(() => {
    if (loading || !deepLinkAyah || !containerRef.current) return;
    const targetEl = containerRef.current.querySelector<HTMLElement>(
      `[data-ayah-el="${deepLinkAyah}"]`
    );
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setDeepLinkAyah(null);
    }
  }, [loading, deepLinkAyah, mode, activePage, setDeepLinkAyah]);

  // Attach syncEngine container when this surah is the active audio surah
  useEffect(() => {
    if (loading || !isCurrentPlayingSurah || !containerRef.current) {
      syncEngine.attachContainer(null);
      return undefined;
    }
    syncEngine.attachContainer(containerRef.current);
    syncEngine.evaluateOnce();
    return () => syncEngine.attachContainer(null);
  }, [loading, isCurrentPlayingSurah, mode, activePage, focusedAyahIdx, shouldHighlightWords]);

  // Watch active ayah, timing source, and scroll-away state from syncEngine
  useEffect(() => {
    const unsubAyah = syncEngine.subscribeActiveAyah((ayah) => {
      setActiveAyah(isCurrentPlayingSurah ? ayah : null);
    });
    const unsubSource = syncEngine.subscribeTimingSource((src) => {
      setTimingSource(isCurrentPlayingSurah ? src : null);
    });
    const unsubAway = syncEngine.subscribeScrollAway(setUserScrolledAway);
    return () => {
      unsubAyah();
      unsubSource();
      unsubAway();
    };
  }, [isCurrentPlayingSurah]);

  // Auto-advance page or single ayah view when activeAyah moves during playback
  useEffect(() => {
    if (!isCurrentPlayingSurah || !isPlaying || !activeAyah || !settings.autoScrollToAyah) {
      return;
    }
    const foundIdx = verses.findIndex((v) => v.id === activeAyah);
    if (foundIdx === -1) return;
    const v = verses[foundIdx];
    if (mode === 'pages' && v.page !== activePage) {
      setActivePage(v.page);
    } else if (mode === 'ayah' && foundIdx !== focusedAyahIdx) {
      setFocusedAyahIdx(foundIdx);
    }
  }, [
    activeAyah,
    isCurrentPlayingSurah,
    isPlaying,
    settings.autoScrollToAyah,
    verses,
    mode,
    activePage,
    focusedAyahIdx,
  ]);

  // Keyboard navigation on desktop (Left/Right arrows in RTL)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (displaySheetOpen || selectedVerse || shareVerse) return;
      if (mode === 'pages') {
        if (e.key === 'ArrowLeft') {
          setActivePage((p) => Math.min(surahMeta.endPage, p + 1));
        } else if (e.key === 'ArrowRight') {
          setActivePage((p) => Math.max(surahMeta.startPage, p - 1));
        }
      } else if (mode === 'ayah') {
        if (e.key === 'ArrowLeft') {
          setFocusedAyahIdx((i) => Math.min(verses.length - 1, i + 1));
        } else if (e.key === 'ArrowRight') {
          setFocusedAyahIdx((i) => Math.max(0, i - 1));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, surahMeta.startPage, surahMeta.endPage, verses.length, displaySheetOpen, selectedVerse, shareVerse]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    for (let p = surahMeta.startPage; p <= surahMeta.endPage; p++) {
      pages.push(p);
    }
    return pages;
  }, [surahMeta.startPage, surahMeta.endPage]);

  const currentPageVerses = useMemo(() => {
    if (mode !== 'pages') return verses;
    return verses.filter((v) => v.page === activePage);
  }, [mode, verses, activePage]);

  const currentSingleVerse = verses[focusedAyahIdx] || verses[0] || null;

  const progressPct = useMemo(() => {
    if (verses.length === 0) return 0;
    if (mode === 'pages' && pageNumbers.length > 0) {
      const idx = Math.max(0, pageNumbers.indexOf(activePage));
      return Math.round(((idx + 1) / pageNumbers.length) * 100);
    }
    if (mode === 'ayah') {
      return Math.round(((focusedAyahIdx + 1) / verses.length) * 100);
    }
    if (activeAyah && isCurrentPlayingSurah) {
      return Math.round((activeAyah / verses.length) * 100);
    }
    return 0;
  }, [mode, pageNumbers, activePage, focusedAyahIdx, verses.length, activeAyah, isCurrentPlayingSurah]);

  const paperClass =
    paperTone === 'parchment'
      ? 'mushaf-paper-parchment'
      : paperTone === 'sepia'
        ? 'mushaf-paper-sepia'
        : paperTone === 'night'
          ? 'mushaf-paper-night'
          : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]';

  const lineHeightValue =
    lineSpacing === 'normal' ? 2.05 : lineSpacing === 'airy' ? 2.75 : 2.38;

  const handleHeaderPlayToggle = () => {
    if (!surahRecitation?.audioUrl) {
      showToast('لا يوجد تسجيل صوتي منشور لهذه السورة حاليًا', 'info');
      return;
    }
    if (isCurrentPlayingSurah) {
      onTogglePlayPause();
    } else {
      onSelectSurah(surahNumber, true);
    }
  };

  const handlePlayFromVerse = (verse: QuranVerse) => {
    if (!surahRecitation?.audioUrl) {
      showToast('لا يتوفر تسجيل صوتي لهذه السورة', 'info');
      return;
    }
    const wasSameSurah = isCurrentPlayingSurah;
    if (!wasSameSurah) {
      onSelectSurah(surahNumber, true);
    }
    if (playFromVerseTimerRef.current !== null) {
      window.clearTimeout(playFromVerseTimerRef.current);
    }
    playFromVerseTimerRef.current = window.setTimeout(
      () => {
        playFromVerseTimerRef.current = null;
        const segStart = syncEngine.getSegmentStartSec(verse.id);
        if (segStart !== null) {
          onSeekSec(segStart);
          if (!isPlaying && wasSameSurah) onTogglePlayPause();
          showToast(
            `تشغيل من الآية ${toArabicDigits(verse.id, settings.digitsMode)}`,
            'info'
          );
        } else if (wasSameSurah && !isPlaying) {
          onTogglePlayPause();
        }
      },
      wasSameSurah ? 0 : 120
    );
    setSelectedVerse(null);
  };

  const handleNudgeSync = useCallback(
    (deltaMs: number) => {
      const next = Math.max(-4000, Math.min(4000, settings.syncOffsetMs + deltaMs));
      updateSettings({ syncOffsetMs: next });
      triggerHaptic('light', settings.hapticsEnabled);
    },
    [settings.syncOffsetMs, settings.hapticsEnabled, updateSettings]
  );

  const handleToggleBookmarkVerse = (verse: QuranVerse) => {
    const existing = bookmarks.find(
      (b) => b.surahNumber === surahNumber && b.ayahNumber === verse.id
    );
    if (existing) {
      removeBookmark(existing.id);
      showToast('تمت إزالة العلامة المرجعية', 'info');
    } else {
      addBookmark({
        surahNumber,
        ayahNumber: verse.id,
        surahName: surahMeta.name,
      });
      showToast(`تم حفظ علامة على الآية ${toArabicDigits(verse.id, settings.digitsMode)}`, 'success');
    }
    triggerHaptic('medium', settings.hapticsEnabled);
    setSelectedVerse(null);
  };

  const handleCopyVerse = async (verse: QuranVerse) => {
    const formatted = `﴿ ${verse.text} ﴾\n[سورة ${surahMeta.name}: ${toArabicDigits(verse.id, settings.digitsMode)}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      showToast('تم نسخ الآية الكريمة', 'success');
    } catch (err) {
      console.warn('[ReaderPage] clipboard write failed:', err);
      showToast('تعذّر النسخ إلى الحافظة', 'danger');
    }
    setSelectedVerse(null);
  };

  const renderVerseContent = (v: QuranVerse) => {
    // Render individual word spans whenever word tracking is active & surah is compact or near the active ayah
    const shouldRenderWords =
      shouldHighlightWords &&
      (verses.length <= 80 || Math.abs(v.id - (activeAyah ?? 1)) <= 10);

    if (!shouldRenderWords) {
      return `${v.text} `;
    }
    return v.words.map((word, wIdx) => (
      <React.Fragment key={wIdx}>
        <span data-word-el={`${v.id}-${wIdx}`} className="inline">
          {word}
        </span>{' '}
      </React.Fragment>
    ));
  };

  const currentJuz =
    mode === 'pages' && currentPageVerses[0]
      ? currentPageVerses[0].juz
      : mode === 'ayah' && currentSingleVerse
        ? currentSingleVerse.juz
        : surahMeta.startJuz;

  const prevSurahMeta = surahNumber > 1 ? getSurahMeta(surahNumber - 1) : null;
  const nextSurahMeta = surahNumber < 114 ? getSurahMeta(surahNumber + 1) : null;

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title={`سورة ${surahMeta.name}`}
        backTo="/quran"
        action={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDisplaySheetOpen(true)}
              aria-label="إعدادات العرض والخط"
            >
              Aa
            </Button>
            {surahRecitation?.audioUrl && (
              <IconButton
                label={isCurrentPlayingSurah && isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}
                variant="primary"
                onClick={handleHeaderPlayToggle}
              >
                {isCurrentPlayingSurah && isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </IconButton>
            )}
          </>
        }
      />

      {/* Reading progress hairline */}
      <div className="h-[2px] w-full bg-[var(--line)] overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-[var(--gold)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-3xl w-full mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Enhanced Reading Mode Switcher & Quick Controls Card */}
        <div className="p-2.5 rounded-lg bg-[var(--surface)]/92 border border-[var(--line-strong)] shadow-[0_6px_18px_-12px_rgba(6,28,22,0.18)] flex flex-wrap items-center justify-between gap-2.5">
          <Segmented
            value={mode}
            onChange={(next) => updateSettings({ readingMode: next })}
            ariaLabel="نمط عرض المصحف"
            options={[
              { value: 'pages', label: 'صفحات' },
              { value: 'flow', label: 'متصل' },
              { value: 'ayah', label: 'آية' },
            ]}
          />

          <div className="flex items-center gap-2 ms-auto">
            <div className="flex items-center gap-1 rounded-md bg-[var(--surface-2)] border border-[var(--line)] p-0.5">
              <button
                type="button"
                aria-label="تصغير الخط"
                onClick={() =>
                  updateSettings({
                    fontSizeScale: Math.max(0.85, Number((settings.fontSizeScale - 0.1).toFixed(2))),
                  })
                }
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold text-[var(--primary)] px-1 tabular-nums">
                {toArabicDigits(Math.round(settings.fontSizeScale * 100), settings.digitsMode)}%
              </span>
              <button
                type="button"
                aria-label="تكبير الخط"
                onClick={() =>
                  updateSettings({
                    fontSizeScale: Math.min(1.8, Number((settings.fontSizeScale + 0.1).toFixed(2))),
                  })
                }
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink-2)] tabular-nums">
              {surahMeta.revelationType} · {toArabicDigits(surahMeta.ayahCount, settings.digitsMode)}{' '}
              آية · جزء {toArabicDigits(currentJuz, settings.digitsMode)}
            </span>
          </div>
        </div>

        {/* Live Audio Tracking Bar (visible when this surah is active) */}
        {isCurrentPlayingSurah && surahRecitation?.audioUrl && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)]/95 shadow-[var(--shadow-sm)]">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-[var(--gold)] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--ink)] truncate">
                  {activeAyah
                    ? `الآية ${toArabicDigits(activeAyah, settings.digitsMode)} تُتلى الآن`
                    : isPlaying
                      ? 'جاري تتبع التلاوة مع القارئ…'
                      : 'التلاوة متوقفة مؤقتًا'}
                </div>
                <div className="text-xs text-[var(--ink-2)] truncate">
                  {timingSource === 'auto_estimated'
                    ? 'تتبع ذكي تلقائي للآية والكلمة'
                    : timingSource
                      ? 'مزامنة موثّقة دقيقة'
                      : 'اضغط تشغيل لبدء تمييز الآيات'}
                  {settings.syncOffsetMs !== 0 && (
                    <span className="tabular-nums">
                      {' '}
                      · ({settings.syncOffsetMs > 0 ? '+' : ''}
                      {toArabicDigits((settings.syncOffsetMs / 1000).toFixed(1), settings.digitsMode)}ث)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleNudgeSync(-500)}
                aria-label="تقديم التمييز نصف ثانية"
                className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--line)] flex items-center justify-center text-[var(--ink-2)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleNudgeSync(500)}
                aria-label="تأخير التمييز نصف ثانية"
                className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--line)] flex items-center justify-center text-[var(--ink-2)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              {settings.syncOffsetMs !== 0 && (
                <button
                  type="button"
                  onClick={() => updateSettings({ syncOffsetMs: 0 })}
                  aria-label="إعادة ضبط الإزاحة"
                  className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--line)] flex items-center justify-center text-[var(--gold)] hover:border-[var(--gold)] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Upgraded Labeled 3D Pages Navigation Deck */}
        {mode === 'pages' && pageNumbers.length > 1 && (
          <ReaderPageNavDeck
            position="top"
            activePage={activePage}
            startPage={surahMeta.startPage}
            endPage={surahMeta.endPage}
            digitsMode={settings.digitsMode}
            hapticsEnabled={settings.hapticsEnabled}
            onSelectPage={setActivePage}
            onOpenPagePicker={() => setPagePickerOpen(true)}
          />
        )}

        {/* Main Quran Text Area */}
        {loading ? (
          <Surface padding="lg" className="text-center py-14 text-sm text-[var(--ink-2)]">
            جاري فتح المصحف الشريف…
          </Surface>
        ) : mode === 'ayah' && currentSingleVerse ? (
          <div className="space-y-4">
            <div className={`rounded-lg border p-5 sm:p-7 space-y-6 shadow-[var(--shadow-sm)] ${paperClass}`}>
              <div className="flex items-center justify-between text-xs opacity-75 pb-3 border-b border-[var(--line)]">
                <span>
                  الآية {toArabicDigits(currentSingleVerse.id, settings.digitsMode)} من{' '}
                  {toArabicDigits(verses.length, settings.digitsMode)}
                </span>
                <span>
                  صفحة {toArabicDigits(currentSingleVerse.page, settings.digitsMode)} · الجزء{' '}
                  {toArabicDigits(currentSingleVerse.juz, settings.digitsMode)}
                </span>
              </div>

              <article
                ref={containerRef}
                className="font-quran text-center py-4 allow-select"
                style={{
                  fontFamily: readingFontCss,
                  fontSize: `calc(1.65rem * ${settings.fontSizeScale})`,
                  lineHeight: lineHeightValue,
                }}
              >
                <span data-ayah-el={currentSingleVerse.id} className="px-2 py-1 inline">
                  {renderVerseContent(currentSingleVerse)}
                  <span className="font-amiri text-[0.78em] text-[var(--gold)] font-semibold">
                    ﴿{toArabicDigits(currentSingleVerse.id, settings.digitsMode)}﴾
                  </span>
                </span>
              </article>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-[var(--line)]">
                {surahRecitation?.audioUrl && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Play className="w-4 h-4" />}
                    onClick={() => handlePlayFromVerse(currentSingleVerse)}
                  >
                    استماع من الآية
                  </Button>
                )}
                <Button
                  variant={bookmarkedAyahSet.has(currentSingleVerse.id) ? 'primary' : 'secondary'}
                  size="sm"
                  icon={<Bookmark className="w-4 h-4" />}
                  onClick={() => handleToggleBookmarkVerse(currentSingleVerse)}
                >
                  علامة
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Copy className="w-4 h-4" />}
                  onClick={() => handleCopyVerse(currentSingleVerse)}
                >
                  نسخ
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Share2 className="w-4 h-4" />}
                  onClick={() =>
                    setShareVerse({
                      surahNumber,
                      surahName: surahMeta.name,
                      ayahNumber: currentSingleVerse.id,
                      text: currentSingleVerse.text,
                    })
                  }
                >
                  مشاركة
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 p-2 rounded-lg bg-[var(--surface)]/95 border border-[var(--gold)]/38 shadow-[0_8px_22px_-12px_rgba(6,28,22,0.22)]">
              <button
                type="button"
                disabled={focusedAyahIdx <= 0}
                onClick={() => {
                  triggerHaptic('light', settings.hapticsEnabled);
                  setFocusedAyahIdx((i) => Math.max(0, i - 1));
                }}
                className="miniplayer-ctrl-btn min-h-[50px] px-2.5 sm:px-3.5 py-1.5 rounded-md flex items-center justify-start gap-2 text-start text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0"
              >
                <span className="w-7 h-7 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4.5 h-4.5" strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex flex-col leading-tight">
                  <span className="text-xs sm:text-xs font-semibold truncate">الآية السابقة</span>
                  <span className="text-xs font-medium text-[var(--ink-2)] tabular-nums truncate">
                    {focusedAyahIdx > 0
                      ? `آية ${toArabicDigits(verses[focusedAyahIdx - 1]?.id ?? focusedAyahIdx, settings.digitsMode)}`
                      : 'بداية السورة'}
                  </span>
                </span>
              </button>

              <span className="px-3 py-1.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--primary)] tabular-nums whitespace-nowrap">
                {toArabicDigits(currentSingleVerse.id, settings.digitsMode)} / {toArabicDigits(verses.length, settings.digitsMode)}
              </span>

              <button
                type="button"
                disabled={focusedAyahIdx >= verses.length - 1}
                onClick={() => {
                  triggerHaptic('light', settings.hapticsEnabled);
                  setFocusedAyahIdx((i) => Math.min(verses.length - 1, i + 1));
                }}
                className={`min-h-[50px] px-2.5 sm:px-3.5 py-1.5 rounded-md flex items-center justify-end gap-2 text-end disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0 ${
                  focusedAyahIdx < verses.length - 1
                    ? 'btn-3d-emerald'
                    : 'miniplayer-ctrl-btn text-[var(--ink-2)]'
                }`}
              >
                <span className="min-w-0 flex flex-col leading-tight">
                  <span className="text-xs sm:text-xs font-semibold truncate">الآية التالية</span>
                  <span
                    className={`text-xs font-medium tabular-nums truncate ${
                      focusedAyahIdx < verses.length - 1 ? 'text-[#FFF4D2]/90' : 'text-[var(--ink-2)]'
                    }`}
                  >
                    {focusedAyahIdx < verses.length - 1
                      ? `آية ${toArabicDigits(verses[focusedAyahIdx + 1]?.id ?? focusedAyahIdx + 2, settings.digitsMode)}`
                      : 'نهاية السورة'}
                  </span>
                </span>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    focusedAyahIdx < verses.length - 1
                      ? 'bg-white/18 text-[#FFF4D2]'
                      : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                  }`}
                >
                  <ChevronLeft className="w-4.5 h-4.5" strokeWidth={2.4} />
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`rounded-lg border-2 border-[var(--gold)]/38 overflow-hidden shadow-[0_14px_34px_-18px_rgba(6,28,22,0.28)] ${paperClass}`}>
            {/* Top Illuminated Mushaf Page Ribbon */}
            <div className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold border-b border-[var(--gold)]/28 bg-gradient-to-l from-[var(--primary-tint)]/55 via-transparent to-[var(--primary-tint)]/55">
              <span>الجزء {toArabicDigits(currentJuz, settings.digitsMode)}</span>
              <span className="font-amiri text-sm">سورة {surahMeta.name}</span>
              <span>
                {mode === 'pages'
                  ? `ص ${toArabicDigits(activePage, settings.digitsMode)}`
                  : `${toArabicDigits(surahMeta.ayahCount, settings.digitsMode)} آية`}
              </span>
            </div>

            <div className="p-4 sm:p-7 space-y-5">
              {/* Ornamental Surah Header Banner */}
              {(activePage === surahMeta.startPage || mode === 'flow') && (
                <div className="space-y-4">
                  <div className="relative rounded-lg border border-[var(--gold)]/45 px-4 py-3.5 text-center bg-gradient-to-r from-transparent via-[var(--primary-tint)] to-transparent">
                    <div className="flex items-center justify-center gap-3">
                      <span className="h-px flex-1 max-w-[60px] bg-[var(--gold)]/60" aria-hidden="true" />
                      <h2 className="font-amiri text-2xl sm:text-3xl font-semibold text-[var(--primary)]">
                        سورة {surahMeta.name}
                      </h2>
                      <span className="h-px flex-1 max-w-[60px] bg-[var(--gold)]/60" aria-hidden="true" />
                    </div>
                    <p className="text-xs opacity-75 mt-1">
                      {surahMeta.revelationType} · {toArabicDigits(surahMeta.ayahCount, settings.digitsMode)} آية
                      {surahRecitation?.audioUrl ? ' · متوفرة بصوت القارئ' : ''}
                    </p>
                  </div>

                  {surahMeta.hasBasmalahHeader && (
                    <p
                      className="font-quran text-center text-[var(--primary)]"
                      style={{
                        fontFamily: readingFontCss,
                        fontSize: `calc(1.38rem * ${settings.fontSizeScale})`,
                      }}
                    >
                      {BASMALAH_TEXT}
                    </p>
                  )}
                </div>
              )}

              {/* Quran Text Block with Direct DOM Live Sync */}
              <article
                ref={containerRef}
                className="font-quran text-justify allow-select"
                style={{
                  fontFamily: readingFontCss,
                  fontSize: `calc(1.42rem * ${settings.fontSizeScale})`,
                  lineHeight: lineHeightValue,
                }}
              >
                {(mode === 'pages' ? currentPageVerses : verses).map((v) => {
                  const isMarked = bookmarkedAyahSet.has(v.id);
                  return (
                    <span
                      key={v.id}
                      data-ayah-el={v.id}
                      onClick={() => setSelectedVerse(v)}
                      className="inline px-1 cursor-pointer transition-colors duration-150 hover:bg-[var(--primary-tint)]/60 rounded-md"
                    >
                      {renderVerseContent(v)}
                      <span
                        className={`font-amiri text-[0.78em] mx-0.5 select-none ${
                          isMarked
                            ? 'text-[var(--gold)] font-semibold'
                            : 'text-[var(--primary)] opacity-90'
                        }`}
                      >
                        ﴿{toArabicDigits(v.id, settings.digitsMode)}﴾
                      </span>{' '}
                    </span>
                  );
                })}
              </article>

              {/* Bottom Ornamental Page Footer */}
              <div className="pt-3 border-t border-[var(--line)] flex items-center justify-center">
                <span className="text-xs font-amiri font-semibold opacity-75 tabular-nums">
                  {mode === 'pages'
                    ? `— ${toArabicDigits(activePage, settings.digitsMode)} —`
                    : `— نهاية سورة ${surahMeta.name} —`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Pages Navigation Deck (turn page comfortably after reading!) */}
        {mode === 'pages' && pageNumbers.length > 1 && (
          <ReaderPageNavDeck
            position="bottom"
            activePage={activePage}
            startPage={surahMeta.startPage}
            endPage={surahMeta.endPage}
            digitsMode={settings.digitsMode}
            hapticsEnabled={settings.hapticsEnabled}
            onSelectPage={setActivePage}
            onOpenPagePicker={() => setPagePickerOpen(true)}
          />
        )}

        {/* Next / Previous Surah Footer Cards */}
        <div className="grid grid-cols-2 gap-2.5 pt-2 pb-6">
          <button
            type="button"
            disabled={!prevSurahMeta}
            onClick={() => prevSurahMeta && navigate(`/read/${prevSurahMeta.number}`)}
            className="miniplayer-ctrl-btn min-h-[54px] px-3 py-2 rounded-lg flex items-center justify-start gap-2.5 text-start text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0"
          >
            <ChevronRight className="w-4.5 h-4.5 text-[var(--primary)] shrink-0" strokeWidth={2.4} />
            <span className="min-w-0 flex flex-col leading-tight">
              <span className="text-xs font-semibold text-[var(--ink-2)]">السورة السابقة</span>
              <span className="font-amiri text-sm font-bold text-[var(--ink)] truncate">
                {prevSurahMeta ? `سورة ${prevSurahMeta.name}` : 'بداية المصحف'}
              </span>
            </span>
          </button>

          <button
            type="button"
            disabled={!nextSurahMeta}
            onClick={() => nextSurahMeta && navigate(`/read/${nextSurahMeta.number}`)}
            className="miniplayer-ctrl-btn min-h-[54px] px-3 py-2 rounded-lg flex items-center justify-end gap-2.5 text-end text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0"
          >
            <span className="min-w-0 flex flex-col leading-tight">
              <span className="text-xs font-semibold text-[var(--ink-2)]">السورة التالية</span>
              <span className="font-amiri text-sm font-bold text-[var(--ink)] truncate">
                {nextSurahMeta ? `سورة ${nextSurahMeta.name}` : 'نهاية المصحف'}
              </span>
            </span>
            <ChevronLeft className="w-4.5 h-4.5 text-[var(--primary)] shrink-0" strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* Floating Return to Active Ayah Button */}
      {userScrolledAway && isCurrentPlayingSurah && isPlaying && (
        <div className="hide-when-keyboard fixed bottom-[calc(var(--bottom-chrome)+var(--miniplayer-height)+var(--safe-bottom)+1rem)] lg:bottom-[calc(var(--miniplayer-height)+1.5rem)] inset-x-0 lg:ps-[var(--rail-width)] flex justify-center pointer-events-none z-20">
          <div className="pointer-events-auto">
            <Button
              variant="primary"
              size="sm"
              className="shadow-[var(--shadow-lg)]"
              onClick={() => syncEngine.scrollToCurrentAyah()}
            >
              العودة للآية الجارية
            </Button>
          </div>
        </div>
      )}

      <ReaderDisplaySheet
        open={displaySheetOpen}
        onClose={() => setDisplaySheetOpen(false)}
        paperClass={paperClass}
        readingFontCss={readingFontCss}
        fontSizeScale={settings.fontSizeScale}
        lineHeightValue={lineHeightValue}
        paperTone={paperTone}
        lineSpacing={lineSpacing}
        digitsMode={settings.digitsMode}
        syncOffsetMs={settings.syncOffsetMs}
        wordTrackingEnabled={wordTrackingEnabled}
        autoScrollToAyah={settings.autoScrollToAyah}
        onChangeFontSizeScale={(val) => updateSettings({ fontSizeScale: val })}
        onChangePaperTone={handlePaperToneChange}
        onChangeLineSpacing={handleLineSpacingChange}
        onChangeDigitsMode={(val) => updateSettings({ digitsMode: val })}
        onChangeSyncOffsetMs={(val) => updateSettings({ syncOffsetMs: val })}
        onChangeWordTracking={handleWordTrackingChange}
        onChangeAutoScroll={(checked) => updateSettings({ autoScrollToAyah: checked })}
      />

      <ReaderVerseSheet
        verse={selectedVerse}
        surahName={surahMeta.name}
        readingFontCss={readingFontCss}
        digitsMode={settings.digitsMode}
        hasAudio={Boolean(surahRecitation?.audioUrl)}
        isBookmarked={Boolean(selectedVerse && bookmarkedAyahSet.has(selectedVerse.id))}
        onClose={() => setSelectedVerse(null)}
        onPlayFromVerse={handlePlayFromVerse}
        onToggleBookmark={handleToggleBookmarkVerse}
        onCopyVerse={handleCopyVerse}
        onShareVerse={(target) => {
          setSelectedVerse(null);
          setShareVerse({
            surahNumber,
            surahName: surahMeta.name,
            ayahNumber: target.id,
            text: target.text,
          });
        }}
      />

      <ReaderPagePickerSheet
        open={pagePickerOpen}
        onClose={() => setPagePickerOpen(false)}
        surahName={surahMeta.name}
        startPage={surahMeta.startPage}
        endPage={surahMeta.endPage}
        pageNumbers={pageNumbers}
        activePage={activePage}
        digitsMode={settings.digitsMode}
        hapticsEnabled={settings.hapticsEnabled}
        onSelectPage={setActivePage}
      />

      {shareVerse && (
        <ShareCardModal
          verse={shareVerse}
          reciterName={reciterProfile.name}
          rewaya={surahRecitation?.rewaya}
          onClose={() => setShareVerse(null)}
        />
      )}
    </div>
  );
};
