import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { requestDeleteConfirmation } from '../components/ConfirmSheet';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Loader2,
  Search,
  Share2,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { SURAHS_META, getSurahMeta, getSurahVerses } from '../data/quranData';
import type { QuranVerse } from '../types';
import {
  ARABIC_TAFSIR_EDITIONS,
  downloadFullTafsirEdition,
  fetchSurahTafsir,
  type TafsirAyahEntry,
} from '../services/tafsirService';
import {
  deleteTafsirEdition,
  formatBytesArabic,
  listDownloadedTafsirSummary,
} from '../services/islamicLibraryStore';
import { triggerHaptic } from '../platform';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { shareUniversalItem } from '../utils/universalShare';
import { Button, Chip, EmptyState, ScreenHeader, Sheet, Surface } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

type FontScale = 'sm' | 'md' | 'lg';

const FONT_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-[15px] leading-[1.95]',
  md: 'text-[17px] leading-[2.05]',
  lg: 'text-[20px] leading-[2.15]',
};

const AYAH_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-[20px] leading-[2.1]',
  md: 'text-[24px] leading-[2.2]',
  lg: 'text-[28px] leading-[2.3]',
};

const TAFSIR_PREFS_KEY = 'fh_tafsir_prefs_v1';

function loadTafsirPrefs(): { editionSlug: string; surahNumber: number; fontScale: FontScale } {
  const fallback = {
    editionSlug: ARABIC_TAFSIR_EDITIONS[0].slug,
    surahNumber: 1,
    fontScale: 'md' as FontScale,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(TAFSIR_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<typeof fallback>;
    const validEdition = ARABIC_TAFSIR_EDITIONS.some((e) => e.slug === parsed.editionSlug)
      ? String(parsed.editionSlug)
      : fallback.editionSlug;
    const validSurah =
      Number.isInteger(parsed.surahNumber) &&
      Number(parsed.surahNumber) >= 1 &&
      Number(parsed.surahNumber) <= 114
        ? Number(parsed.surahNumber)
        : 1;
    const validFont: FontScale =
      parsed.fontScale === 'sm' || parsed.fontScale === 'md' || parsed.fontScale === 'lg'
        ? parsed.fontScale
        : 'md';
    return { editionSlug: validEdition, surahNumber: validSurah, fontScale: validFont };
  } catch {
    return fallback;
  }
}

export const TafsirPage: React.FC = () => {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const initialPrefs = useMemo(() => loadTafsirPrefs(), []);
  const [editionSlug, setEditionSlug] = useState(initialPrefs.editionSlug);
  const [surahNumber, setSurahNumber] = useState(initialPrefs.surahNumber);
  const [fontScale, setFontScale] = useState<FontScale>(initialPrefs.fontScale);

  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [tafsirAyahs, setTafsirAyahs] = useState<TafsirAyahEntry[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [surahPickerOpen, setSurahPickerOpen] = useState(false);
  const [surahSearch, setSurahSearch] = useState('');
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const [summary, setSummary] = useState<Record<string, { surahs: number[]; bytes: number }>>({});
  const [downloadingSlug, setDownloadingSlug] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 114,
  });
  const abortRef = useRef<AbortController | null>(null);
  const loadReqIdRef = useRef(0);
  const copiedTimerRef = useRef<number | null>(null);

  const activeEdition = useMemo(
    () =>
      ARABIC_TAFSIR_EDITIONS.find((e) => e.slug === editionSlug) || ARABIC_TAFSIR_EDITIONS[0],
    [editionSlug]
  );
  const activeSurahMeta = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);

  const refreshSummary = useCallback(async () => {
    const next = await listDownloadedTafsirSummary();
    setSummary(next);
  }, []);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        TAFSIR_PREFS_KEY,
        JSON.stringify({ editionSlug, surahNumber, fontScale })
      );
    } catch {
      // ignore
    }
  }, [editionSlug, surahNumber, fontScale]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
    };
  }, []);

  const loadCurrent = useCallback(async () => {
    const reqId = ++loadReqIdRef.current;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [loadedVerses, loadedTafsir] = await Promise.all([
        getSurahVerses(surahNumber),
        fetchSurahTafsir(editionSlug, surahNumber),
      ]);
      if (loadReqIdRef.current !== reqId) return;
      setVerses(loadedVerses);
      setTafsirAyahs(loadedTafsir.ayahs);
      setFromCache(loadedTafsir.fromCache);
      if (!loadedTafsir.fromCache) {
        void refreshSummary();
      }
    } catch (err) {
      if (loadReqIdRef.current !== reqId) return;
      console.warn('[TafsirPage] loadCurrent failed:', err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'تعذّر تحميل التفسير حاليًا. تحقق من الاتصال أو نزّل التفسير للاستخدام دون إنترنت.'
      );
      setTafsirAyahs([]);
    } finally {
      if (loadReqIdRef.current === reqId) setLoading(false);
    }
  }, [editionSlug, surahNumber, refreshSummary]);

  useEffect(() => {
    void loadCurrent();
  }, [loadCurrent]);

  const tafsirMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const item of tafsirAyahs) {
      m.set(item.ayah, item.text);
    }
    return m;
  }, [tafsirAyahs]);

  const filteredEntries = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    const list = verses.map((v) => ({
      ayah: v.id,
      quranText: v.text,
      tafsirText: tafsirMap.get(v.id) || '',
    }));
    if (!norm) return list;
    return list.filter(
      (entry) =>
        normalizeArabicForSearch(entry.quranText).includes(norm) ||
        normalizeArabicForSearch(entry.tafsirText).includes(norm) ||
        String(entry.ayah) === searchQuery.trim()
    );
  }, [verses, tafsirMap, searchQuery]);

  const filteredSurahs = useMemo(() => {
    const norm = normalizeArabicForSearch(surahSearch);
    if (!norm) return SURAHS_META;
    return SURAHS_META.filter(
      (s) =>
        normalizeArabicForSearch(s.name).includes(norm) ||
        normalizeArabicForSearch(s.transliteration).includes(norm) ||
        String(s.number) === surahSearch.trim()
    );
  }, [surahSearch]);

  const editionStats = summary[activeEdition.slug];
  const cachedSurahsCount = editionStats?.surahs.length || 0;
  const cachedBytes = editionStats?.bytes || 0;
  const isFullyOffline = cachedSurahsCount >= 114;
  const isDownloadingThis = downloadingSlug === activeEdition.slug;

  const handleDownloadFull = async () => {
    if (downloadingSlug) return;
    triggerHaptic('medium', settings.hapticsEnabled);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setDownloadingSlug(activeEdition.slug);
    const existingSet = new Set(summary[activeEdition.slug]?.surahs || []);
    setDownloadProgress({ done: existingSet.size, total: 114 });

    try {
      const res = await downloadFullTafsirEdition(
        activeEdition.slug,
        existingSet,
        (done, total) => setDownloadProgress({ done, total }),
        ctrl.signal
      );

      await refreshSummary();

      if (ctrl.signal.aborted) {
        showToast('تم إيقاف تنزيل التفسير مؤقتًا. السور المحمّلة محفوظة.', 'info');
      } else if (res.failed === 0) {
        showToast(`اكتمل تنزيل ${activeEdition.name} بالكامل للعمل دون إنترنت.`, 'success');
      } else {
        showToast(
          `حُفظت ${toArabicDigits(114 - res.failed, settings.digitsMode)} سورة، وتعذّر ${toArabicDigits(res.failed, settings.digitsMode)} سورة. أعد المحاولة لاحقًا.`,
          'warning'
        );
      }
    } catch (err) {
      console.warn('[TafsirPage] downloadFullTafsirEdition failed:', err);
      showToast('تعذّر إكمال تنزيل التفسير حاليًا.', 'danger');
    } finally {
      abortRef.current = null;
      setDownloadingSlug(null);
    }
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
  };

  const handleDeleteEdition = () => {
    triggerHaptic('light', settings.hapticsEnabled);
    requestDeleteConfirmation({
      itemName: activeEdition.name,
      description: 'سيُحذف التفسير من الذاكرة المحلية على جهازك فقط.',
      onConfirm: async () => {
        try {
          await deleteTafsirEdition(activeEdition.slug);
          await refreshSummary();
          setFromCache(false);
          showToast(`حُذفت نسخة ${activeEdition.name} من الذاكرة المحلية.`, 'info');
        } catch (err) {
          console.warn('[TafsirPage] deleteTafsirEdition failed:', err);
          showToast('تعذّر حذف التفسير من الذاكرة المحلية.', 'danger');
        }
      },
    });
  };

  const handleCopyAyah = async (ayahNum: number, quranText: string, tafsirText: string) => {
    const payload = `﴿ ${quranText} ﴾\n[سورة ${activeSurahMeta.name} — الآية ${toArabicDigits(ayahNum, settings.digitsMode)}]\n\n${activeEdition.name}:\n${tafsirText}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedAyah(ayahNum);
      showToast('تم نسخ الآية مع التفسير', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedAyah((cur) => (cur === ayahNum ? null : cur));
      }, 1800);
    } catch (err) {
      console.warn('[TafsirPage] clipboard write failed:', err);
      showToast('تعذّر النسخ التلقائي على هذا الجهاز', 'warning');
    }
  };

  const handleShareAyah = async (ayahNum: number, quranText: string, tafsirText: string) => {
    const res = await shareUniversalItem({
      type: 'ayah',
      surahNumber,
      ayahNumber: ayahNum,
      surahName: activeSurahMeta.name,
      text: `${quranText}\n\n${activeEdition.name}: ${tafsirText.slice(0, 420)}`,
    });
    if (res === 'copied') {
      setCopiedAyah(ayahNum);
      showToast('تم نسخ التفسير للمشاركة', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedAyah((cur) => (cur === ayahNum ? null : cur));
      }, 1800);
    } else if (res === 'failed') {
      await handleCopyAyah(ayahNum, quranText, tafsirText);
    }
  };

  const downloadPct = Math.min(100, Math.round((downloadProgress.done / 114) * 100));

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="مكتبة التفاسير"
        backTo="/more"
        action={
          <div className="flex items-center gap-1 bg-[var(--surface-2)] border border-[var(--line)] rounded-md p-0.5">
            {(['sm', 'md', 'lg'] as FontScale[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => setFontScale(s)}
                aria-label={idx === 0 ? 'خط صغير' : idx === 1 ? 'خط متوسط' : 'خط كبير'}
                aria-pressed={fontScale === s}
                className={`min-w-[30px] h-7 rounded-sm px-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  fontScale === s
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                {idx === 0 ? 'عـ' : idx === 1 ? 'ع' : 'ع+'}
              </button>
            ))}
          </div>
        }
      />

      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-4 pb-16 space-y-4">
        {/* Tafsir Edition Selector */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="كتب التفسير المعتمدة"
        >
          {ARABIC_TAFSIR_EDITIONS.map((ed) => {
            const edCount = summary[ed.slug]?.surahs.length || 0;
            const active = ed.slug === editionSlug;
            return (
              <Chip
                key={ed.slug}
                active={active}
                onClick={() => {
                  triggerHaptic('light', settings.hapticsEnabled);
                  setEditionSlug(ed.slug);
                }}
              >
                <span>{ed.name}</span>
                {edCount >= 114 ? (
                  <Check className="w-3.5 h-3.5 inline-block ms-1 text-[var(--gold)]" />
                ) : null}
              </Chip>
            );
          })}
        </div>

        {/* Active Edition & Offline Manager Card */}
        <Surface variant="elevated" padding="md" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-amiri text-2xl font-bold text-[var(--ink)]">
                  {activeEdition.name}
                </h2>
                <span className="text-xs font-semibold text-[var(--gold)]">
                  {activeEdition.style}
                </span>
              </div>
              <p className="text-xs font-medium text-[var(--primary)]">{activeEdition.author}</p>
              <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                {activeEdition.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isDownloadingThis ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<X className="w-4 h-4" />}
                  onClick={handleCancelDownload}
                >
                  إيقاف ({toArabicDigits(downloadPct, settings.digitsMode)}٪)
                </Button>
              ) : isFullyOffline ? (
                <span className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-[var(--primary-tint)] border border-[var(--primary)] text-[var(--primary)] text-xs font-semibold">
                  <Check className="w-3.5 h-3.5" />
                  متاح بالكامل بلا إنترنت
                </span>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={Boolean(downloadingSlug)}
                  icon={<Download className="w-4 h-4" />}
                  onClick={() => void handleDownloadFull()}
                >
                  تنزيل التفسير كاملًا
                </Button>
              )}

              {cachedSurahsCount > 0 && !isDownloadingThis && (
                <button
                  type="button"
                  onClick={() => void handleDeleteEdition()}
                  aria-label={`حذف ${activeEdition.name} من الجهاز`}
                  className="min-w-[38px] min-h-[38px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] hover:border-[var(--danger)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-xs text-[var(--ink-2)] tabular-nums">
            <span>
              السور المحفوظة: {toArabicDigits(cachedSurahsCount, settings.digitsMode)} /{' '}
              {toArabicDigits(114, settings.digitsMode)}
              {cachedBytes > 0 ? ` · ${formatBytesArabic(cachedBytes)}` : ''}
            </span>
            {fromCache && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
                <WifiOff className="w-3.5 h-3.5" />
                محفوظ محليًا
              </span>
            )}
          </div>

          {isDownloadingThis && (
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-200"
                  style={{ width: `${downloadPct}%` }}
                />
              </div>
              <p className="text-xs text-[var(--ink-2)] tabular-nums">
                جارٍ تنزيل السورة {toArabicDigits(downloadProgress.done, settings.digitsMode)} من{' '}
                {toArabicDigits(114, settings.digitsMode)}...
              </p>
            </div>
          )}
        </Surface>

        {/* Surah Selector + Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <button
            type="button"
            onClick={() => setSurahPickerOpen(true)}
            className="sm:col-span-5 min-h-[46px] px-4 rounded-md bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span className="font-amiri text-lg font-bold text-[var(--ink)] truncate">
                سورة {activeSurahMeta.name}
              </span>
            </div>
            <span className="text-xs font-medium text-[var(--ink-2)] tabular-nums shrink-0">
              {toArabicDigits(activeSurahMeta.ayahCount, settings.digitsMode)} آية
            </span>
          </button>

          <div className="sm:col-span-7 relative">
            <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل تفسير السورة أو رقم الآية..."
              aria-label="بحث في تفسير السورة"
              className="w-full min-h-[46px] ps-10 pe-10 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Surah Nav */}
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={surahNumber <= 1}
            onClick={() => setSurahNumber((n) => Math.max(1, n - 1))}
          >
            السورة السابقة
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<BookOpen className="w-3.5 h-3.5" />}
            onClick={() => navigate(`/read/${surahNumber}`)}
          >
            فتح في المصحف
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={surahNumber >= 114}
            onClick={() => setSurahNumber((n) => Math.min(114, n + 1))}
          >
            السورة التالية
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <Surface variant="default" padding="lg" className="text-center space-y-2">
            <Loader2 className="w-6 h-6 text-[var(--primary)] animate-spin mx-auto" />
            <p className="text-sm font-medium text-[var(--ink-2)]">
              جارٍ تحميل {activeEdition.name} لسورة {activeSurahMeta.name}...
            </p>
          </Surface>
        ) : errorMsg ? (
          <EmptyState
            icon={<WifiOff className="w-6 h-6" />}
            title="تعذّر عرض التفسير"
            description={errorMsg}
            actionLabel="إعادة المحاولة"
            onAction={() => void loadCurrent()}
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            icon={<Search className="w-6 h-6" />}
            title="لا توجد نتائج مطابقة"
            description="جرّب كلمة بحث أقصر أو امسح البحث لعرض كامل آيات السورة."
            actionLabel="مسح البحث"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry) => {
              const isCopied = copiedAyah === entry.ayah;
              return (
                <Surface
                  key={entry.ayah}
                  variant="default"
                  padding="md"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--primary)] tabular-nums">
                      <span>سورة {activeSurahMeta.name}</span>
                      <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                      <span>الآية {toArabicDigits(entry.ayah, settings.digitsMode)}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyAyah(entry.ayah, entry.quranText, entry.tafsirText)
                        }
                        aria-label="نسخ الآية والتفسير"
                        className="w-8 h-8 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleShareAyah(entry.ayah, entry.quranText, entry.tafsirText)
                        }
                        aria-label="مشاركة الآية والتفسير"
                        className="w-8 h-8 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p
                    dir="rtl"
                    className={`font-amiri text-[var(--ink)] text-justify allow-select ${AYAH_SCALE_CLASS[fontScale]}`}
                  >
                    {entry.quranText}
                  </p>

                  <div className="pt-2 border-t border-[var(--line)]/60">
                    <p
                      dir="rtl"
                      className={`text-[var(--ink-2)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}
                    >
                      {entry.tafsirText || 'لا يتوفر تفسير منفصل لهذه الآية في هذه الطبعة.'}
                    </p>
                  </div>
                </Surface>
              );
            })}
          </div>
        )}
      </div>

      {/* Surah Picker Sheet */}
      <Sheet
        open={surahPickerOpen}
        onClose={() => setSurahPickerOpen(false)}
        title="اختر السورة"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={surahSearch}
              onChange={(e) => setSurahSearch(e.target.value)}
              placeholder="ابحث باسم السورة أو رقمها..."
              aria-label="بحث عن سورة"
              className="w-full min-h-[44px] ps-10 pe-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
            {filteredSurahs.map((s) => {
              const selected = s.number === surahNumber;
              const isCached = Boolean(editionStats?.surahs.includes(s.number));
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light', settings.hapticsEnabled);
                    setSurahNumber(s.number);
                    setSurahPickerOpen(false);
                    setSurahSearch('');
                    setSearchQuery('');
                  }}
                  className={`min-h-[48px] px-3.5 py-2 rounded-md border flex items-center justify-between gap-2 text-start cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)] text-[var(--primary)]'
                      : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--primary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-semibold tabular-nums text-[var(--ink-2)] w-6 shrink-0">
                      {toArabicDigits(s.number, settings.digitsMode)}
                    </span>
                    <span className="font-amiri text-lg font-bold truncate">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCached && (
                      <Check
                        className="w-3.5 h-3.5 text-[var(--primary)]"
                        aria-label="محفوظة بلا إنترنت"
                      />
                    )}
                    <span className="text-xs text-[var(--ink-2)] tabular-nums">
                      {toArabicDigits(s.ayahCount, settings.digitsMode)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>
    </div>
  );
};
