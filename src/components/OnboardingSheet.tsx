import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Crown,
  Film,
  Headphones,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
  Type,
  Users,
} from 'lucide-react';
import { Button, Sheet } from '../design/ui';
import { getResolvedPrayerTimesFromPrefs } from '../services/prayerTimes';
import { requestAndSchedulePrayerNotifications } from '../platform';
import type { SettingsState } from '../types';

export type TourRole = 'user' | 'reader' | 'owner';

interface OnboardingSheetProps {
  open: boolean;
  tourRole?: TourRole;
  userName?: string;
  settings: SettingsState;
  onUpdateSettings: (partial: Partial<SettingsState>) => void;
  onClose: () => void;
}

interface TourStep {
  icon: React.ComponentType<{ className?: string }>;
  kicker?: string;
  title: string;
  description: string;
  highlight?: string;
}

const USER_STEPS: TourStep[] = [
  {
    icon: BookOpen,
    kicker: 'جولة المستمع',
    title: 'سكينةُ التلاوة والمصحف',
    description:
      'استمع إلى تلاوات القارئ فريد حسين برواية حفص عن عاصم، واقرأ المصحف الشريف مع تتبّع الآيات، حتى دون اتصال بالإنترنت.',
  },
  {
    icon: Headphones,
    kicker: 'رفيق يومك',
    title: 'الاستماع المتواصل والتدبّر',
    description:
      'احفظ السور على جهازك، وضع علامات متعددة، واستفد من مؤقت النوم وتكرار المقاطع للحفظ والمراجعة بكل هدوء.',
  },
  {
    icon: Bell,
    kicker: 'الأذان والأذكار',
    title: 'مواقيت الصلاة والتنبيهات',
    description:
      'يمكنك تفعيل تنبيهات الأذان وأذكار الصباح والمساء الآن أو لاحقًا من الإعدادات. على الهاتف تعمل التنبيهات محليًا حتى في الخلفية.',
  },
];

const READER_STEPS: TourStep[] = [
  {
    icon: Sparkles,
    kicker: 'رسالة تاريخية للقارئ',
    title: 'أهلًا بك يا حاملَ كتابِ الله',
    description:
      'من هنا تبدأ مسيرةُ توثيقِ صوتك وإهدائه للمستمعين في مشارق الأرض ومغاربها. كل تلاوة ترفعها تصبح أثرًا طيبًا باقيًا وصدقةً جاريةً تصل إلى قلوب الناس بخشوعٍ وسكينة.',
    highlight: 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
  },
  {
    icon: Mic,
    kicker: 'استوديو القارئ',
    title: 'رفع التلاوات وإدارة مكتبتك',
    description:
      'من قسم «الاستوديو» يمكنك رفع السور الصوتية، تحديث بياناتها، اختيار حالتها (منشورة أو مسودة)، ومراقبة عدد مرات الاستماع بوضوح.',
  },
  {
    icon: BookOpen,
    kicker: 'المزامنة القرآنية الدقيقة',
    title: 'ربط الصوت بالآيات لحظةً بلحظة',
    description:
      'يساعدك «استوديو المزامنة» على ضبط توقيت كل آية وكلمة مع تلاوتك لتضيء الآيات أمام المستمعين أثناء القراءة والاستماع معًا.',
  },
  {
    icon: Film,
    kicker: 'المقاطع والملف التعريفي',
    title: 'إلهام القلوب وتحديث سيرتك',
    description:
      'يمكنك نشر المقاطع المرئية القصيرة من قسم «المقاطع»، وتحديث صورتك الشخصية ونبذتك الرسمية ليظهر حضورك بأبهى صورة في كل شاشة.',
  },
];

const OWNER_STEPS: TourStep[] = [
  {
    icon: Crown,
    kicker: 'جولة المالك التنفيذية',
    title: 'لوحة القيادة والحوكمة الكاملة',
    description:
      'مرحبًا بك في مركز إدارة المنصة. تمكّنك لوحة المالك من الإشراف الشامل على الهوية البصرية، المحتوى، الصلاحيات، وحماية استقرار التطبيق.',
  },
  {
    icon: Type,
    kicker: 'الهوية والخطوط',
    title: 'خط المصحف المعتمد ومشهد الافتتاحية',
    description:
      'أنت وحدك صاحب صلاحية اعتماد خط قراءة المصحف لجميع المستخدمين، إلى جانب ضبط عبارة الإهداء وسرعة كتابة التوقيع بالريشة في شاشة الافتتاحية.',
  },
  {
    icon: Scale,
    kicker: 'الحوكمة والأذان',
    title: 'الوثائق القانونية وأصوات الأذان',
    description:
      'من تبويبات المالك يمكنك تعديل سياسة الخصوصية وشروط الاستخدام وخطوطها مباشرة، وإدارة مكتبة أصوات الأذان وتحديثها فورًا لدى المستمعين.',
  },
  {
    icon: Users,
    kicker: 'الأمان والرقابة',
    title: 'إدارة الأدوار وسجل التدقيق',
    description:
      'تحكّم في صلاحيات القارئ والمستخدمين، وراجع سجل التدقيق الأمني وقوالب رسائل البريد لتبقى المنصة موثوقة ومحمية في كل الأوقات.',
  },
];

const TOUR_META: Record<
  TourRole,
  { sheetTitle: string; finishLabel: string; accent: 'primary' | 'gold' }
