import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BookOpen,
  Check,
  Copy,
  Heart,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DUA_CATEGORIES,
  getHisnDuas,
  loadAllDuas,
  loadFavoriteDuaIds,
  saveFavoriteDuaIds,
  type DuaCategoryId,
  type DuaItem,
} from '../data/duasDatabase';
import { tapSoundEngine } from '../services/tapSoundEngine';
import { triggerHaptic } from '../platform';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { shareUniversalItem } from '../utils/universalShare';
import { Button, Chip, EmptyState, ScreenHeader, Surface } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

type FontScale = 'sm' | 'md' | 'lg';

const FONT_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-[19px] leading-[2.05]',
  md: 'text-[23px] leading-[2.15]',
  lg: 'text-[27px] leading-[2.25]',
};

const FONT_SCALE_KEY = 'fh_dua_font_scale_v1';
const DAILY_COUNTS_KEY = 'fh_dua_daily_counts_v1';

interface StoredDailyDuaCounts {
  date: string;
  counts: Record<string, number>;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDayOfYear(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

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

function loadDailyCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  const today = getTodayKey();
  try {
    const raw = window.localStorage.getItem(DAILY_COUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<StoredDailyDuaCounts>;
    if (parsed.date === today && parsed.counts && typeof parsed.counts === 'object') {
      const cleaned: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed.counts)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          cleaned[k] = Math.floor(v);
        }
      }
      return cleaned;
    }
  } catch {
    // ignore
  }
  return {};
}

function saveDailyCounts(counts: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DAILY_COUNTS_KEY,
      JSON.stringify({ date: getTodayKey(), counts })
    );
  } catch {
    // ignore
  }
}

