import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestDeleteConfirmation } from '../components/ConfirmSheet';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Heart,
  Loader2,
  ScrollText,
  Search,
  Share2,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AUTHENTIC_HADITH_LIST,
  HADITH_CATEGORIES,
  getDailyHadith,
  loadFavoriteHadithIds,
  loadReadHadithIds,
  saveFavoriteHadithIds,
  saveReadHadithIds,
  type HadithCategoryId,
  type HadithItem,
} from '../data/hadithDatabase';
import {
  HADITH_CLASSICAL_BOOKS,
  downloadClassicalHadithBook,
  fetchHadeethEncByCategory,
  fetchHadeethEncCategories,
  fetchHadeethEncDetail,
  openOfflineHadithBook,
  searchHadeethEnc,
  type HadeethEncCategory,
  type HadeethEncListItem,
  type HadithBookCatalogItem,
} from '../services/hadithEncService';
import {
  deleteHadithBookOffline,
  formatBytesArabic,
  listDownloadedHadithBooksMeta,
  type StoredHadithBook,
  type StoredHadithDetail,
} from '../services/islamicLibraryStore';
import { triggerHaptic } from '../platform';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { shareUniversalItem } from '../utils/universalShare';
import { Button, Chip, EmptyState, ScreenHeader, Sheet, Surface } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

type FontScale = 'sm' | 'md' | 'lg';
type MainTab = 'curated' | 'encyclopedia' | 'books';

const FONT_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-[18px] leading-[2.05]',
  md: 'text-[22px] leading-[2.15]',
  lg: 'text-[26px] leading-[2.25]',
};

const FONT_SCALE_KEY = 'fh_hadith_font_scale_v1';

function loadFontScale(): FontScale {
  if (typeof window === 'undefined') return 'md';
  try {
    const val = window.localStorage.getItem(FONT_SCALE_KEY);
    if (val === 'sm' || val === 'md' || val === 'lg') return val;
  } catch {
    // ignore
  }
  return 'md';
}