> = {
  user: {
    sheetTitle: 'مرحبًا بك في تطبيق القارئ فريد حسين',
    finishLabel: 'ابدأ التلاوة',
    accent: 'primary',
  },
  reader: {
    sheetTitle: 'جولة القارئ التاريخية',
    finishLabel: 'الانطلاق إلى الاستوديو',
    accent: 'gold',
  },
  owner: {
    sheetTitle: 'جولة المالك التعريفية',
    finishLabel: 'إلى لوحة المالك',
    accent: 'gold',
  },
};

export const OnboardingSheet: React.FC<OnboardingSheetProps> = ({
  open,
  tourRole = 'user',
  userName,
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [notifGranted, setNotifGranted] = useState(false);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      setNotifFeedback(null);
    }
  }, [open, tourRole]);

  const steps =
    tourRole === 'owner'
      ? OWNER_STEPS
      : tourRole === 'reader'
        ? READER_STEPS
        : USER_STEPS;

  const meta = TOUR_META[tourRole];
  const step = steps[stepIndex] ?? steps[0];
  const Icon = step.icon;
  const isLast = stepIndex === steps.length - 1;

  const finish = () => {
    if (tourRole === 'user') {
      onUpdateSettings({ onboardingCompleted: true });
    }
    onClose();
  };

  const handleEnableNotifications = async () => {
    try {
      const { prefs, prayerTimes } = getResolvedPrayerTimesFromPrefs(settings.digitsMode);
      const result = await requestAndSchedulePrayerNotifications({
        enabledPrayers: prefs.enabledPrayers,
        prayerTimes,
        azkarMorning: true,
        azkarEvening: true,
      });
      setNotifFeedback(result.message);
      if (result.granted) {
        setNotifGranted(true);
        onUpdateSettings({
          notifAdhan: true,
          notifAzkarMorning: true,
          notifAzkarEvening: true,
        });
      }
    } catch (err) {
      console.warn('[OnboardingSheet] enable notifications failed:', err);
      setNotifFeedback('تعذر تفعيل التنبيهات حاليًا، يمكنك تفعيلها لاحقًا من الإعدادات.');
    }
  };

  const isGoldAccent = meta.accent === 'gold';

  return (
    <Sheet
      open={open}
      onClose={finish}
      title={meta.sheetTitle}
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={finish}>
            تخطي
          </Button>
          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                السابق
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => (isLast ? finish() : setStepIndex((i) => i + 1))}
            >
              {isLast ? meta.finishLabel : 'التالي'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center space-y-4 py-2">
        {/* Top ornamental crest */}
        <div className="relative">
          <div
            className={`w-16 h-16 rounded-lg border flex items-center justify-center shadow-sm ${
              isGoldAccent
                ? 'bg-gradient-to-br from-[color-mix(in_srgb,var(--gold)_22%,var(--surface-2))] to-[var(--primary-tint)] text-[var(--gold)] border-[color-mix(in_srgb,var(--gold)_52%,transparent)]'
                : 'bg-[var(--primary-tint)] text-[var(--primary)] border-[var(--line-strong)]'
            }`}
          >
            <Icon className="w-8 h-8" />
          </div>
          {tourRole !== 'user' && (
            <span
              className="absolute -bottom-1.5 -start-1.5 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] border-2 border-[var(--surface)] flex items-center justify-center"
              aria-hidden="true"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        {(step.kicker || (stepIndex === 0 && userName)) && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            {step.kicker && (
              <span
                className={
                  isGoldAccent ? 'text-[var(--gold)]' : 'text-[var(--primary)]'
                }
              >
                {step.kicker}
              </span>
            )}
            {stepIndex === 0 && userName && tourRole !== 'user' && (
              <span className="text-[var(--ink-2)]">· {userName}</span>
            )}
          </div>
        )}

        <div className="space-y-2.5 max-w-sm">
          <h3 className="font-amiri text-2xl font-bold text-[var(--ink)] leading-snug">
            {step.title}
          </h3>
          <p className="text-sm text-[var(--ink-2)] leading-relaxed">
            {step.description}
          </p>
        </div>

        {step.highlight && (
          <div className="w-full max-w-xs rounded-md border border-[color-mix(in_srgb,var(--gold)_38%,var(--line))] bg-[var(--surface-2)] px-4 py-2.5">
            <p className="font-quran text-lg text-[var(--primary)] leading-loose">
              ﴿ {step.highlight} ﴾
            </p>
          </div>
        )}

        {tourRole === 'user' && isLast && (
          <div className="w-full max-w-sm space-y-2 pt-1">
            <Button
              variant={notifGranted ? 'secondary' : 'primary'}
              fullWidth
              icon={notifGranted ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              onClick={handleEnableNotifications}
            >
              {notifGranted ? 'تم تفعيل التنبيهات' : 'السماح بالإشعارات الآن'}
            </Button>
            {notifFeedback && (
              <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                {notifFeedback}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-0.5 pt-1" aria-label="تقدم الجولة">
          {steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`الخطوة ${idx + 1}`}
              aria-current={idx === stepIndex ? 'step' : undefined}
              onClick={() => setStepIndex(idx)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-150 ${
                  idx === stepIndex
                    ? isGoldAccent
                      ? 'w-7 bg-[var(--gold)]'
                      : 'w-7 bg-[var(--primary)]'
                    : 'w-2 bg-[var(--line-strong)]'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
};
