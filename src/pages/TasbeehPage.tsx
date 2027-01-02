import React, { useEffect, useMemo, useRef, useState } from 'react';
import { requestDeleteConfirmation } from '../components/ConfirmSheet';
import {
  Check,
  Flame,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TasbeehCategory, TasbeehPhrase } from '../types';
import {
  BUILT_IN_TASBEEH_PHRASES,
  deleteTasbeehPhrase,
  saveTasbeehPhrase,
  subscribeToTasbeehPhrases,
} from '../services/communityContent';
import { TAP_SOUND_PROFILES, tapSoundEngine } from '../services/tapSoundEngine';
import { toArabicDigits } from '../utils/arabicNumbers';
import { triggerHaptic } from '../platform';
import { TapSoundSheet } from '../components/TapSoundSheet';
import {
  TasbeehCustomTargetSheet,
  TasbeehManageSheet,
  TasbeehPickerSheet,
} from '../features/tasbeeh';
import {
  Button,
  IconButton,
  ScreenHeader,
  Sheet,
  Surface,
} from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

const LIFETIME_KEY = 'fareed_lifetime_tasbeeh';
const DAILY_KEY = 'fareed_daily_tasbeeh_v2';
const CUSTOM_TARGET_KEY = 'fareed_tasbeeh_custom_target_v1';
const SESSION_KEY = 'fareed_tasbeeh_session_v1';
const DAILY_GOAL_KEY = 'fareed_tasbeeh_daily_goal_v1';
const STREAK_KEY = 'fareed_tasbeeh_streak_v1';

type TargetMode = '33' | '99' | '100' | '1000' | 'open' | 'custom';

interface DailyCounter {
  date: string;
  total: number;
}

interface TasbeehSession {
  phraseId: string;
  count: number;
  rounds: number;
  targetMode: TargetMode;
}

interface TasbeehStreak {
  lastDate: string;
  days: number;
}

const VALID_TARGET_MODES = new Set<TargetMode>(['33', '99', '100', '1000', 'open', 'custom']);
const DAILY_GOAL_PRESETS = [100, 300, 500, 1000];

function getDateKey(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadDailyCounter(): DailyCounter {
  const today = getDateKey();
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyCounter>;
      if (parsed.date === today && typeof parsed.total === 'number' && Number.isFinite(parsed.total)) {
        return { date: today, total: Math.max(0, Math.floor(parsed.total)) };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, total: 0 };
}

function saveDailyCounter(total: number): void {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ date: getDateKey(), total: Math.max(0, Math.floor(total)) }));
  } catch (err) {
    console.warn('[TasbeehPage] failed to save daily counter:', err);
  }
}

function loadSession(): TasbeehSession {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TasbeehSession>;
      const phraseId =
        typeof parsed.phraseId === 'string' && parsed.phraseId.trim()
          ? parsed.phraseId
          : BUILT_IN_TASBEEH_PHRASES[0].id;
      const count =
        typeof parsed.count === 'number' && Number.isFinite(parsed.count)
          ? Math.max(0, Math.floor(parsed.count))
          : 0;
      const rounds =
        typeof parsed.rounds === 'number' && Number.isFinite(parsed.rounds)
          ? Math.max(0, Math.floor(parsed.rounds))
          : 0;
      const targetMode =
        parsed.targetMode && VALID_TARGET_MODES.has(parsed.targetMode)
          ? parsed.targetMode
          : '33';
      return { phraseId, count, rounds, targetMode };
    }
  } catch {
    // ignore storage errors
  }
  return {
    phraseId: BUILT_IN_TASBEEH_PHRASES[0].id,
    count: 0,
    rounds: 0,
    targetMode: '33',
  };
}

function saveSession(session: TasbeehSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.warn('[TasbeehPage] failed to save session:', err);
  }
}