export const HadithPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [mainTab, setMainTab] = useState<MainTab>('curated');
  const [selectedCategory, setSelectedCategory] = useState<HadithCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteHadithIds());
  const [readIds, setReadIds] = useState<string[]>(() => loadReadHadithIds());
  const [expandedSharh, setExpandedSharh] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<FontScale>(() => loadFontScale());

  // Encyclopedia (HadeethEnc) state
  const [encCategories, setEncCategories] = useState<HadeethEncCategory[]>([]);
  const [encCatId, setEncCatId] = useState<string>('');
  const [encItems, setEncItems] = useState<HadeethEncListItem[]>([]);
  const [encPage, setEncPage] = useState(1);
  const [encLastPage, setEncLastPage] = useState(1);
  const [encSearch, setEncSearch] = useState('');
  const [encSearchMode, setEncSearchMode] = useState(false);
  const [encLoading, setEncLoading] = useState(false);
  const [encError, setEncError] = useState<string | null>(null);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeDetail, setActiveDetail] = useState<StoredHadithDetail | null>(null);
  const [detailFromCache, setDetailFromCache] = useState(false);

  // Classical offline books state
  const [booksMeta, setBooksMeta] = useState<
    Record<string, { totalCount: number; bytes: number; savedAt: number }>
  >({});
  const [downloadingBook, setDownloadingBook] = useState<string | null>(null);
  const [openedBook, setOpenedBook] = useState<StoredHadithBook | null>(null);
  const [bookSearch, setBookSearch] = useState('');
  const [bookPage, setBookPage] = useState(1);
  const encReqIdRef = useRef(0);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
    };
  }, []);

  const dailyHadith = useMemo(() => getDailyHadith(), []);
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const readSet = useMemo(() => new Set(readIds), [readIds]);

  const refreshBooksMeta = useCallback(async () => {
    const meta = await listDownloadedHadithBooksMeta();
    setBooksMeta(meta);
  }, []);

  useEffect(() => {
    void refreshBooksMeta();
  }, [refreshBooksMeta]);

  const loadEncCategories = useCallback(async () => {
    setEncLoading(true);
    setEncError(null);
    try {
      const cats = await fetchHadeethEncCategories();
      setEncCategories(cats);
      if (cats.length > 0 && !encCatId) {
        setEncCatId(cats[0].id);
      }
    } catch (err) {
      setEncError(
        err instanceof Error ? err.message : 'تعذّر تحميل أقسام موسوعة الحديث حاليًا.'
      );
    } finally {
      setEncLoading(false);
    }
  }, [encCatId]);

  useEffect(() => {
    if (mainTab === 'encyclopedia' && encCategories.length === 0) {
      void loadEncCategories();
    }
  }, [mainTab, encCategories.length, loadEncCategories]);

  const loadEncCategoryItems = useCallback(
    async (catId: string, pageNum: number, append: boolean) => {
      if (!catId) return;
      const reqId = ++encReqIdRef.current;
      setEncLoading(true);
      setEncError(null);
      setEncSearchMode(false);
      try {
        const res = await fetchHadeethEncByCategory(catId, pageNum, 24);
        if (encReqIdRef.current !== reqId) return;
        setEncItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setEncPage(pageNum);
        setEncLastPage(Math.max(1, res.lastPage));
      } catch (err) {
        if (encReqIdRef.current !== reqId) return;
        setEncError(err instanceof Error ? err.message : 'تعذّر تحميل الأحاديث.');
      } finally {
        if (encReqIdRef.current === reqId) setEncLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (mainTab === 'encyclopedia' && encCatId && !encSearchMode) {
      void loadEncCategoryItems(encCatId, 1, false);
    }
  }, [mainTab, encCatId, encSearchMode, loadEncCategoryItems]);

  const handleEncSearch = async (phrase: string) => {
    const clean = phrase.trim();
    if (!clean) {
      setEncSearchMode(false);
      if (encCatId) void loadEncCategoryItems(encCatId, 1, false);
      return;
    }
    const reqId = ++encReqIdRef.current;
    setMainTab('encyclopedia');
    setEncSearch(clean);
    setEncSearchMode(true);
    setEncLoading(true);
    setEncError(null);
    try {
      const results = await searchHadeethEnc(clean);
      if (encReqIdRef.current !== reqId) return;
      setEncItems(results);
      setEncLastPage(1);
    } catch (err) {
      if (encReqIdRef.current !== reqId) return;
      setEncError(err instanceof Error ? err.message : 'تعذّر البحث في موسوعة الحديث.');
      setEncItems([]);
    } finally {
      if (encReqIdRef.current === reqId) setEncLoading(false);
    }
  };

  const openEncDetail = async (id: string) => {
    setDetailSheetOpen(true);
    setDetailLoading(true);
    setActiveDetail(null);
    try {
      const { detail, fromCache } = await fetchHadeethEncDetail(id);
      setActiveDetail(detail);
      setDetailFromCache(fromCache);
    } catch {
      showToast('تعذّر تحميل شرح هذا الحديث حاليًا.', 'warning');
      setDetailSheetOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDownloadBook = async (book: HadithBookCatalogItem) => {
    if (downloadingBook) return;
    triggerHaptic('medium', settings.hapticsEnabled);
    setDownloadingBook(book.slug);
    try {
      const res = await downloadClassicalHadithBook(book);
      await refreshBooksMeta();
      showToast(
        `تم تنزيل ${book.title} (${toArabicDigits(res.totalCount, settings.digitsMode)} حديث) للعمل دون إنترنت.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذّر تنزيل الكتاب.', 'warning');
    } finally {
      setDownloadingBook(null);
    }
  };

  const handleDeleteBook = (slug: string, title: string) => {
    triggerHaptic('light', settings.hapticsEnabled);
    requestDeleteConfirmation({
      itemName: title,
      description: 'سيُحذف الكتاب من الذاكرة المحلية على جهازك فقط.',
      onConfirm: async () => {
        try {
          await deleteHadithBookOffline(slug);
          await refreshBooksMeta();
          if (openedBook?.slug === slug) setOpenedBook(null);
          showToast(`حُذف ${title} من الجهاز.`, 'info');
        } catch (err) {
          console.warn('[HadithPage] deleteHadithBookOffline failed:', err);
          showToast(`تعذّر حذف ${title} من الذاكرة المحلية.`, 'danger');
        }
      },
    });
  };

  const handleOpenBook = async (slug: string) => {
    try {
      const book = await openOfflineHadithBook(slug);
      if (!book) {
        showToast('نزّل الكتاب أولًا لتصفحه دون إنترنت.', 'warning');
        return;
      }
      setOpenedBook(book);
      setBookSearch('');
      setBookPage(1);
    } catch (err) {
      console.warn('[HadithPage] openOfflineHadithBook failed:', err);
      showToast('تعذّر فتح الكتاب المحلي حاليًا.', 'danger');
    }
  };

  const handleFontScale = (scale: FontScale) => {
    setFontScale(scale);
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, scale);
    } catch {
      // ignore
    }
  };

  const toggleFavorite = (id: string) => {
    triggerHaptic('light', settings.hapticsEnabled);
    const exists = favorites.includes(id);
    const next = exists ? favorites.filter((x) => x !== id) : [id, ...favorites];
    setFavorites(next);
    saveFavoriteHadithIds(next);
    showToast(exists ? 'أُزيل الحديث من المفضلة' : 'حُفظ الحديث في المفضلة', 'success');
  };

  const toggleRead = (id: string) => {
    triggerHaptic('light', settings.hapticsEnabled);
    const exists = readIds.includes(id);
    const next = exists ? readIds.filter((x) => x !== id) : [id, ...readIds];
    setReadIds(next);
    saveReadHadithIds(next);
  };

  const handleCopy = async (item: HadithItem) => {
    const payload = `${item.title}\n\n${item.text}\n\nعن ${item.narrator} — ${item.source} (${item.grade})\nالشرح والفائدة: ${item.lesson}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(item.id);
      showToast('تم نسخ الحديث بنجاح', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 1800);
    } catch (err) {
      console.warn('[HadithPage] clipboard write failed:', err);
      showToast('تعذّر النسخ التلقائي على هذا الجهاز', 'warning');
    }
  };

  const handleShare = async (item: HadithItem) => {
    const res = await shareUniversalItem({
      type: 'dua',
      id: item.id,
      title: item.title,
      text: `${item.text}\n\nعن ${item.narrator}`,
      source: `${item.source} (${item.grade})`,
    });
    if (res === 'copied') {
      setCopiedId(item.id);
      showToast('تم نسخ الحديث للمشاركة', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 1800);
    } else if (res === 'failed') {
      await handleCopy(item);
    }
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: AUTHENTIC_HADITH_LIST.length,
      favorites: favorites.length,
    };
    for (const h of AUTHENTIC_HADITH_LIST) {
      map[h.categoryId] = (map[h.categoryId] || 0) + 1;
    }
    return map;
  }, [favorites.length]);

  const filteredHadiths = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    return AUTHENTIC_HADITH_LIST.filter((h) => {
      if (selectedCategory === 'favorites' && !favoriteSet.has(h.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        h.categoryId !== selectedCategory
      ) {
        return false;
      }
      if (!norm) return true;
      return (
        normalizeArabicForSearch(h.title).includes(norm) ||
        normalizeArabicForSearch(h.text).includes(norm) ||
        normalizeArabicForSearch(h.narrator).includes(norm) ||
        normalizeArabicForSearch(h.source).includes(norm) ||
        normalizeArabicForSearch(h.lesson).includes(norm) ||
        normalizeArabicForSearch(h.categoryLabel).includes(norm)
      );
    });
  }, [selectedCategory, favoriteSet, searchQuery]);

  const filteredBookHadiths = useMemo(() => {
    if (!openedBook) return [];
    const norm = normalizeArabicForSearch(bookSearch);
    if (!norm) return openedBook.hadiths;
    return openedBook.hadiths.filter(
      (h) =>
        normalizeArabicForSearch(h.text).includes(norm) ||
        String(h.number) === bookSearch.trim()
    );
  }, [openedBook, bookSearch]);

  const bookPageSize = 20;
  const bookTotalPages = Math.max(1, Math.ceil(filteredBookHadiths.length / bookPageSize));
  const bookVisible = filteredBookHadiths.slice(
    (bookPage - 1) * bookPageSize,
    bookPage * bookPageSize
  );

  const activeCategoryMeta = HADITH_CATEGORIES.find((c) => c.id === selectedCategory);
  const readPct = Math.min(
    100,
    (readIds.length / Math.max(1, AUTHENTIC_HADITH_LIST.length)) * 100
  );

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="مكتبة الأحاديث النبوية"
        backTo="/more"
        action={
          <div className="flex items-center gap-1 bg-[var(--surface-2)] border border-[var(--line)] rounded-md p-0.5">
            {(['sm', 'md', 'lg'] as FontScale[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => handleFontScale(s)}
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
        {/* Main Section Switcher */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="أقسام مكتبة الحديث"
        >
          <Chip
            active={mainTab === 'curated'}
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              setMainTab('curated');
            }}
          >
            الأحاديث المنتقاة
          </Chip>
          <Chip
            active={mainTab === 'encyclopedia'}
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              setMainTab('encyclopedia');
            }}
          >
            موسوعة الحديث (مع الشرح)
          </Chip>
          <Chip
            active={mainTab === 'books'}
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              setMainTab('books');
            }}
          >
            دواوين السنة (بلا إنترنت)
          </Chip>
        </div>

        {/* TAB 1: Curated Authentic Hadiths + Sharh */}
        {mainTab === 'curated' && (
          <>
            {selectedCategory === 'all' && !searchQuery.trim() && (
              <section
                aria-label="حديث اليوم"
                className="azkar-card-3d rounded-lg p-5 space-y-3.5 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-75"
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--gold)]">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      حديث اليوم
                    </span>
                    <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                    <span className="font-semibold text-[var(--primary)]">
                      {dailyHadith.categoryLabel}
                    </span>
                    <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                    <span className="text-[var(--ink-2)] font-medium">{dailyHadith.grade}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(dailyHadith.id)}
                    aria-label={favoriteSet.has(dailyHadith.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                    className={`w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-colors shrink-0 ${
                      favoriteSet.has(dailyHadith.id)
                        ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
                        : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
                    }`}
                  >
                    <Heart
                      className="w-4 h-4"
                      fill={favoriteSet.has(dailyHadith.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <h2 className="font-amiri text-xl font-bold text-[var(--ink)] leading-snug">
                  {dailyHadith.title}
                </h2>

                <p
                  dir="rtl"
                  className={`font-amiri text-[var(--ink)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}
                >
                  {dailyHadith.text}
                </p>

                <div className="space-y-1.5 pt-2 border-t border-[var(--line)]">
                  <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                    <span className="font-semibold text-[var(--ink)]">فائدة وشرح مختصر: </span>
                    {dailyHadith.lesson}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-medium text-[var(--primary)]">
                      عن {dailyHadith.narrator} · {dailyHadith.source}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<BookOpen className="w-3.5 h-3.5" />}
                        onClick={() => void handleEncSearch(dailyHadith.title)}
                      >
                        الشرح الموسع
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Copy className="w-3.5 h-3.5" />}
                        onClick={() => void handleCopy(dailyHadith)}
                      >
                        نسخ
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Share2 className="w-3.5 h-3.5" />}
                        onClick={() => void handleShare(dailyHadith)}
                      >
                        مشاركة
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <Surface variant="elevated" padding="md" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <h2 className="font-amiri text-xl font-bold text-[var(--ink)]">
                    {activeCategoryMeta?.label || 'مكتبة الأحاديث النبوية'}
                  </h2>
                  <p className="text-xs text-[var(--ink-2)]">
                    {activeCategoryMeta?.description}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                  <div className="text-center">
                    <div className="font-amiri text-lg font-bold text-[var(--primary)]">
                      {toArabicDigits(AUTHENTIC_HADITH_LIST.length, settings.digitsMode)}
                    </div>
                    <div className="text-[var(--ink-2)]">حديث صحيح</div>
                  </div>
                  <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                  <div className="text-center">
                    <div className="font-amiri text-lg font-bold text-[var(--gold)]">
                      {toArabicDigits(favorites.length, settings.digitsMode)}
                    </div>
                    <div className="text-[var(--ink-2)]">في المفضلة</div>
                  </div>
                  <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                  <div className="text-center">
                    <div className="font-amiri text-lg font-bold text-[var(--primary)]">
                      {toArabicDigits(readIds.length, settings.digitsMode)}
                    </div>
                    <div className="text-[var(--ink-2)]">قرأته</div>
                  </div>
                </div>
              </div>

              {readIds.length > 0 && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-200"
                      style={{ width: `${readPct}%` }}
                    />
                  </div>
                </div>
              )}
            </Surface>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في متن الحديث أو الراوي أو المصدر أو الفائدة..."
                aria-label="بحث في الأحاديث"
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

            <div
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              role="tablist"
              aria-label="أبواب الأحاديث"
            >
              {HADITH_CATEGORIES.map((cat) => {
                const count = categoryCounts[cat.id] ?? 0;
                const active = selectedCategory === cat.id;
                return (
                  <Chip
                    key={cat.id}
                    active={active}
                    onClick={() => {
                      triggerHaptic('light', settings.hapticsEnabled);
                      setSelectedCategory(cat.id);
                    }}
                  >
                    {cat.label}
                    {count > 0 ? ` (${toArabicDigits(count, settings.digitsMode)})` : ''}
                  </Chip>
                );
              })}
            </div>

            {filteredHadiths.length === 0 ? (
              <EmptyState
                icon={<ScrollText className="w-6 h-6" />}
                title={
                  selectedCategory === 'favorites'
                    ? 'لا توجد أحاديث في المفضلة بعد'
                    : 'لم يُعثر على أحاديث مطابقة'
                }
                description={
                  selectedCategory === 'favorites'
                    ? 'اضغط على أيقونة القلب بجانب أي حديث لحفظه هنا والرجوع إليه سريعًا.'
                    : 'جرّب البحث بكلمة أقصر أو ابحث في موسوعة الحديث الشاملة.'
                }
                actionLabel={
                  searchQuery.trim() ? 'البحث في موسوعة الحديث' : 'عرض جميع الأحاديث'
                }
                onAction={() => {
                  if (searchQuery.trim()) {
                    void handleEncSearch(searchQuery);
                  } else {
                    setSelectedCategory('all');
                  }
                }}
              />
            ) : (
              <div className="space-y-3">
                {filteredHadiths.map((item) => {
                  const isFav = favoriteSet.has(item.id);
                  const isRead = readSet.has(item.id);
                  const isCopied = copiedId === item.id;
                  const isExpanded = Boolean(expandedSharh[item.id]);

                  return (
                    <Surface
                      key={item.id}
                      variant="default"
                      padding="md"
                      className={`space-y-3.5 transition-colors ${
                        isRead ? 'border-[var(--primary)] bg-[var(--primary-tint)]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[var(--primary)]">
                              {item.categoryLabel}
                            </span>
                            <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                            <span className="font-semibold text-[var(--gold)]">
                              {item.grade}
                            </span>
                          </div>
                          <h3 className="font-amiri text-lg font-bold text-[var(--ink)] leading-snug">
                            {item.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(item.id)}
                          aria-label={isFav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                          aria-pressed={isFav}
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                            isFav
                              ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
                              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
                          }`}
                        >
                          <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <p
                        dir="rtl"
                        className={`font-amiri text-[var(--ink)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}
                      >
                        {item.text}
                      </p>

                      <div className="space-y-2 pt-2 border-t border-[var(--line)]">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSharh((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--primary)] cursor-pointer"
                        >
                          <span>عرض الشرح والفائدة</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="rounded-md bg-[var(--surface-2)] border border-[var(--line)] p-3 space-y-2 text-xs text-[var(--ink-2)] leading-relaxed allow-select">
                            <p>
                              <span className="font-semibold text-[var(--ink)]">الشرح والفائدة: </span>
                              {item.lesson}
                            </p>
                            <p>
                              <span className="font-semibold text-[var(--ink)]">التخريج والراوي: </span>
                              عن {item.narrator} — أخرجه {item.source}، ودرجته: {item.grade}.
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<BookOpen className="w-3.5 h-3.5" />}
                              onClick={() => void handleEncSearch(item.title)}
                            >
                              البحث عن الشرح الموسّع في الموسوعة
                            </Button>
                          </div>
                        )}

                        <p className="text-xs font-medium text-[var(--primary)]">
                          عن {item.narrator} · {item.source}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleRead(item.id)}
                          className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            isRead
                              ? 'bg-[var(--primary)] text-[var(--on-primary)] border-transparent'
                              : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {isRead && <Check className="w-3.5 h-3.5" />}
                          <span>{isRead ? 'تمت القراءة' : 'تحديد كمقروء'}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopy(item)}
                            aria-label="نسخ الحديث"
                            className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-4 h-4 text-[var(--primary)]" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShare(item)}
                            aria-label="مشاركة الحديث"
                            className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </Surface>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: HadeethEnc Encyclopedia with Full Sharh */}
        {mainTab === 'encyclopedia' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleEncSearch(encSearch);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={encSearch}
                  onChange={(e) => setEncSearch(e.target.value)}
                  placeholder="ابحث في موسوعة الأحاديث الشاملة وشروحها..."
                  aria-label="بحث في موسوعة الحديث"
                  className="w-full min-h-[46px] ps-10 pe-10 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
                />
                {encSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setEncSearch('');
                      setEncSearchMode(false);
                      if (encCatId) void loadEncCategoryItems(encCatId, 1, false);
                    }}
                    aria-label="مسح البحث"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Button type="submit" variant="primary" size="md">
                بحث
              </Button>
            </form>

            {encCategories.length > 0 && !encSearchMode && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {encCategories.map((cat) => (
                  <Chip
                    key={cat.id}
                    active={cat.id === encCatId}
                    onClick={() => {
                      triggerHaptic('light', settings.hapticsEnabled);
                      setEncCatId(cat.id);
                    }}
                  >
                    {cat.title} ({toArabicDigits(cat.hadeethsCount, settings.digitsMode)})
                  </Chip>
                ))}
              </div>
            )}

            {encLoading && encItems.length === 0 ? (
              <Surface variant="default" padding="lg" className="text-center space-y-2">
                <Loader2 className="w-6 h-6 text-[var(--primary)] animate-spin mx-auto" />
                <p className="text-sm font-medium text-[var(--ink-2)]">
                  جارٍ تحميل موسوعة الحديث الشريف...
                </p>
              </Surface>
            ) : encError ? (
              <EmptyState
                icon={<WifiOff className="w-6 h-6" />}
                title="تعذّر تحميل الموسوعة"
                description={encError}
                actionLabel="إعادة المحاولة"
                onAction={() => void loadEncCategories()}
              />
            ) : encItems.length === 0 ? (
              <EmptyState
                icon={<Search className="w-6 h-6" />}
                title="لا توجد أحاديث مطابقة"
                description="جرّب كلمة بحث أخرى."
              />
            ) : (
              <div className="space-y-2.5">
                {encItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void openEncDetail(item.id)}
                    className="w-full text-start p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <span className="font-amiri text-lg font-bold text-[var(--ink)] leading-relaxed">
                      {item.title}
                    </span>
                    <span className="text-xs font-semibold text-[var(--primary)] shrink-0">
                      عرض الشرح
                    </span>
                  </button>
                ))}

                {!encSearchMode && encPage < encLastPage && (
                  <div className="text-center pt-2">
                    <Button
                      variant="secondary"
                      loading={encLoading}
                      onClick={() => void loadEncCategoryItems(encCatId, encPage + 1, true)}
                    >
                      تحميل المزيد
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Classical Offline Hadith Books */}
        {mainTab === 'books' && (
          <div className="space-y-4">
            <Surface variant="elevated" padding="md">
              <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                نزّل دواوين السنة النبوية المعتمدة كاملةً لتصفحها والبحث داخلها في أي وقت دون اتصال بالإنترنت.
              </p>
            </Surface>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {HADITH_CLASSICAL_BOOKS.map((book) => {
                const meta = booksMeta[book.slug];
                const isDownloading = downloadingBook === book.slug;
                return (
                  <Surface
                    key={book.slug}
                    variant="default"
                    padding="md"
                    className="flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">
                          {book.title}
                        </h3>
                        <span className="text-xs font-semibold text-[var(--gold)] tabular-nums">
                          {meta
                            ? `${toArabicDigits(meta.totalCount, settings.digitsMode)} حديث`
                            : book.approxCount}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[var(--primary)]">{book.author}</p>
                      <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                        {book.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                      {meta ? (
                        <>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              icon={<BookOpen className="w-3.5 h-3.5" />}
                              onClick={() => void handleOpenBook(book.slug)}
                            >
                              تصفح بلا إنترنت
                            </Button>
                            <span className="text-xs text-[var(--ink-2)] tabular-nums">
                              {formatBytesArabic(meta.bytes)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteBook(book.slug, book.title)}
                            aria-label={`حذف ${book.title}`}
                            className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(downloadingBook)}
                          icon={
                            isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )
                          }
                          onClick={() => void handleDownloadBook(book)}
                        >
                          {isDownloading ? 'جارٍ التنزيل...' : 'تنزيل الكتاب كاملًا'}
                        </Button>
                      )}
                    </div>
                  </Surface>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* HadeethEnc Full Detail & Sharh Sheet */}
      <Sheet
        open={detailSheetOpen}
        onClose={() => setDetailSheetOpen(false)}
        title={activeDetail?.title || 'شرح الحديث الشريف'}
        fullScreen
      >
        {detailLoading ? (
          <div className="py-12 text-center space-y-2">
            <Loader2 className="w-6 h-6 text-[var(--primary)] animate-spin mx-auto" />
            <p className="text-sm text-[var(--ink-2)]">جارٍ تحميل المتن والشرح الكامل...</p>
          </div>
        ) : activeDetail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {activeDetail.grade && (
                <span className="font-semibold text-[var(--gold)]">{activeDetail.grade}</span>
              )}
              {activeDetail.attribution && (
                <>
                  <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                  <span className="font-medium text-[var(--primary)]">
                    {activeDetail.attribution}
                  </span>
                </>
              )}
              {detailFromCache && (
                <>
                  <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
                    <WifiOff className="w-3.5 h-3.5" />
                    محفوظ محليًا
                  </span>
                </>
              )}
            </div>

            <Surface variant="elevated" padding="md" className="allow-select">
              <p
                dir="rtl"
                className={`font-amiri text-[var(--ink)] text-justify ${FONT_SCALE_CLASS[fontScale]}`}
              >
                {activeDetail.hadeeth}
              </p>
            </Surface>

            {activeDetail.explanation && (
              <div className="space-y-2 allow-select">
                <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">الشرح الكامل</h3>
                <p className="text-sm text-[var(--ink-2)] leading-[2] text-justify whitespace-pre-line">
                  {activeDetail.explanation}
                </p>
              </div>
            )}

            {activeDetail.wordsMeanings.length > 0 && (
              <div className="space-y-2 allow-select">
                <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">معاني المفردات</h3>
                <div className="space-y-2">
                  {activeDetail.wordsMeanings.map((wm, idx) => (
                    <div
                      key={`${wm.word}-${idx}`}
                      className="rounded-md bg-[var(--surface)] border border-[var(--line)] p-3 text-sm"
                    >
                      <span className="font-semibold text-[var(--primary)]">{wm.word}: </span>
                      <span className="text-[var(--ink-2)]">{wm.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeDetail.hints.length > 0 && (
              <div className="space-y-2 allow-select">
                <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">
                  الفوائد المستنبطة
                </h3>
                <ul className="space-y-2 list-disc ps-5 text-sm text-[var(--ink-2)] leading-relaxed">
                  {activeDetail.hints.map((hint, idx) => (
                    <li key={idx}>{hint}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--line)]">
              <Button
                variant="secondary"
                icon={<Copy className="w-4 h-4" />}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${activeDetail.hadeeth}\n\n${activeDetail.attribution} (${activeDetail.grade})\n\nالشرح:\n${activeDetail.explanation}`
                    );
                    showToast('تم نسخ الحديث مع الشرح الكامل', 'success');
                  } catch {
                    showToast('تعذّر النسخ التلقائي', 'warning');
                  }
                }}
              >
                نسخ المتن والشرح
              </Button>
              <Button
                variant="ghost"
                icon={<Share2 className="w-4 h-4" />}
                onClick={() =>
                  void shareUniversalItem({
                    type: 'dua',
                    id: `enc_${activeDetail.id}`,
                    title: activeDetail.title,
                    text: activeDetail.hadeeth,
                    source: `${activeDetail.attribution} (${activeDetail.grade})`,
                  })
                }
              >
                مشاركة
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* Offline Classical Book Reader Sheet */}
      <Sheet
        open={Boolean(openedBook)}
        onClose={() => setOpenedBook(null)}
        title={openedBook?.title || ''}
        fullScreen
      >
        {openedBook && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)]">
              <span>{openedBook.author}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] tabular-nums">
                <WifiOff className="w-3.5 h-3.5" />
                {toArabicDigits(openedBook.totalCount, settings.digitsMode)} حديث متاح بلا إنترنت
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={bookSearch}
                onChange={(e) => {
                  setBookSearch(e.target.value);
                  setBookPage(1);
                }}
                placeholder="ابحث داخل الكتاب أو برقم الحديث..."
                aria-label="بحث داخل الكتاب"
                className="w-full min-h-[44px] ps-10 pe-4 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
              />
            </div>

            <div className="space-y-3">
              {bookVisible.map((h) => (
                <Surface key={h.number} variant="default" padding="md" className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--primary)] tabular-nums">
                      حديث رقم {toArabicDigits(h.number, settings.digitsMode)}
                    </span>
                    {h.grade && (
                      <span className="font-semibold text-[var(--gold)]">{h.grade}</span>
                    )}
                  </div>
                  <p
                    dir="rtl"
                    className={`font-amiri text-[var(--ink)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}
                  >
                    {h.text}
                  </p>
                </Surface>
              ))}
            </div>

            {bookTotalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--line)]">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={bookPage <= 1}
                  onClick={() => setBookPage((p) => Math.max(1, p - 1))}
                >
                  السابق
                </Button>
                <span className="text-xs font-medium text-[var(--ink-2)] tabular-nums">
                  صفحة {toArabicDigits(bookPage, settings.digitsMode)} من{' '}
                  {toArabicDigits(bookTotalPages, settings.digitsMode)}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={bookPage >= bookTotalPages}
                  onClick={() => setBookPage((p) => Math.min(bookTotalPages, p + 1))}
                >
                  التالي
                </Button>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
};
