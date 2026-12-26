import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AUTHENTIC_AZKAR_LIST,
  AZKAR_CATEGORIES_LIST,
  type AuthenticDhikr,
} from '../data/azkarDatabase';
import {
  getAzkarFavorites,
  getDailyProgress,
  normalizeArabicText,
  saveDailyProgress,
  toggleAzkarFavorite,
  type DailyProgressState,
} from '../data/azkarService';
import {
  deleteCustomDhikr,
  saveCustomDhikr,
  subscribeToCustomAzkar,
} from '../services/communityContent';
import { tapSoundEngine } from '../services/tapSoundEngine';
import type { CustomDhikrItem } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import { shareUniversalItem } from '../utils/universalShare';
import { triggerHaptic } from '../platform';
import { TapSoundSheet } from '../components/TapSoundSheet';
import {
  Button,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  ScreenHeader,
  Segmented,
  Select,
  Sheet,
} from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

interface MergedDhikr extends AuthenticDhikr {
  isCustom?: boolean;
}

function toMergedDhikr(item: CustomDhikrItem): MergedDhikr {
  const catMeta = AZKAR_CATEGORIES_LIST.find((c) => c.id === item.categoryId);
  const safeGrade: AuthenticDhikr['grade'] =
    item.grade === 'صحيح' || item.grade === 'قرآن كريم' ? item.grade : 'حسن';
  return {
    id: item.id,
    categoryId: item.categoryId,
    categoryName: catMeta?.name || 'أذكار مضافة',
    title: item.title,
    text: item.text,
    count: Math.max(1, item.count || 1),
    fadl: item.fadl || '',
    source: item.source || 'إضافة من إدارة التطبيق',
    grade: safeGrade,
    isCustom: true,
  };
}