function loadDailyGoal(): number {
  try {
    const n = Number(localStorage.getItem(DAILY_GOAL_KEY) || 300);
    return Number.isInteger(n) && n >= 10 && n <= 100000 ? n : 300;
  } catch {
    return 300;
  }
}

function loadStreak(): TasbeehStreak {
  const today = getDateKey();
  const yesterday = getDateKey(-1);
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TasbeehStreak>;
      if (
        typeof parsed.lastDate === 'string' &&
        typeof parsed.days === 'number' &&
        Number.isFinite(parsed.days) &&
        parsed.days >= 0
      ) {
        if (parsed.lastDate === today || parsed.lastDate === yesterday) {
          return { lastDate: parsed.lastDate, days: Math.floor(parsed.days) };
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return { lastDate: '', days: 0 };
}

function bumpStreakOnActivity(current: TasbeehStreak): TasbeehStreak {
  const today = getDateKey();
  const yesterday = getDateKey(-1);
  if (current.lastDate === today) return current;
  const nextDays = current.lastDate === yesterday ? current.days + 1 : 1;
  const next: TasbeehStreak = { lastDate: today, days: nextDays };
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[TasbeehPage] failed to save streak:', err);
  }
  return next;
}

export const TasbeehPage: React.FC = () => {
  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const showToast = useUiStore((s) => s.showToast);

  const canManage = user?.role === 'owner' || user?.role === 'reader';

  const initialSession = useMemo(() => loadSession(), []);
  const [cloudPhrases, setCloudPhrases] = useState<TasbeehPhrase[]>([]);
  const [selectedPhraseId, setSelectedPhraseId] = useState<string>(initialSession.phraseId);
  const [count, setCount] = useState<number>(initialSession.count);
  const [rounds, setRounds] = useState<number>(initialSession.rounds);
  const [pulse, setPulse] = useState(false);

  const [targetMode, setTargetMode] = useState<TargetMode>(initialSession.targetMode);
  const [customTarget, setCustomTarget] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem(CUSTOM_TARGET_KEY) || 50);
      return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : 50;
    } catch {
      return 50;
    }
  });
  const [customTargetDraft, setCustomTargetDraft] = useState(String(customTarget));
  const [customTargetSheetOpen, setCustomTargetSheetOpen] = useState(false);

  const [dailyGoal, setDailyGoal] = useState<number>(() => loadDailyGoal());
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(dailyGoal));
  const [streak, setStreak] = useState<TasbeehStreak>(() => loadStreak());

  const [lifetime, setLifetime] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem(LIFETIME_KEY) || 0);
      return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    } catch {
      return 0;
    }
  });
  const [dailyTotal, setDailyTotal] = useState<number>(() => loadDailyCounter().total);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [phraseCategoryFilter, setPhraseCategoryFilter] = useState<'all' | TasbeehCategory>('all');
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);

  // Owner / Reader quick phrase editor sheet
  const [manageOpen, setManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formText, setFormText] = useState('');
  const [formFadl, setFormFadl] = useState('');
  const [formTarget, setFormTarget] = useState('33');
  const [formCategory, setFormCategory] = useState<TasbeehCategory>('custom');
  const [savingPhrase, setSavingPhrase] = useState(false);
  const pulseTimerRef = useRef<number | null>(null);
  const goalToastDateRef = useRef<string>('');

  useEffect(() => {
    return subscribeToTasbeehPhrases(setCloudPhrases);
  }, []);

  useEffect(() => {
    saveSession({ phraseId: selectedPhraseId, count, rounds, targetMode });
  }, [selectedPhraseId, count, rounds, targetMode]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const allPhrases = useMemo(() => {
    const activeCloud = cloudPhrases.filter((p) => p.enabled !== false);
    return [...activeCloud, ...BUILT_IN_TASBEEH_PHRASES];
  }, [cloudPhrases]);

  const quickPhrases = useMemo(() => BUILT_IN_TASBEEH_PHRASES.slice(0, 4), []);

  const filteredPickerPhrases = useMemo(() => {
    if (phraseCategoryFilter === 'all') return allPhrases;
    return allPhrases.filter((p) => p.category === phraseCategoryFilter);
  }, [allPhrases, phraseCategoryFilter]);

  const currentPhrase = useMemo(() => {
    return allPhrases.find((p) => p.id === selectedPhraseId) || allPhrases[0];
  }, [allPhrases, selectedPhraseId]);

  const numericTarget = useMemo(() => {
    if (targetMode === 'open') return null;
    if (targetMode === 'custom') return customTarget;
    return Number(targetMode);
  }, [targetMode, customTarget]);

  const reachedTarget = numericTarget !== null && count >= numericTarget;
  const progressPct =
    numericTarget !== null ? Math.min(100, (count / Math.max(1, numericTarget)) * 100) : 0;

  const dailyProgressPct = Math.min(100, (dailyTotal / Math.max(1, dailyGoal)) * 100);
  const dailyGoalReached = dailyTotal >= dailyGoal;

  const soundProfile = settings.masbahaSoundProfile || 'wood_bead';
  const soundVolume = settings.masbahaSoundVolume ?? 0.75;
  const activeSoundMeta =
    TAP_SOUND_PROFILES.find((s) => s.id === soundProfile) || TAP_SOUND_PROFILES[0];

  const handleSelectPhrase = (phrase: TasbeehPhrase) => {
    setSelectedPhraseId(phrase.id);
    setCount(0);
    setRounds(0);
    if (phrase.defaultTarget) {
      setCustomTarget(phrase.defaultTarget);
      setCustomTargetDraft(String(phrase.defaultTarget));
      if (
        phrase.defaultTarget === 33 ||
        phrase.defaultTarget === 99 ||
        phrase.defaultTarget === 100 ||
        phrase.defaultTarget === 1000
      ) {
        setTargetMode(String(phrase.defaultTarget) as TargetMode);
      } else {
        setTargetMode('custom');
      }
    }
    triggerHaptic('light', settings.hapticsEnabled);
  };

  const handleTap = () => {
    setPulse(true);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      pulseTimerRef.current = null;
      setPulse(false);
    }, 115);

    let nextCount = count + 1;
    let hitTarget = false;
    if (numericTarget !== null) {
      if (nextCount === numericTarget) {
        hitTarget = true;
        setRounds((r) => r + 1);
      } else if (nextCount > numericTarget) {
        nextCount = 1;
      }
    }
    setCount(nextCount);

    const nextLifetime = lifetime + 1;
    setLifetime(nextLifetime);
    try {
      localStorage.setItem(LIFETIME_KEY, String(nextLifetime));
    } catch (err) {
      console.warn('[TasbeehPage] failed to save lifetime counter:', err);
    }

    const nextDaily = dailyTotal + 1;
    setDailyTotal(nextDaily);
    saveDailyCounter(nextDaily);

    const nextStreak = bumpStreakOnActivity(streak);
    if (nextStreak !== streak) {
      setStreak(nextStreak);
    }

    const today = getDateKey();
    if (dailyTotal < dailyGoal && nextDaily >= dailyGoal && goalToastDateRef.current !== today) {
      goalToastDateRef.current = today;
      showToast('تقبّل الله طاعتك — أتممت ورد التسبيح اليومي!', 'success');
    }

    if (settings.masbahaSoundEnabled) {
      if (hitTarget) {
        tapSoundEngine.playMilestoneChime(soundVolume);
      } else {
        tapSoundEngine.playTap(soundProfile, soundVolume);
      }
    }
    triggerHaptic(hitTarget ? 'heavy' : 'light', settings.hapticsEnabled);
  };

  const handleUndo = () => {
    if (count <= 0) return;
    const hitPreviousRound = numericTarget !== null && count === numericTarget;
    setCount((c) => Math.max(0, c - 1));
    if (hitPreviousRound) {
      setRounds((r) => Math.max(0, r - 1));
    }
    const nextLifetime = Math.max(0, lifetime - 1);
    setLifetime(nextLifetime);
    try {
      localStorage.setItem(LIFETIME_KEY, String(nextLifetime));
    } catch (err) {
      console.warn('[TasbeehPage] failed to update lifetime counter:', err);
    }
    const nextDaily = Math.max(0, dailyTotal - 1);
    setDailyTotal(nextDaily);
    saveDailyCounter(nextDaily);
    triggerHaptic('light', settings.hapticsEnabled);
  };

  const handleReset = () => {
    if (count === 0 && rounds === 0) return;
    setCount(0);
    setRounds(0);
    triggerHaptic('light', settings.hapticsEnabled);
    showToast('تم تصفير الجلسة الحالية مع حفظ الإجمالي واليومي', 'info');
  };

  const handleApplyCustomTarget = () => {
    const parsed = Math.round(Number(customTargetDraft));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100000) {
      showToast('أدخل رقمًا صحيحًا بين ١ و ١٠٠٠٠٠', 'warning');
      return;
    }
    setCustomTarget(parsed);
    setTargetMode('custom');
    setCount(0);
    setRounds(0);
    try {
      localStorage.setItem(CUSTOM_TARGET_KEY, String(parsed));
    } catch (err) {
      console.warn('[TasbeehPage] failed to save custom target:', err);
    }
    setCustomTargetSheetOpen(false);
    showToast(`تم ضبط الهدف المخصص على ${toArabicDigits(parsed, settings.digitsMode)}`, 'success');
  };

  const handleApplyDailyGoal = (goalValue?: number) => {
    const parsed = Math.round(goalValue ?? Number(goalDraft));
    if (!Number.isFinite(parsed) || parsed < 10 || parsed > 100000) {
      showToast('أدخل هدفًا يوميًا بين ١٠ و ١٠٠٠٠٠', 'warning');
      return;
    }
    setDailyGoal(parsed);
    setGoalDraft(String(parsed));
    try {
      localStorage.setItem(DAILY_GOAL_KEY, String(parsed));
    } catch (err) {
      console.warn('[TasbeehPage] failed to save daily goal:', err);
    }
    setGoalSheetOpen(false);
    showToast(`تم تحديد الورد اليومي: ${toArabicDigits(parsed, settings.digitsMode)} تسبيحة`, 'success');
  };

  const openPhraseForm = (phrase?: TasbeehPhrase) => {
    if (phrase) {
      setEditingId(phrase.id);
      setFormText(phrase.text);
      setFormFadl(phrase.fadl || '');
      setFormTarget(String(phrase.defaultTarget || 33));
      setFormCategory(phrase.category || 'custom');
    } else {
      setEditingId(null);
      setFormText('');
      setFormFadl('');
      setFormTarget('33');
      setFormCategory('custom');
    }
  };

  const handleSavePhrase = async () => {
    if (!user) return;
    if (!formText.trim()) {
      showToast('يرجى كتابة نص الذكر.', 'warning');
      return;
    }
    const targetNum = Math.max(1, Math.min(100000, Math.round(Number(formTarget) || 33)));
    setSavingPhrase(true);
    try {
      const savedId = await saveTasbeehPhrase(
        {
          id: editingId || undefined,
          text: formText,
          fadl: formFadl,
          defaultTarget: targetNum,
          category: formCategory,
          enabled: true,
        },
        user.uid
      );
      setSelectedPhraseId(savedId);
      openPhraseForm();
      showToast(editingId ? 'تم تحديث الذكر في السحابة.' : 'تمت إضافة الذكر للمسبحة.', 'success');
    } catch (err) {
      console.warn('[TasbeehPage] saveTasbeehPhrase failed:', err);
      showToast('تعذر حفظ الذكر؛ تأكد من إعدادات الحماية وصلاحية الحساب.', 'danger');
    } finally {
      setSavingPhrase(false);
    }
  };

  const handleDeletePhrase = async (phrase: TasbeehPhrase) => {
    if (!user) return;
    const uid = user.uid;
    requestDeleteConfirmation({
      itemName: phrase.text,
      description: 'سيُحذف هذا الذكر المخصّص من المسبحة.',
      onConfirm: async () => {
        try {
          await deleteTasbeehPhrase(phrase.id, phrase.text, uid);
          if (selectedPhraseId === phrase.id) {
            setSelectedPhraseId(BUILT_IN_TASBEEH_PHRASES[0].id);
          }
          showToast('تم حذف الذكر بنجاح.', 'info');
        } catch (err) {
          console.warn('[TasbeehPage] deleteTasbeehPhrase failed:', err);
          showToast('تعذر حذف الذكر.', 'danger');
        }
      },
    });
  };

  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    numericTarget !== null
      ? ringCircumference * (1 - progressPct / 100)
      : ringCircumference;

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="المسبحة الإلكترونية"
        backTo="/more"
        action={
          <>
            {canManage && (
              <IconButton
                label="إدارة أذكار المسبحة"
                variant="ghost"
                onClick={() => {
                  openPhraseForm();
                  setManageOpen(true);
                }}
              >
                <Plus className="w-5 h-5 text-[var(--primary)]" />
              </IconButton>
            )}
            <IconButton
              label="اختيار صوت التسبيح"
              variant="ghost"
              onClick={() => setSoundSheetOpen(true)}
            >
              {settings.masbahaSoundEnabled ? (
                <Volume2 className="w-5 h-5 text-[var(--primary)]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[var(--ink-2)]" />
              )}
            </IconButton>
            <IconButton label="تصفير العداد" variant="ghost" onClick={handleReset}>
              <RotateCcw className="w-5 h-5" />
            </IconButton>
          </>
        }
      />

      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-4 flex flex-col justify-between gap-4 text-center">
        {/* Daily Goal & Streak Progress Bar */}
        <button
          type="button"
          onClick={() => {
            setGoalDraft(String(dailyGoal));
            setGoalSheetOpen(true);
          }}
          className="w-full text-start rounded-lg bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--line-strong)] px-4 py-3 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
              <Target className="w-4 h-4 text-[var(--primary)]" />
              الورد اليومي
              <span className="text-[var(--ink-2)] font-medium tabular-nums">
                · {toArabicDigits(dailyTotal, settings.digitsMode)} / {toArabicDigits(dailyGoal, settings.digitsMode)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--gold)] tabular-nums">
              {streak.days > 0 && (
                <>
                  <Flame className="w-3.5 h-3.5" />
                  {toArabicDigits(streak.days, settings.digitsMode)} يوم
                </>
              )}
              {streak.days === 0 && (dailyGoalReached ? 'مكتمل' : 'تعديل الهدف')}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${
                dailyGoalReached ? 'bg-[var(--success)]' : 'bg-[var(--primary)]'
              }`}
              style={{ width: `${dailyProgressPct}%` }}
            />
          </div>
        </button>

        {/* Target Preset Strip & Quick Phrase Switcher */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 justify-start sm:justify-center">
            {quickPhrases.map((p) => {
              const selected = p.id === currentPhrase.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPhrase(p)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--primary-tint)] text-[var(--primary)] border-[var(--line-strong)]'
                      : 'bg-[var(--surface)] text-[var(--ink-2)] border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  {p.text.split(' ').slice(0, 2).join(' ')}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                { id: '33', label: toArabicDigits(33, settings.digitsMode) },
                { id: '99', label: toArabicDigits(99, settings.digitsMode) },
                { id: '100', label: toArabicDigits(100, settings.digitsMode) },
                { id: '1000', label: toArabicDigits(1000, settings.digitsMode) },
                { id: 'open', label: 'مفتوح' },
                {
                  id: 'custom',
                  label:
                    targetMode === 'custom'
                      ? `مخصص (${toArabicDigits(customTarget, settings.digitsMode)})`
                      : 'مخصص',
                },
              ] as const
            ).map((opt) => {
              const active = targetMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === 'custom') {
                      setCustomTargetDraft(String(customTarget));
                      setCustomTargetSheetOpen(true);
                    } else {
                      setTargetMode(opt.id);
                      setCount(0);
                      setRounds(0);
                    }
                    triggerHaptic('light', settings.hapticsEnabled);
                  }}
                  className={`min-h-[40px] px-3.5 rounded-md text-xs font-semibold cursor-pointer ${
                    active ? 'btn-3d-primary' : 'btn-3d-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setPickerOpen(true)}
            >
              تغيير الذكر ({toArabicDigits(allPhrases.length, settings.digitsMode)})
            </Button>
            <Button
              variant="ghost"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setSoundSheetOpen(true)}
            >
              {settings.masbahaSoundEnabled ? activeSoundMeta.label : 'صامت'}
            </Button>
          </div>
        </div>

        {/* Main Interactive Tap Canvas */}
        <div
          className="azkar-card-3d rounded-lg p-5 sm:p-6 flex-1 min-h-[320px] flex flex-col items-center justify-center gap-5 cursor-pointer select-none relative overflow-hidden"
          onClick={handleTap}
          role="button"
          tabIndex={0}
          aria-label={`تسبيح ${currentPhrase.text}، العداد ${count}`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTap();
            }
          }}
        >
          <div
            className="absolute top-0 inset-x-10 h-[2px] bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-65"
            aria-hidden="true"
          />
          <p className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--ink)] leading-relaxed px-2">
            {currentPhrase.text}
          </p>

          {/* Animated SVG Progress Ring + Counter */}
          <div
            className={`relative w-44 h-44 flex items-center justify-center transition-transform duration-100 transform-gpu ${
              pulse ? 'scale-95' : 'scale-100'
            }`}
          >
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 176 176" aria-hidden="true">
              <circle
                cx="88"
                cy="88"
                r={ringRadius}
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth="8"
              />
              {numericTarget !== null && (
                <circle
                  cx="88"
                  cy="88"
                  r={ringRadius}
                  fill="none"
                  stroke={reachedTarget ? 'var(--success)' : 'var(--primary)'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-150"
                />
              )}
            </svg>

            <div
              className={`absolute inset-4 rounded-full flex flex-col items-center justify-center gap-0.5 transition-transform duration-100 ${
                reachedTarget
                  ? 'btn-3d-gold'
                  : 'tasbeeh-bead-3d text-[var(--primary)]'
              }`}
            >
              <span className="font-amiri text-5xl font-bold tabular-nums leading-none">
                {toArabicDigits(count, settings.digitsMode)}
              </span>
              {numericTarget !== null ? (
                <span className="text-xs font-semibold flex items-center gap-1 mt-1">
                  {reachedTarget && <Check className="w-3.5 h-3.5" />}
                  من {toArabicDigits(numericTarget, settings.digitsMode)}
                </span>
              ) : (
                <span className="text-xs font-semibold mt-1">اضغط للذكر</span>
              )}
            </div>
          </div>

          {currentPhrase.fadl && (
            <p className="text-xs font-medium text-[var(--ink-2)] max-w-sm leading-relaxed">
              {currentPhrase.fadl}
            </p>
          )}

          {count > 0 && (
            <div
              className="absolute top-3 end-3"
              onClick={(e) => e.stopPropagation()}
            >
              <IconButton label="تراجع خطوة" variant="surface" onClick={handleUndo}>
                <Undo2 className="w-4 h-4 text-[var(--ink-2)]" />
              </IconButton>
            </div>
          )}
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-2">
          <Surface variant="inset" padding="sm" className="space-y-0.5">
            <div className="text-sm font-semibold text-[var(--primary)] tabular-nums">
              {toArabicDigits(rounds, settings.digitsMode)}
            </div>
            <div className="text-xs text-[var(--ink-2)]">الدورات</div>
          </Surface>
          <Surface variant="inset" padding="sm" className="space-y-0.5">
            <div className="text-sm font-semibold text-[var(--gold)] tabular-nums">
              {toArabicDigits(dailyTotal, settings.digitsMode)}
            </div>
            <div className="text-xs text-[var(--ink-2)]">اليوم</div>
          </Surface>
          <Surface variant="inset" padding="sm" className="space-y-0.5">
            <div className="text-sm font-semibold text-[var(--ink)] tabular-nums">
              {toArabicDigits(lifetime, settings.digitsMode)}
            </div>
            <div className="text-xs text-[var(--ink-2)]">الإجمالي</div>
          </Surface>
        </div>
      </div>

      {/* Phrase Picker Sheet */}
      <TasbeehPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        canManage={canManage}
        digitsMode={settings.digitsMode}
        phraseCategoryFilter={phraseCategoryFilter}
        onFilterChange={setPhraseCategoryFilter}
        phrases={filteredPickerPhrases}
        selectedPhraseId={currentPhrase.id}
        onSelectPhrase={(p) => {
          handleSelectPhrase(p);
          setPickerOpen(false);
        }}
        onOpenManage={() => {
          setPickerOpen(false);
          openPhraseForm();
          setManageOpen(true);
        }}
      />

      {/* Custom Target Count Sheet */}
      <TasbeehCustomTargetSheet
        open={customTargetSheetOpen}
        onClose={() => setCustomTargetSheetOpen(false)}
        draft={customTargetDraft}
        onDraftChange={setCustomTargetDraft}
        digitsMode={settings.digitsMode}
        onApply={handleApplyCustomTarget}
      />

      {/* Daily Goal Sheet */}
      <Sheet
        open={goalSheetOpen}
        onClose={() => setGoalSheetOpen(false)}
        title="ضبط الورد اليومي للتسبيح"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DAILY_GOAL_PRESETS.map((preset) => {
              const active = dailyGoal === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleApplyDailyGoal(preset)}
                  className={`min-h-[44px] rounded-md text-xs font-semibold tabular-nums cursor-pointer ${
                    active ? 'btn-3d-primary' : 'btn-3d-secondary'
                  }`}
                >
                  {toArabicDigits(preset, settings.digitsMode)}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tasbeeh-daily-goal" className="block text-xs font-semibold text-[var(--ink-2)]">
              أو أدخل عددًا مخصصًا (١٠ - ١٠٠٠٠٠)
            </label>
            <input
              id="tasbeeh-daily-goal"
              type="number"
              inputMode="numeric"
              min={10}
              max={100000}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] tabular-nums"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="primary" className="flex-1" onClick={() => handleApplyDailyGoal()}>
              حفظ الهدف
            </Button>
            <Button variant="secondary" onClick={() => setGoalSheetOpen(false)}>
              إلغاء
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Sound Picker Sheet */}
      <TapSoundSheet
        open={soundSheetOpen}
        onClose={() => setSoundSheetOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      {/* Owner/Reader Cloud Phrase Manager Sheet */}
      {canManage && (
        <TasbeehManageSheet
          open={manageOpen}
          onClose={() => setManageOpen(false)}
          editingId={editingId}
          formText={formText}
          onFormTextChange={setFormText}
          formFadl={formFadl}
          onFormFadlChange={setFormFadl}
          formTarget={formTarget}
          onFormTargetChange={setFormTarget}
          formCategory={formCategory}
          onFormCategoryChange={setFormCategory}
          savingPhrase={savingPhrase}
          onSave={handleSavePhrase}
          onCancelEdit={() => openPhraseForm()}
          cloudPhrases={cloudPhrases}
          digitsMode={settings.digitsMode}
          onEditPhrase={(p) => openPhraseForm(p)}
          onDeletePhrase={handleDeletePhrase}
        />
      )}
    </div>
  );
};