export const DuasPage: React.FC = () => {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [duas, setDuas] = useState<DuaItem[]>(() => getHisnDuas());
  const [loadingQuranic, setLoadingQuranic] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<DuaCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteDuaIds());
  const [counts, setCounts] = useState<Record<string, number>>(() => loadDailyCounts());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<FontScale>(() => loadFontScale());
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    loadAllDuas()
      .then((all) => {
        if (mounted) {
          setDuas(all);
          setLoadingQuranic(false);
        }
      })
      .catch((err) => {
        console.warn('[DuasPage] loadAllDuas failed:', err);
        if (mounted) setLoadingQuranic(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    saveDailyCounts(counts);
  }, [counts]);

  const handleFontScale = (scale: FontScale) => {
    setFontScale(scale);
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, scale);
    } catch {
      // ignore
    }
  };

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const dailyDua = useMemo(() => {
    if (duas.length === 0) return null;
    const idx = getDayOfYear() % duas.length;
    return duas[idx];
  }, [duas]);

  const toggleFavorite = (id: string) => {
    triggerHaptic('light', settings.hapticsEnabled);
    const exists = favorites.includes(id);
    const next = exists ? favorites.filter((x) => x !== id) : [id, ...favorites];
    setFavorites(next);
    saveFavoriteDuaIds(next);
    showToast(exists ? 'أُزيل من المفضلة' : 'حُفظ في الأدعية المفضلة', 'success');
  };

  const handleCountTap = (dua: DuaItem) => {
    const current = counts[dua.id] ?? 0;
    const next = current >= dua.repeatCount ? dua.repeatCount : current + 1;
    if (next === current) return;

    triggerHaptic(next === dua.repeatCount ? 'medium' : 'light', settings.hapticsEnabled);
    if (settings.masbahaSoundEnabled) {
      const vol = settings.masbahaSoundVolume ?? 0.75;
      const profile = settings.masbahaSoundProfile || 'wood_bead';
      if (next === dua.repeatCount && dua.repeatCount > 1) {
        tapSoundEngine.playMilestoneChime(vol);
      } else {
        tapSoundEngine.playTap(profile, vol);
      }
    }

    setCounts((prev) => ({ ...prev, [dua.id]: next }));
  };

  const resetCount = (id: string) => {
    triggerHaptic('light', settings.hapticsEnabled);
    setCounts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const resetAllToday = () => {
    triggerHaptic('light', settings.hapticsEnabled);
    setCounts({});
    showToast('تم تصفير عدادات أدعية اليوم', 'info');
  };

  const handleCopy = async (dua: DuaItem) => {
    const payload = `${dua.title}\n\n${dua.text}\n\n(${dua.source})`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(dua.id);
      showToast('تم نسخ الدعاء بنجاح', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedId((cur) => (cur === dua.id ? null : cur));
      }, 1800);
    } catch (err) {
      console.warn('[DuasPage] clipboard write failed:', err);
      showToast('تعذّر النسخ التلقائي على هذا الجهاز', 'warning');
    }
  };

  const handleShare = async (dua: DuaItem) => {
    const res = await shareUniversalItem({
      type: 'dua',
      id: dua.id,
      title: dua.title,
      text: dua.text,
      source: dua.source,
    });
    if (res === 'copied') {
      setCopiedId(dua.id);
      showToast('تم نسخ الدعاء ورابطه المباشر', 'success');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedId((cur) => (cur === dua.id ? null : cur));
      }, 1800);
    } else if (res === 'failed') {
      await handleCopy(dua);
    }
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: duas.length,
      favorites: favorites.length,
    };
    for (const d of duas) {
      map[d.categoryId] = (map[d.categoryId] || 0) + 1;
    }
    return map;
  }, [duas, favorites.length]);

  const filteredDuas = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    return duas.filter((dua) => {
      if (selectedCategory === 'favorites' && !favoriteSet.has(dua.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        dua.categoryId !== selectedCategory
      ) {
        return false;
      }
      if (!norm) return true;
      return (
        normalizeArabicForSearch(dua.title).includes(norm) ||
        normalizeArabicForSearch(dua.text).includes(norm) ||
        normalizeArabicForSearch(dua.source).includes(norm) ||
        normalizeArabicForSearch(dua.fadl).includes(norm) ||
        normalizeArabicForSearch(dua.categoryLabel).includes(norm)
      );
    });
  }, [duas, selectedCategory, favoriteSet, searchQuery]);

  const completedCount = useMemo(
    () => duas.filter((d) => (counts[d.id] ?? 0) >= d.repeatCount).length,
    [duas, counts]
  );

  const hasAnyCount = useMemo(() => Object.keys(counts).length > 0, [counts]);

  const activeCategoryMeta = DUA_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="الأدعية المأثورة"
        backTo="/"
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

      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* Daily Featured Dua Card */}
        {dailyDua && selectedCategory === 'all' && !searchQuery.trim() && (
          <section
            aria-label="دعاء اليوم"
            className="azkar-card-3d rounded-lg p-5 space-y-3 relative overflow-hidden"
          >
            <div
              className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-75"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--gold)] font-semibold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>دعاء اليوم</span>
                <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                <span className="text-[var(--primary)]">{dailyDua.categoryLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(dailyDua.id)}
                aria-label={favoriteSet.has(dailyDua.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                className={`w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-colors ${
                  favoriteSet.has(dailyDua.id)
                    ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
                    : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
                }`}
              >
                <Heart className="w-4 h-4" fill={favoriteSet.has(dailyDua.id) ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p dir="rtl" className={`font-amiri text-[var(--ink)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}>
              {dailyDua.text}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                {dailyDua.source}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Copy className="w-3.5 h-3.5" />}
                  onClick={() => void handleCopy(dailyDua)}
                >
                  نسخ
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Share2 className="w-3.5 h-3.5" />}
                  onClick={() => void handleShare(dailyDua)}
                >
                  مشاركة
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* Compact Summary */}
        <Surface variant="elevated" padding="md" className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h2 className="font-amiri text-xl font-bold text-[var(--ink)]">
              {activeCategoryMeta?.label || 'الأدعية المأثورة'}
            </h2>
            <p className="text-xs text-[var(--ink-2)]">
              {activeCategoryMeta?.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums shrink-0">
            <div className="text-center">
              <div className="font-amiri text-lg font-bold text-[var(--primary)]">
                {toArabicDigits(duas.length, settings.digitsMode)}
              </div>
              <div className="text-[var(--ink-2)]">دعاء موثّق</div>
            </div>
            <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
            <div className="text-center">
              <div className="font-amiri text-lg font-bold text-[var(--gold)]">
                {toArabicDigits(favorites.length, settings.digitsMode)}
              </div>
              <div className="text-[var(--ink-2)]">في المفضلة</div>
            </div>
            {completedCount > 0 && (
              <>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-lg font-bold text-[var(--primary)]">
                    {toArabicDigits(completedCount, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">قرأته اليوم</div>
                </div>
              </>
            )}
            {hasAnyCount && (
              <button
                type="button"
                onClick={resetAllToday}
                className="min-h-[34px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                تصفير اليوم
              </button>
            )}
          </div>
        </Surface>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في الأدعية بالمعنى أو السورة أو المصدر..."
            aria-label="بحث في الأدعية"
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

        {/* Category Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="أقسام الأدعية">
          {DUA_CATEGORIES.map((cat) => {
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

        {loadingQuranic && (
          <p className="text-xs text-[var(--ink-2)] text-center py-1">
            جارٍ تحميل الأدعية القرآنية وأدعية الأنبياء من المصحف المحلي...
          </p>
        )}

        {/* Duas List */}
        {filteredDuas.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="w-6 h-6" />}
            title={
              selectedCategory === 'favorites'
                ? 'لا توجد أدعية في المفضلة بعد'
                : 'لم يُعثر على أدعية مطابقة'
            }
            description={
              selectedCategory === 'favorites'
                ? 'اضغط على أيقونة القلب بجانب أي دعاء لحفظه هنا للرجوع إليه سريعًا.'
                : 'جرّب البحث بكلمة أقصر أو اختر قسمًا آخر من القائمة.'
            }
            actionLabel={searchQuery || selectedCategory !== 'all' ? 'عرض جميع الأدعية' : undefined}
            onAction={
              searchQuery || selectedCategory !== 'all'
                ? () => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }
                : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredDuas.map((dua) => {
              const isFav = favoriteSet.has(dua.id);
              const currentCount = counts[dua.id] ?? 0;
              const isDone = currentCount >= dua.repeatCount;
              const isCopied = copiedId === dua.id;
              const repeatPct =
                dua.repeatCount > 1
                  ? Math.min(100, (currentCount / dua.repeatCount) * 100)
                  : 0;

              return (
                <Surface
                  key={dua.id}
                  variant="default"
                  padding="md"
                  className={`space-y-3.5 transition-colors ${
                    isDone ? 'border-[var(--primary)] bg-[var(--primary-tint)]' : ''
                  }`}
                >
                  {/* Header Meta */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[var(--primary)]">
                          {dua.categoryLabel}
                        </span>
                        <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                        <span
                          className={`font-semibold ${
                            dua.grade === 'قرآن كريم'
                              ? 'text-[var(--gold)]'
                              : 'text-[var(--ink-2)]'
                          }`}
                        >
                          {dua.grade}
                        </span>
                      </div>
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)] leading-snug">
                        {dua.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(dua.id)}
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

                  {/* Vocalized Dua Text */}
                  <p
                    dir="rtl"
                    className={`font-amiri text-[var(--ink)] text-justify allow-select ${FONT_SCALE_CLASS[fontScale]}`}
                  >
                    {dua.text}
                  </p>

                  {/* Virtue & Source */}
                  <div className="space-y-1 pt-2 border-t border-[var(--line)]">
                    <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                      <span className="font-semibold text-[var(--ink)]">الفضل: </span>
                      {dua.fadl}
                    </p>
                    <p className="text-xs font-medium text-[var(--primary)]">
                      المصدر: {dua.source}
                    </p>
                  </div>

                  {/* Subtle progress bar for multi-repeat duas */}
                  {dua.repeatCount > 1 && currentCount > 0 && (
                    <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-150 ${
                          isDone ? 'bg-[var(--success)]' : 'bg-[var(--primary)]'
                        }`}
                        style={{ width: `${repeatPct}%` }}
                      />
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCountTap(dua)}
                        className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 border transition-transform active:scale-95 cursor-pointer tabular-nums ${
                          isDone
                            ? 'bg-[var(--primary)] text-[var(--on-primary)] border-transparent'
                            : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--primary)]'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {isDone
                            ? `تمّ (${toArabicDigits(dua.repeatCount, settings.digitsMode)})`
                            : `تكرار ${toArabicDigits(currentCount, settings.digitsMode)} / ${toArabicDigits(dua.repeatCount, settings.digitsMode)}`}
                        </span>
                      </button>

                      {currentCount > 0 && (
                        <button
                          type="button"
                          onClick={() => resetCount(dua.id)}
                          aria-label="تصفير العدّاد"
                          className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {dua.surahNumber && (
                        <button
                          type="button"
                          onClick={() => navigate(`/read/${dua.surahNumber}`)}
                          aria-label="فتح السورة في المصحف"
                          className="min-h-[36px] px-2.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">المصحف</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopy(dua)}
                        aria-label="نسخ الدعاء"
                        className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                      >
                        {isCopied ? <Check className="w-4 h-4 text-[var(--primary)]" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShare(dua)}
                        aria-label="مشاركة الدعاء"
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

        {/* Calm Cross-Link to Hadith Library */}
        <Link
          to="/hadith"
          className="flex items-center justify-between gap-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--line-strong)] p-4 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-md bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-amiri text-lg font-semibold text-[var(--ink)] leading-snug">
                مكتبة الأحاديث النبوية الشريفة
              </p>
              <p className="text-xs text-[var(--ink-2)] truncate">
                أحاديث صحيحة منتقاة من الصحيحين والأربعين النووية مع الفوائد التربوية
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[var(--primary)] shrink-0">تصفّح</span>
        </Link>
      </div>
    </div>
  );
};