export const AzkarPage: React.FC = () => {
  const { categoryId } = useParams();
  const navigate = useNavigate();

  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const showToast = useUiStore((s) => s.showToast);

  const canManage = user?.role === 'owner' || user?.role === 'reader';

  const [tab, setTab] = useState<'categories' | 'favorites'>('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [progress, setProgress] = useState<DailyProgressState>(() => getDailyProgress());
  const [favorites, setFavorites] = useState<string[]>(() => getAzkarFavorites());
  const [cardIdx, setCardIdx] = useState(0);
  const [cloudAzkar, setCloudAzkar] = useState<CustomDhikrItem[]>([]);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);

  // Owner / Reader quick add/edit sheet
  const [manageOpen, setManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategoryId, setFormCategoryId] = useState(categoryId || 'morning');
  const [formTitle, setFormTitle] = useState('');
  const [formText, setFormText] = useState('');
  const [formFadl, setFormFadl] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formCount, setFormCount] = useState('3');
  const [savingDhikr, setSavingDhikr] = useState(false);

  useEffect(() => {
    return subscribeToCustomAzkar(setCloudAzkar);
  }, []);

  const allAzkar: MergedDhikr[] = useMemo(() => {
    const enabledCustom = cloudAzkar
      .filter((item) => item.enabled !== false)
      .map(toMergedDhikr);
    return [...AUTHENTIC_AZKAR_LIST, ...enabledCustom];
  }, [cloudAzkar]);

  const soundProfile = settings.masbahaSoundProfile || 'wood_bead';
  const soundVolume = settings.masbahaSoundVolume ?? 0.75;

  const openManageForm = (item?: CustomDhikrItem, defaultCat?: string) => {
    if (item) {
      setEditingId(item.id);
      setFormCategoryId(item.categoryId);
      setFormTitle(item.title);
      setFormText(item.text);
      setFormFadl(item.fadl || '');
      setFormSource(item.source || '');
      setFormCount(String(item.count || 1));
    } else {
      setEditingId(null);
      setFormCategoryId(defaultCat || (categoryId && categoryId !== 'favorites' ? categoryId : 'morning'));
      setFormTitle('');
      setFormText('');
      setFormFadl('');
      setFormSource('');
      setFormCount('3');
    }
    setManageOpen(true);
  };

  const handleSaveCustomDhikr = async () => {
    if (!user) return;
    if (!formTitle.trim() || !formText.trim()) {
      showToast('يرجى كتابة عنوان ونص الذكر.', 'warning');
      return;
    }
    setSavingDhikr(true);
    try {
      await saveCustomDhikr(
        {
          id: editingId || undefined,
          categoryId: formCategoryId,
          title: formTitle,
          text: formText,
          fadl: formFadl,
          source: formSource,
          count: Math.max(1, Math.min(1000, Math.round(Number(formCount) || 1))),
          grade: 'حسن',
          enabled: true,
        },
        user.uid
      );
      showToast(editingId ? 'تم تحديث الذكر.' : 'تمت إضافة الذكر للباب بنجاح.', 'success');
      setManageOpen(false);
    } catch {
      showToast('تعذر حفظ الذكر؛ تأكد من إعدادات الحماية وصلاحية الحساب.', 'danger');
    } finally {
      setSavingDhikr(false);
    }
  };

  const handleDeleteCustomDhikr = async (id: string, title: string) => {
    if (!user) return;
    try {
      await deleteCustomDhikr(id, title, user.uid);
      showToast('تم حذف الذكر.', 'info');
    } catch {
      showToast('تعذر حذف الذكر.', 'danger');
    }
  };

  // Category Index Stats
  const categoryStats = useMemo(() => {
    return AZKAR_CATEGORIES_LIST.map((cat) => {
      const items = allAzkar.filter((a) => a.categoryId === cat.id);
      const done = items.filter((a) => (progress.counts[a.id] || 0) >= a.count).length;
      const customCount = items.filter((a) => a.isCustom).length;
      return { cat, items, total: items.length, done, customCount };
    });
  }, [allAzkar, progress]);

  const totalCompletedToday = useMemo(
    () => allAzkar.filter((a) => (progress.counts[a.id] || 0) >= a.count).length,
    [allAzkar, progress]
  );

  const overallPct = useMemo(() => {
    if (allAzkar.length === 0) return 0;
    return Math.min(100, Math.round((totalCompletedToday / allAzkar.length) * 100));
  }, [totalCompletedToday, allAzkar.length]);

  const filteredCategories = useMemo(() => {
    const q = normalizeArabicText(searchQuery);
    if (!q) return categoryStats;
    return categoryStats.filter(
      (c) =>
        normalizeArabicText(c.cat.name).includes(q) ||
        normalizeArabicText(c.cat.description).includes(q) ||
        c.items.some(
          (item) =>
            normalizeArabicText(item.title).includes(q) ||
            normalizeArabicText(item.text).includes(q)
        )
    );
  }, [categoryStats, searchQuery]);

  const favoriteItems = useMemo(() => {
    const q = normalizeArabicText(searchQuery);
    return allAzkar.filter((item) => {
      if (!favorites.includes(item.id)) return false;
      if (!q) return true;
      return (
        normalizeArabicText(item.title).includes(q) ||
        normalizeArabicText(item.text).includes(q)
      );
    });
  }, [allAzkar, favorites, searchQuery]);

  // Session items when :categoryId is selected
  const sessionItems: MergedDhikr[] = useMemo(() => {
    if (!categoryId) return [];
    if (categoryId === 'favorites') {
      return allAzkar.filter((item) => favorites.includes(item.id));
    }
    return allAzkar.filter((item) => item.categoryId === categoryId);
  }, [allAzkar, categoryId, favorites]);

  const activeCategoryMeta = useMemo(
    () => AZKAR_CATEGORIES_LIST.find((c) => c.id === categoryId) || null,
    [categoryId]
  );

  // Reusable sheets rendered in both index and session views
  const sharedSheets = (
    <>
      <TapSoundSheet
        open={soundSheetOpen}
        onClose={() => setSoundSheetOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      {canManage && (
        <Sheet
          open={manageOpen}
          onClose={() => setManageOpen(false)}
          title={editingId ? 'تعديل ذكر مضاف' : 'إضافة ذكر جديد للأذكار'}
          footer={
            <Button
              variant="primary"
              fullWidth
              loading={savingDhikr}
              onClick={handleSaveCustomDhikr}
            >
              {editingId ? 'حفظ التعديل' : 'نشر الذكر في الباب'}
            </Button>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                الباب
              </label>
              <Select
                label="الباب"
                ariaLabel="اختيار باب الأذكار"
                searchable
                searchPlaceholder="ابحث في أبواب الأذكار..."
                value={formCategoryId}
                onChange={(v) => setFormCategoryId(v)}
                options={AZKAR_CATEGORIES_LIST.map((cat) => ({ value: cat.id, label: cat.name }))}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                  العنوان *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثال: دعاء السكينة"
                  className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                  التكرار
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={formCount}
                  onChange={(e) => setFormCount(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                نص الذكر أو الدعاء *
              </label>
              <textarea
                rows={4}
                value={formText}
                onChange={(e) => setFormText(e.target.value)}
                placeholder="اكتب نص الذكر مشكولًا أو واضحًا..."
                className="w-full p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                الفضل (اختياري)
              </label>
              <input
                type="text"
                value={formFadl}
                onChange={(e) => setFormFadl(e.target.value)}
                placeholder="فضل قراءة هذا الذكر..."
                className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                المصدر أو التخريج (اختياري)
              </label>
              <input
                type="text"
                value={formSource}
                onChange={(e) => setFormSource(e.target.value)}
                placeholder="مثال: رواه مسلم، أو دعاء مأثور"
                className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs"
              />
            </div>
          </div>
        </Sheet>
      )}
    </>
  );

  // Render Fullscreen Session View when inside /azkar/:categoryId
  if (categoryId) {
    const safeIdx = Math.min(cardIdx, Math.max(0, sessionItems.length - 1));
    const current = sessionItems[safeIdx];

    if (!current) {
      return (
        <div className="min-h-dvh flex flex-col">
          <ScreenHeader title="الأذكار" backTo="/azkar" />
          <div className="p-6">
            <EmptyState
              title="لا توجد أذكار في هذا القسم"
              actionLabel="العودة للأقسام"
              onAction={() => navigate('/azkar')}
            />
          </div>
          {sharedSheets}
        </div>
      );
    }

    const doneCount = progress.counts[current.id] || 0;
    const isCompleted = doneCount >= current.count;
    const isFav = favorites.includes(current.id);
    const pct = Math.min(100, Math.round((doneCount / Math.max(1, current.count)) * 100));
    const sessionCompletedCount = sessionItems.filter((a) => (progress.counts[a.id] || 0) >= a.count).length;
    const sessionPct = Math.round((sessionCompletedCount / Math.max(1, sessionItems.length)) * 100);
    const rawCustom = current.isCustom
      ? cloudAzkar.find((item) => item.id === current.id)
      : undefined;

    const handleCountTap = () => {
      if (isCompleted) return;
      const nextCount = doneCount + 1;
      const hitTarget = nextCount >= current.count;
      const nextCounts = { ...progress.counts, [current.id]: nextCount };
      const completedSet = new Set(progress.completedIds);
      if (hitTarget) completedSet.add(current.id);
      const nextState: DailyProgressState = {
        ...progress,
        counts: nextCounts,
        completedIds: Array.from(completedSet),
      };
      setProgress(nextState);
      saveDailyProgress(nextState);

      if (settings.masbahaSoundEnabled) {
        if (hitTarget) {
          tapSoundEngine.playMilestoneChime(soundVolume);
        } else {
          tapSoundEngine.playTap(soundProfile, soundVolume);
        }
      }
      triggerHaptic(hitTarget ? 'heavy' : 'light', settings.hapticsEnabled);

      if (hitTarget && safeIdx < sessionItems.length - 1) {
        window.setTimeout(() => {
          setCardIdx((i) => Math.min(sessionItems.length - 1, i + 1));
        }, 340);
      } else if (hitTarget && safeIdx === sessionItems.length - 1) {
        showToast('تقبل الله منك! أتممت أذكار هذا الباب.', 'success');
      }
    };

    const handleResetOne = () => {
      const nextCounts = { ...progress.counts, [current.id]: 0 };
      const nextState: DailyProgressState = {
        ...progress,
        counts: nextCounts,
        completedIds: progress.completedIds.filter((id) => id !== current.id),
      };
      setProgress(nextState);
      saveDailyProgress(nextState);
    };

    return (
      <div className="min-h-dvh flex flex-col">
        <ScreenHeader
          title={activeCategoryMeta?.name || 'الأذكار المفضلة'}
          backTo="/azkar"
          action={
            <>
              {canManage && categoryId !== 'favorites' && (
                <IconButton
                  label="إضافة ذكر لهذا الباب"
                  variant="tinted"
                  onClick={() => openManageForm(undefined, categoryId)}
                >
                  <Plus className="w-5 h-5" />
                </IconButton>
              )}
              <IconButton
                label="إعدادات صوت النقر"
                variant={settings.masbahaSoundEnabled ? 'tinted' : 'surface'}
                onClick={() => setSoundSheetOpen(true)}
              >
                {settings.masbahaSoundEnabled ? (
                  <Volume2 className="w-4.5 h-4.5" />
                ) : (
                  <VolumeX className="w-4.5 h-4.5" />
                )}
              </IconButton>
            </>
          }
        />

        <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-4 flex flex-col justify-between gap-4 pb-[max(1.5rem,var(--nav-pad-bottom))]">
          {/* Session Progress Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--ink-2)]">
                الذكر {toArabicDigits(safeIdx + 1, settings.digitsMode)} من{' '}
                {toArabicDigits(sessionItems.length, settings.digitsMode)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] border border-[var(--line-strong)]">
                {current.isCustom ? 'إضافة خاصة' : current.grade}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--line)]">
              <div
                className="h-full bg-gradient-to-l from-[var(--gold)] to-[var(--primary)] transition-[width] duration-300"
                style={{ width: `${sessionPct}%` }}
              />
            </div>
          </div>

          {/* 3D Elevated Interactive Dhikr Card */}
          <div
            onClick={handleCountTap}
            role="button"
            tabIndex={0}
            aria-label={`عدّ الذكر ${current.title}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCountTap();
              }
            }}
            className={`azkar-card-3d rounded-lg p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5 cursor-pointer select-none relative overflow-hidden ${
              isCompleted ? '!border-[var(--success)]/55' : ''
            }`}
          >
            {/* Top gold hairline ornament */}
            <div
              className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-65"
              aria-hidden="true"
            />

            <div className="flex items-start justify-between gap-2">
              <h2 className="font-amiri text-xl font-bold text-[var(--primary)] leading-snug">
                {current.title}
              </h2>
              <div
                className="flex items-center gap-1.5 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {canManage && rawCustom && (
                  <>
                    <IconButton
                      label="تعديل الذكر"
                      variant="surface"
                      onClick={() => openManageForm(rawCustom)}
                      className="w-9 h-9 min-w-[36px] min-h-[36px]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </IconButton>
                    <IconButton
                      label="حذف الذكر"
                      variant="danger"
                      onClick={() => handleDeleteCustomDhikr(rawCustom.id, rawCustom.title)}
                      className="w-9 h-9 min-w-[36px] min-h-[36px]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </IconButton>
                  </>
                )}
                <IconButton
                  label="حفظ في المفضلة"
                  variant={isFav ? 'gold' : 'surface'}
                  onClick={() => setFavorites(toggleAzkarFavorite(current.id))}
                  className="w-9 h-9 min-w-[36px] min-h-[36px]"
                >
                  <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                </IconButton>
                <IconButton
                  label="نسخ الذكر"
                  variant="surface"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(current.text);
                      showToast('تم نسخ الذكر بنجاح', 'success');
                    } catch {
                      // ignore
                    }
                  }}
                  className="w-9 h-9 min-w-[36px] min-h-[36px]"
                >
                  <Copy className="w-4 h-4" />
                </IconButton>
                <IconButton
                  label="مشاركة الذكر"
                  variant="surface"
                  onClick={async () => {
                    const res = await shareUniversalItem({
                      type: 'azkar',
                      id: current.id,
                      categoryId: current.categoryId,
                      title: current.title,
                      text: current.text,
                      source: current.source,
                    });
                    if (res === 'copied') {
                      showToast('تم نسخ الذكر ورابطه المباشر', 'success');
                    }
                  }}
                  className="w-9 h-9 min-w-[36px] min-h-[36px]"
                >
                  <Share2 className="w-4 h-4" />
                </IconButton>
                <IconButton
                  label="تصفير العداد"
                  variant="surface"
                  onClick={handleResetOne}
                  className="w-9 h-9 min-w-[36px] min-h-[36px]"
                >
                  <RotateCcw className="w-4 h-4" />
                </IconButton>
              </div>
            </div>

            <p className="font-amiri text-2xl sm:text-[26px] leading-[2.15] text-[var(--ink)] text-center py-3">
              {current.text}
            </p>

            <div className="space-y-4">
              {(current.fadl || current.source) && (
                <div className="rounded-lg bg-[var(--surface-2)]/70 border border-[var(--line)] px-3.5 py-2.5 text-center space-y-0.5">
                  {current.fadl && (
                    <p className="text-xs font-semibold text-[var(--ink)] leading-relaxed">
                      {current.fadl}
                    </p>
                  )}
                  {current.source && (
                    <p className="text-xs font-semibold text-[var(--gold)]">
                      {current.source}
                    </p>
                  )}
                </div>
              )}

              <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--line)]">
                <div
                  className={`h-full transition-[width] duration-200 ${
                    isCompleted
                      ? 'bg-[var(--success)]'
                      : 'bg-gradient-to-l from-[var(--gold)] to-[var(--primary)]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Tactile 3D Tap-to-Count Button */}
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCountTap();
                  }}
                  className={`min-h-[54px] px-8 rounded-lg flex items-center justify-center gap-2.5 text-base font-semibold tabular-nums cursor-pointer ${
                    isCompleted ? 'btn-3d-gold' : 'btn-3d-primary'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>تم بحمد الله ({toArabicDigits(current.count, settings.digitsMode)})</span>
                    </>
                  ) : (
                    <>
                      <span>اضغط للذكر</span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-black/20 text-sm">
                        {toArabicDigits(doneCount, settings.digitsMode)} / {toArabicDigits(current.count, settings.digitsMode)}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3D Previous / Next Navigation Bar */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              size="md"
              fullWidth
              disabled={safeIdx <= 0}
              icon={<ChevronRight className="w-4 h-4" />}
              onClick={() => setCardIdx((i) => Math.max(0, i - 1))}
            >
              الذكر السابق
            </Button>

            <Button
              variant={safeIdx >= sessionItems.length - 1 ? 'gold' : 'primary'}
              size="md"
              fullWidth
              disabled={safeIdx >= sessionItems.length - 1}
              icon={<ChevronLeft className="w-4 h-4" />}
              onClick={() => setCardIdx((i) => Math.min(sessionItems.length - 1, i + 1))}
            >
              الذكر التالي
            </Button>
          </div>
        </div>

        {sharedSheets}
      </div>
    );
  }

  // Category Index View (/azkar)
  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="حصن المسلم والأذكار"
        action={
          <div className="flex items-center gap-1.5">
            {canManage && (
              <IconButton
                label="إضافة ذكر جديد"
                variant="tinted"
                onClick={() => openManageForm(undefined, 'morning')}
              >
                <Plus className="w-5 h-5" />
              </IconButton>
            )}
            <Button
              variant="gold"
              size="sm"
              icon={<Sparkles className="w-4 h-4" />}
              onClick={() => navigate('/tasbeeh')}
            >
              المسبحة
            </Button>
          </div>
        }
      />

      <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Hero Daily Progress & Library Summary Card */}
        <div className="azkar-card-3d rounded-lg p-4 sm:p-5 relative overflow-hidden">
          <div
            className="absolute top-0 inset-x-10 h-[2px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-lg btn-3d-primary flex items-center justify-center shrink-0 pointer-events-none">
                <BookOpen className="w-6 h-6 text-[#F3DC99]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-amiri text-xl font-bold text-[var(--ink)]">
                  الأذكار الكاملة من الكتاب والسنة
                </h2>
                <p className="text-xs text-[var(--ink-2)] font-semibold">
                  {toArabicDigits(AZKAR_CATEGORIES_LIST.length, settings.digitsMode)} بابًا ·{' '}
                  {toArabicDigits(allAzkar.length, settings.digitsMode)} ذكرًا ودعاءً موثّقًا
                </p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <div className="font-amiri text-2xl font-bold text-[var(--primary)] tabular-nums leading-none">
                {toArabicDigits(totalCompletedToday, settings.digitsMode)}
              </div>
              <div className="text-xs font-semibold text-[var(--gold)] mt-0.5">
                مُنجَز اليوم ({toArabicDigits(overallPct, settings.digitsMode)}%)
              </div>
            </div>
          </div>

          <div className="mt-3.5 h-2.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--line)]">
            <div
              className="h-full bg-gradient-to-l from-[var(--gold)] via-[#22A184] to-[var(--primary)] rounded-full transition-[width] duration-300"
              style={{ width: `${Math.max(overallPct > 0 ? 4 : 0, overallPct)}%` }}
            />
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في الأبواب أو نص الأذكار والأدعية..."
            aria-label="البحث في الأذكار"
            className="w-full h-11 ps-10 pe-3.5 rounded-lg bg-[var(--surface)] border border-[var(--line-strong)] text-sm text-[var(--ink)] shadow-sm focus:border-[var(--primary)]"
          />
        </div>

        <Segmented
          value={tab}
          onChange={setTab}
          ariaLabel="تصفية الأذكار"
          className="w-full"
          options={[
            {
              value: 'categories',
              label: `الأبواب (${toArabicDigits(AZKAR_CATEGORIES_LIST.length, settings.digitsMode)})`,
            },
            {
              value: 'favorites',
              label: `المفضلة (${toArabicDigits(favorites.length, settings.digitsMode)})`,
            },
          ]}
        />

        {tab === 'categories' ? (
          filteredCategories.length === 0 ? (
            <EmptyState
              icon={<Search className="w-7 h-7" />}
              title="لا توجد نتائج مطابقة"
              description="جرّب كلمة بحث أخرى مثل الصباح، النوم، الكرب، أو الرزق"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCategories.map(({ cat, total, done, customCount }) => {
                const catPct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
                const isDoneAll = total > 0 && done >= total;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCardIdx(0);
                      navigate(`/azkar/${cat.id}`);
                    }}
                    className={`azkar-card-3d rounded-lg p-4 text-start flex flex-col gap-2.5 cursor-pointer relative overflow-hidden ${
                      isDoneAll ? '!border-[var(--success)]/55' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-amiri text-[17px] font-bold text-[var(--ink)] leading-snug">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-[var(--ink-2)] mt-0.5 line-clamp-1">
                          {cat.description}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums shrink-0 flex items-center gap-1 ${
                          isDoneAll
                            ? 'btn-3d-gold'
                            : done > 0
                              ? 'btn-3d-primary'
                              : 'bg-[var(--surface-2)] text-[var(--ink-2)] border border-[var(--line)]'
                        }`}
                      >
                        {isDoneAll && <Check className="w-3 h-3" />}
                        {toArabicDigits(done, settings.digitsMode)}/{toArabicDigits(total, settings.digitsMode)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-auto">
                      <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            isDoneAll
                              ? 'bg-[var(--success)]'
                              : 'bg-gradient-to-l from-[var(--gold)] to-[var(--primary)]'
                          }`}
                          style={{ width: `${catPct}%` }}
                        />
                      </div>
                      {customCount > 0 && (
                        <span className="text-xs font-semibold text-[var(--primary)] shrink-0">
                          +{toArabicDigits(customCount, settings.digitsMode)} مضاف
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : favoriteItems.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-7 h-7" />}
            title="لا توجد أذكار مفضلة"
            description="اضغط على أيقونة العلامة أثناء قراءة الأذكار لإضافتها هنا"
          />
        ) : (
          <ListGroup>
            {favoriteItems.map((item) => (
              <ListRow
                key={item.id}
                title={item.title}
                subtitle={item.text}
                onClick={() => {
                  setCardIdx(0);
                  navigate('/azkar/favorites');
                }}
              />
            ))}
          </ListGroup>
        )}
      </div>

      {sharedSheets}
    </div>
  );
};
