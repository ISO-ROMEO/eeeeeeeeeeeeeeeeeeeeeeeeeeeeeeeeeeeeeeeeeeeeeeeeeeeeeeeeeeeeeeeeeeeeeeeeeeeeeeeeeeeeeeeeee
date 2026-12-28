import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Award,
  Bell,
  BookMarked,
  BookOpen,
  ChevronLeft,
  Clock,
  Compass,
  Crown,
  ExternalLink,
  Film,
  HardDrive,
  Headphones,
  HeartHandshake,
  Library,
  Mic,
  Music2,
  Navigation,
  Pause,
  Play,
  ScrollText,
  Settings,
  Share2,
  Sparkles,
  Tv,
} from 'lucide-react';
import mishkahArchwayImg from '../assets/images/mishkah_archway_frame_1798233262390.jpg';
import mishkahBannerWideImg from '../assets/images/mishkah_banner_wide_1798233264093.jpg';
import type { Recitation } from '../types';
import { getSurahMeta, SURAHS_META } from '../data/quranData';
import { getResolvedPrayerTimesFromPrefs } from '../services/prayerTimes';
import { PRAYER_PREFS_UPDATED_EVENT } from '../services/permissions';
import {
  NOTIFICATION_INBOX_UPDATED_EVENT,
  loadNotificationInbox,
} from '../services/notificationPlanner';
import { formatArabicClock, toArabicDigits } from '../utils/arabicNumbers';
import { getEffectiveShareConfig } from '../utils/shareApp';
import { prefetchRoute } from '../utils/routePrefetch';
import {
  Button,
  ListGroup,
  ListRow,
  Surface,
} from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';
import { ReciterPortrait } from '../components/ReciterPortrait';

interface HomePageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean, targetRoute?: 'now' | 'read') => void;
  onTogglePlayPause: () => void;
}

interface HubItem {
  to: string;
  title: string;
  subtitle: string;
  accent: 'primary' | 'gold';
  Icon: React.ComponentType<{ className?: string }>;
}

const KNOWLEDGE_HUB: HubItem[] = [
  {
    to: '/quran',
    title: 'المصحف',
    subtitle: 'السور الـ ١١٤ كاملة',
    accent: 'primary',
    Icon: BookOpen,
  },
  {
    to: '/tafsir',
    title: 'التفاسير',
    subtitle: '٧ تفاسير بدون نت',
    accent: 'gold',
    Icon: BookMarked,
  },
  {
    to: '/hadith',
    title: 'الأحاديث',
    subtitle: 'موسوعة وشرح كامل',
    accent: 'primary',
    Icon: ScrollText,
  },
  {
    to: '/books',
    title: 'المكتبة',
    subtitle: 'كتب ومرئيات شرعية',
    accent: 'gold',
    Icon: Library,
  },
];

const WORSHIP_HUB: HubItem[] = [
  {
    to: '/prayer',
    title: 'المواقيت',
    subtitle: 'أوقات الصلاة والأذان',
    accent: 'primary',
    Icon: Clock,
  },
  {
    to: '/prayer/qibla',
    title: 'القبلة',
    subtitle: 'اتجاه الكعبة المشرّفة',
    accent: 'gold',
    Icon: Navigation,
  },
  {
    to: '/azkar',
    title: 'الأذكار',
    subtitle: 'حصن المسلم اليومي',
    accent: 'primary',
    Icon: Compass,
  },
  {
    to: '/duas',
    title: 'الأدعية',
    subtitle: 'قرآنية ونبوية مأثورة',
    accent: 'gold',
    Icon: HeartHandshake,
  },
  {
    to: '/tasbeeh',
    title: 'المسبحة',
    subtitle: 'تسبيح وأهداف يومية',
    accent: 'primary',
    Icon: Sparkles,
  },
  {
    to: '/more',
    title: 'الديوان',
    subtitle: 'الحساب والتنبيهات والتوقيع',
    accent: 'gold',
    Icon: Bell,
  },
];

const MEDIA_HUB: HubItem[] = [
  {
    to: '/nasheeds',
    title: 'الأناشيد والابتهالات',
    subtitle: 'باقة مختارة من الإصدارات الروحانية',
    accent: 'gold',
    Icon: Music2,
  },
  {
    to: '/reciters',
    title: 'ديوان القُرّاء',
    subtitle: 'بث مباشر وتنزيل للاستماع بلا إنترنت',
    accent: 'primary',
    Icon: Headphones,
  },
];

function getArabicGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'صباح الطمأنينة';
  if (hour >= 12 && hour < 17) return 'طاب يومك بالقرآن';
  if (hour >= 17 && hour < 21) return 'مساء السكينة';
  return 'ليلة عامرة بالذكر';
}

const HubSectionHeader: React.FC<{ title: string; countLabel: string }> = ({
  title,
  countLabel,
}) => (
  <div className="flex items-center justify-between gap-2 px-0.5">
    <div className="flex items-center gap-2 min-w-0">
      <span aria-hidden="true" className="w-2 h-2 rotate-45 bg-[var(--gold)] shrink-0" />
      <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)] truncate">
        {title}
      </h2>
    </div>
    <span className="text-xs font-medium text-[var(--ink-2)] shrink-0 tabular-nums">
      {countLabel}
    </span>
  </div>
);

const HubTile: React.FC<{ item: HubItem }> = ({ item }) => {
  const { to, title, subtitle, accent, Icon } = item;
  const isGold = accent === 'gold';

  return (
    <Link
      to={to}
      onPointerEnter={() => prefetchRoute(to)}
      onTouchStart={() => prefetchRoute(to)}
      onFocus={() => prefetchRoute(to)}
      className="group min-h-[112px] p-3.5 sm:p-4 rounded-lg bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--primary)] shadow-[var(--shadow-sm)] flex flex-col justify-between gap-3 text-start transition-colors duration-150"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 border ${
            isGold
              ? 'bg-[var(--surface-2)] border-[var(--gold)]/45 text-[var(--gold)]'
              : 'bg-[var(--primary-tint)] border-[var(--line-strong)] text-[var(--primary)]'
          }`}
        >
          <Icon className="w-5 h-5" />
        </span>
        <span className="w-7 h-7 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] group-hover:bg-[var(--primary-tint)] group-hover:text-[var(--primary)] flex items-center justify-center shrink-0 transition-colors">
          <ChevronLeft className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="min-w-0 space-y-0.5">
        <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">
          {title}
        </span>
        <span className="block text-xs text-[var(--ink-2)] leading-snug truncate">
          {subtitle}
        </span>
      </div>
    </Link>
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  onSelectSurah,
  onTogglePlayPause,
}) => {
  const navigate = useNavigate();

  const recitations = usePlayerStore((s) => s.recitations);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const selectedSurahNumber = usePlayerStore((s) => s.selectedSurahNumber);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const openShareSheet = useUiStore((s) => s.openShareSheet);
  const shareCfg = useMemo(() => getEffectiveShareConfig(makerConfig), [makerConfig]);

  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const history = useUserDataStore((s) => s.history);
  const isOwner = user?.role === 'owner';
  const isReader = isOwner || user?.role === 'reader';

  const publishedRecitations = useMemo(
    () => recitations.filter((r) => r.status !== 'draft' && r.audioUrl),
    [recitations]
  );

  const bundledCount = useMemo(
    () => publishedRecitations.filter((r) => r.isBundled).length,
    [publishedRecitations]
  );

  const [prayerRevision, setPrayerRevision] = useState(0);
  const [unreadCount, setUnreadCount] = useState(
    () => loadNotificationInbox().filter((i) => !i.read).length
  );

  useEffect(() => {
    const onUpdate = () => setPrayerRevision((n) => n + 1);
    const onInbox = () =>
      setUnreadCount(loadNotificationInbox().filter((i) => !i.read).length);
    window.addEventListener(PRAYER_PREFS_UPDATED_EVENT, onUpdate);
    window.addEventListener(NOTIFICATION_INBOX_UPDATED_EVENT, onInbox);
    return () => {
      window.removeEventListener(PRAYER_PREFS_UPDATED_EVENT, onUpdate);
      window.removeEventListener(NOTIFICATION_INBOX_UPDATED_EVENT, onInbox);
    };
  }, []);

  const { prefs, prayerTimes } = useMemo(
    () => getResolvedPrayerTimesFromPrefs(settings.digitsMode),
    [settings.digitsMode, prayerRevision]
  );

  const heroTarget = useMemo(() => {
    const latestHistory = history[0];
    if (latestHistory) {
      const rec =
        publishedRecitations.find((r) => r.surahNumber === latestHistory.surahNumber) || null;
      const meta = getSurahMeta(latestHistory.surahNumber);
      const pct =
        latestHistory.durationSec > 0
          ? Math.min(100, Math.round((latestHistory.positionSec / latestHistory.durationSec) * 100))
          : 0;
      return {
        surahNumber: latestHistory.surahNumber,
        surahName: meta.name,
        recitation: rec,
        positionSec: latestHistory.positionSec,
        durationSec: latestHistory.durationSec,
        progressPct: pct,
        isHistory: true,
      };
    }
    const fallbackRec =
      publishedRecitations.find((r) => r.surahNumber === selectedSurahNumber) ||
      publishedRecitations.find((r) => r.isBundled) ||
      publishedRecitations[0] ||
      null;
    const surahNum = fallbackRec?.surahNumber || selectedSurahNumber || 76;
    const meta = getSurahMeta(surahNum);
    return {
      surahNumber: surahNum,
      surahName: meta.name,
      recitation: fallbackRec,
      positionSec: 0,
      durationSec: fallbackRec?.duration || 0,
      progressPct: 0,
      isHistory: false,
    };
  }, [history, publishedRecitations, selectedSurahNumber]);

  const featuredRecitations: Recitation[] = useMemo(() => {
    const sorted = [...publishedRecitations].sort((a, b) => {
      if (Boolean(a.isBundled) !== Boolean(b.isBundled)) return a.isBundled ? -1 : 1;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });
    return sorted.slice(0, 5);
  }, [publishedRecitations]);

  const isHeroPlaying = isPlaying && selectedSurahNumber === heroTarget.surahNumber;
  const heroMeta = SURAHS_META[heroTarget.surahNumber - 1];

  const handleHeroPlay = () => {
    if (!heroTarget.recitation) {
      navigate(`/read/${heroTarget.surahNumber}`);
      return;
    }
    if (selectedSurahNumber === heroTarget.surahNumber) {
      onTogglePlayPause();
    } else {
      onSelectSurah(heroTarget.surahNumber, true, 'now');
    }
  };

  return (
    <div className="max-w-5xl w-full min-w-0 mx-auto px-4 sm:px-6 pt-safe-page pb-10 space-y-6">
      {/* Clean Editorial Header */}
      <header className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--primary)]">{getArabicGreeting()}</p>
          <h1 className="font-amiri text-[22px] sm:text-4xl font-semibold text-[var(--ink)] leading-tight whitespace-nowrap truncate mt-0.5">
            {reciterProfile.name || 'القارئ فريد حسين'}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {shareCfg.enabled && (
            <button
              type="button"
              aria-label={shareCfg.label}
              title={shareCfg.label}
              onClick={() =>
                openShareSheet({
                  title: 'تطبيق القارئ فريد حسين',
                  message: shareCfg.message,
                  url: shareCfg.url,
                  subtitle: 'شارك التطبيق عبر واتساب وتيليجرام وباقي تطبيقاتك',
                })
              }
              className="share-jewel-btn shrink-0 min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-3.5 py-1.5 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span className="w-7 h-7 rounded-lg bg-[var(--primary-deep)] text-[var(--gold-soft)] inline-flex items-center justify-center shrink-0">
                <Share2 className="w-3.5 h-3.5" strokeWidth={2.2} />
              </span>
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                {shareCfg.label}
              </span>
            </button>
          )}

          <Link
            to="/prayer/qibla"
            onPointerEnter={() => prefetchRoute('/prayer/qibla')}
            onTouchStart={() => prefetchRoute('/prayer/qibla')}
            aria-label="اتجاه القبلة ومواقيت الصلاة"
            className="qibla-header-btn shrink-0 min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-3 py-1.5 rounded-lg inline-flex items-center gap-2 text-start cursor-pointer"
          >
            <span className="qibla-jewel-medallion w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 24 24"
                className="qibla-jewel-svg w-5 h-5"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="qiblaRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF2C6" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#DFB150" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#9C6E18" stopOpacity="0.35" />
                  </linearGradient>
                  <linearGradient id="qiblaGoldBright" x1="15%" y1="5%" x2="85%" y2="95%">
                    <stop offset="0%" stopColor="#FFF8DF" />
                    <stop offset="42%" stopColor="#F4D37C" />
                    <stop offset="100%" stopColor="#C89328" />
                  </linearGradient>
                  <linearGradient id="qiblaGoldShade" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#D7A134" />
                    <stop offset="100%" stopColor="#7C530D" />
                  </linearGradient>
                  <radialGradient id="qiblaCoreGlow" cx="50%" cy="42%" r="58%">
                    <stop offset="0%" stopColor="#FFF3C8" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#0E5A4A" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="12" cy="12" r="9.4" fill="url(#qiblaCoreGlow)" />
                <circle cx="12" cy="12" r="9.2" stroke="url(#qiblaRimGrad)" strokeWidth="0.95" />
                <circle
                  cx="12"
                  cy="12"
                  r="7.1"
                  stroke="#F3DC99"
                  strokeOpacity="0.28"
                  strokeWidth="0.65"
                  strokeDasharray="1.1 2.2"
                />
                <path
                  d="M12 1.6V3.5M12 20.5V22.4M1.6 12H3.5M20.5 12H22.4"
                  stroke="#F6E2A6"
                  strokeOpacity="0.72"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <polygon
                  points="18.6,5.4 12.1,12.2 13.7,19.1"
                  fill="url(#qiblaGoldBright)"
                  stroke="#FFF6D6"
                  strokeOpacity="0.55"
                  strokeWidth="0.35"
                  strokeLinejoin="round"
                />
                <polygon
                  points="18.6,5.4 4.9,10.3 12.1,12.2"
                  fill="url(#qiblaGoldShade)"
                  stroke="#F6E09E"
                  strokeOpacity="0.38"
                  strokeWidth="0.35"
                  strokeLinejoin="round"
                />
                <line
                  x1="18.3"
                  y1="5.7"
                  x2="12.1"
                  y2="12.2"
                  stroke="#FFFBEF"
                  strokeOpacity="0.88"
                  strokeWidth="0.65"
                  strokeLinecap="round"
                />
                <circle cx="12.1" cy="12.2" r="1.35" fill="#073329" stroke="#F6E2A6" strokeWidth="0.65" />
                <circle cx="11.85" cy="11.95" r="0.48" fill="#FFF9E6" />
              </svg>
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap sm:hidden">
                القبلة
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[var(--ink)] whitespace-nowrap">
                اتجاه القبلة
              </span>
              <span className="hidden sm:inline text-xs font-medium text-[var(--gold)] whitespace-nowrap">
                البوصلة الحية
              </span>
            </span>
          </Link>
        </div>
      </header>

      {/* Unified Architectural Hero Showcase (single crisp frame, zero redundant inner chrome) */}
      <Surface
        variant="elevated"
        padding="none"
        className="relative overflow-hidden rounded-lg border-[var(--line-strong)]"
      >
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent"
        />

        <div className="relative grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="relative md:col-span-5 flex items-end justify-center px-4 pt-5 pb-0 overflow-visible bg-[var(--surface-2)]/50">
            <ReciterPortrait
              avatarUrl={reciterProfile.avatarUrl}
              name={reciterProfile.name || 'القارئ فريد حسين'}
              enable3d
              stageClassName="w-full max-w-[320px]"
              imgClassName="block w-60 sm:w-68 md:w-[300px] h-auto max-h-[320px] sm:max-h-[355px] md:max-h-[385px] object-contain object-bottom pb-0 select-none"
              scrimClassName="from-[var(--surface)] via-[var(--surface)]/75 to-transparent"
              scrimHeightClassName="h-20"
            />
          </div>

          <div className="md:col-span-7 px-5 pb-6 pt-5 sm:px-7 md:p-8 flex flex-col justify-between gap-5 min-w-0">
            <div className="space-y-3 min-w-0 text-center md:text-start">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1 text-xs text-[var(--ink-2)]">
                <span className="font-semibold text-[var(--gold)]">
                  {heroTarget.isHistory
                    ? 'متابعة الاستماع'
                    : heroTarget.recitation?.isBundled
                      ? 'مضمّنة دون اتصال'
                      : 'المصحف المرتّل'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{heroTarget.recitation?.rewaya || 'حفص عن عاصم'}</span>
              </div>

              <div className="space-y-1.5 min-w-0">
                <h2 className="font-amiri text-3xl sm:text-5xl font-bold text-[var(--ink)] leading-tight [text-wrap:balance]">
                  سورة {heroTarget.surahName}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--ink-2)] tabular-nums">
                  {heroMeta?.revelationType || 'مدنية'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {toArabicDigits(heroMeta?.ayahCount || 31, settings.digitsMode)} آية
                  {heroTarget.recitation ? (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {formatArabicClock(heroTarget.durationSec, settings.digitsMode)}
                    </>
                  ) : null}
                </p>
              </div>

              <div
                aria-hidden="true"
                className="flex items-center justify-center md:justify-start gap-2 pt-1"
              >
                <span className="h-px w-10 bg-[var(--gold)]/60" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[var(--gold)]" />
                <span className="h-px w-16 bg-[var(--gold)]/60" />
              </div>

              {heroTarget.progressPct > 0 && (
                <div className="space-y-1.5 pt-1 max-w-md mx-auto md:mx-0">
                  <div className="h-2 w-full rounded-full bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--primary)] rounded-full transition-all"
                      style={{ width: `${heroTarget.progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--ink-2)] tabular-nums">
                    <span>{formatArabicClock(heroTarget.positionSec, settings.digitsMode)}</span>
                    <span>{formatArabicClock(heroTarget.durationSec, settings.digitsMode)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 max-w-lg mx-auto md:mx-0 w-full">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                icon={
                  heroTarget.recitation ? (
                    isHeroPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )
                  ) : (
                    <BookOpen className="w-4 h-4" />
                  )
                }
                onClick={handleHeroPlay}
              >
                {heroTarget.recitation
                  ? isHeroPlaying
                    ? 'إيقاف التلاوة'
                    : heroTarget.isHistory
                      ? 'متابعة التلاوة'
                      : 'استماع الآن'
                  : 'فتح السورة'}
              </Button>

              <Button
                variant="secondary"
                size="lg"
                fullWidth
                icon={<BookOpen className="w-4 h-4" />}
                onClick={() => navigate(`/read/${heroTarget.surahNumber}`)}
              >
                قراءة المصحف
              </Button>
            </div>
          </div>
        </div>
      </Surface>

      {/* High-Contrast Prayer Rhythm Bar */}
      <Link
        to="/prayer"
        onPointerEnter={() => prefetchRoute('/prayer')}
        onTouchStart={() => prefetchRoute('/prayer')}
        className="group block rounded-lg bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--primary)] shadow-[var(--shadow-sm)] px-4 py-3.5 transition-colors duration-150"
      >
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-md bg-[var(--primary-tint)] border border-[var(--line-strong)] text-[var(--primary)] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--ink)] truncate tabular-nums">
                الصلاة القادمة: <span className="text-[var(--primary)]">{prayerTimes.nextPrayer}</span> · {prayerTimes.nextPrayerTime}
              </p>
              <p className="text-xs text-[var(--ink-2)] truncate tabular-nums mt-0.5">
                {prefs.cityName} · المتبقي {prayerTimes.timeRemaining}
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-[var(--surface-2)] group-hover:bg-[var(--primary-tint)] text-[var(--ink-2)] group-hover:text-[var(--primary)] flex items-center justify-center shrink-0 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </span>
        </div>
      </Link>

      {/* Unified Section 1: الأروقة والمنصات الفنية (shared artwork with MorePage) */}
      <section aria-label="الأروقة والمنصات الفنية" className="space-y-3">
        <HubSectionHeader
          title="الأروقة والمنصات"
          countLabel={`${toArabicDigits(4, settings.digitsMode)} أروقة`}
        />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <Link
            to="/reels"
            onPointerEnter={() => prefetchRoute('/reels')}
            onTouchStart={() => prefetchRoute('/reels')}
            onFocus={() => prefetchRoute('/reels')}
            className="group relative md:col-span-7 min-h-[196px] rounded-lg overflow-hidden border border-[var(--line-strong)] hover:border-[var(--gold)] flex flex-col justify-between p-5 transition-colors duration-150 shadow-[var(--shadow-md)]"
          >
            <img
              src={mishkahArchwayImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(215deg, color-mix(in srgb, var(--sanctuary-bg-end) 32%, transparent) 0%, color-mix(in srgb, var(--sanctuary-bg-end) 76%, transparent) 55%, color-mix(in srgb, var(--sanctuary-bg-end) 96%, transparent) 100%)',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-6 h-[1.5px] bg-gradient-to-l from-transparent via-[var(--gold-soft)] to-transparent opacity-85"
            />
            <div className="relative flex items-start justify-between gap-3">
              <span className="w-11 h-11 rounded-md bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--gold-soft)_55%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </span>
              <span className="w-8 h-8 rounded-full bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center shrink-0">
                <ChevronLeft className="w-4 h-4" />
              </span>
            </div>
            <div className="relative space-y-1 text-[var(--sanctuary-ink)]">
              <p className="text-xs font-semibold text-[var(--gold-soft)]">
                المسرح العمودي للتلاوات القصيرة
              </p>
              <h3 className="font-amiri text-3xl font-bold leading-tight text-[var(--sanctuary-ink-bright)]">
                مِشكاة
              </h3>
              <p className="text-xs text-[var(--sanctuary-ink-muted)] max-w-md leading-relaxed">
                انقر مرتين للإعجاب وتأمل مقاطع خاشعة ومختارات يومية سريعة.
              </p>
            </div>
          </Link>

          <Link
            to="/islamiyat"
            onPointerEnter={() => prefetchRoute('/islamiyat')}
            onTouchStart={() => prefetchRoute('/islamiyat')}
            onFocus={() => prefetchRoute('/islamiyat')}
            className="group relative md:col-span-5 min-h-[196px] rounded-lg overflow-hidden border border-[var(--line-strong)] hover:border-[var(--gold)] flex flex-col justify-between p-5 transition-colors duration-150 shadow-[var(--shadow-md)]"
          >
            <img
              src={mishkahBannerWideImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(195deg, color-mix(in srgb, var(--primary-deep) 44%, transparent) 0%, color-mix(in srgb, var(--sanctuary-bg-end) 82%, transparent) 58%, color-mix(in srgb, var(--sanctuary-bg-end) 95%, transparent) 100%)',
              }}
            />
            <div className="relative flex items-start justify-between gap-3">
              <span className="w-11 h-11 rounded-md bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--gold-soft)_48%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shrink-0">
                <Tv className="w-5 h-5" />
              </span>
              <span className="w-8 h-8 rounded-full bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center shrink-0">
                <ChevronLeft className="w-4 h-4" />
              </span>
            </div>
            <div className="relative space-y-1 text-[var(--sanctuary-ink)]">
              <p className="text-xs font-semibold text-[var(--gold-soft)]">رواق المعرفة والخطب</p>
              <h3 className="font-amiri text-3xl font-bold leading-tight text-[var(--sanctuary-ink-bright)]">
                إسلاميات
              </h3>
              <p className="text-xs text-[var(--sanctuary-ink-muted)] leading-relaxed">
                دروس ومواعظ منتقاة للعلماء داخل مسرح سكينة.
              </p>
            </div>
          </Link>

          {MEDIA_HUB.map(({ to, title, subtitle, accent, Icon }) => {
            const isGold = accent === 'gold';
            return (
              <Link
                key={to}
                to={to}
                onPointerEnter={() => prefetchRoute(to)}
                onTouchStart={() => prefetchRoute(to)}
                onFocus={() => prefetchRoute(to)}
                className="group md:col-span-6 p-4 rounded-lg bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--primary)] shadow-[var(--shadow-sm)] flex items-center justify-between gap-3 text-start transition-colors duration-150"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-md flex items-center justify-center shrink-0 border ${
                      isGold
                        ? 'bg-[var(--surface-2)] border-[var(--gold)]/45 text-[var(--gold)]'
                        : 'bg-[var(--primary-tint)] border-[var(--line-strong)] text-[var(--primary)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">
                      {title}
                    </span>
                    <span className="block text-xs text-[var(--ink-2)] truncate">
                      {subtitle}
                    </span>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-[var(--surface-2)] group-hover:bg-[var(--primary-tint)] text-[var(--ink-2)] group-hover:text-[var(--primary)] flex items-center justify-center shrink-0 transition-colors">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Unified Section 2: القرآن والعلم الشرعي */}
      <section aria-label="القرآن والعلم الشرعي" className="space-y-3">
        <HubSectionHeader
          title="القرآن والعلم الشرعي"
          countLabel={`${toArabicDigits(4, settings.digitsMode)} أقسام`}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {KNOWLEDGE_HUB.map((item) => (
            <HubTile key={item.to} item={item} />
          ))}
        </div>
      </section>

      {/* Unified Section 3: زاد اليوم والعبادة (all shortcuts from MorePage) */}
      <section aria-label="زاد اليوم والعبادة" className="space-y-3">
        <HubSectionHeader
          title="زاد اليوم والعبادة"
          countLabel={`${toArabicDigits(WORSHIP_HUB.length, settings.digitsMode)} أقسام`}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {WORSHIP_HUB.map((item) => (
            <HubTile key={`${item.to}-${item.title}`} item={item} />
          ))}
        </div>
      </section>

      {/* Unified Section 4: الخدمات والديوان (everything from MorePage directly accessible from Home) */}
      <section aria-label="خدمات التطبيق والديوان" className="space-y-3">
        <HubSectionHeader
          title="الخدمات والإعدادات"
          countLabel={`${toArabicDigits((isReader ? 1 : 0) + (isOwner ? 1 : 0) + 4, settings.digitsMode)} عناصر`}
        />
        <ListGroup>
          <ListRow
            title="مركز التنبيهات والديوان"
            subtitle={
              unreadCount > 0
                ? `${toArabicDigits(unreadCount, settings.digitsMode)} تنبيه غير مقروء · الملف الشخصي والقنوات`
                : 'سجل التنبيهات، الملف الشخصي، وتوقيع الصانع'
            }
            leading={<Bell className="w-5 h-5 text-[var(--primary)]" />}
            onClick={() => navigate('/more')}
          />
          <ListRow
            title="الإعدادات والمظهر"
            subtitle="السمات الخمس، حجم الخط، المواقيت، والتنبيهات"
            leading={<Settings className="w-5 h-5 text-[var(--gold)]" />}
            onClick={() => navigate('/settings')}
          />
          <ListRow
            title="عن القارئ فريد حسين"
            subtitle="السيرة الذاتية والقنوات الرسمية"
            leading={<Award className="w-5 h-5 text-[var(--primary)]" />}
            onClick={() => navigate('/about')}
          />
          <ListRow
            title="معرض الصور وصفحة التنزيل"
            subtitle="استعرض صور التطبيق لجميع الأجهزة وروابط التحميل"
            leading={<ExternalLink className="w-5 h-5 text-[var(--gold)]" />}
            onClick={() => {
              window.location.href = `${import.meta.env.BASE_URL || '/'}download.html#gallery`;
            }}
          />
          {isReader && (
            <ListRow
              title="الاستوديو (لوحة القارئ)"
              subtitle="رفع التلاوات ومزامنة الآيات والكلمات"
              leading={<Mic className="w-5 h-5 text-[var(--primary)]" />}
              onClick={() => navigate('/studio')}
            />
          )}
          {isOwner && (
            <ListRow
              title="الديوان (لوحة المالك)"
              subtitle="توقيع الصانع، القنوات، الصلاحيات، وسجل التدقيق"
              leading={<Crown className="w-5 h-5 text-[var(--gold)]" />}
              onClick={() => navigate('/owner')}
            />
          )}
        </ListGroup>
      </section>

      {/* Featured & Offline-Bundled Recitations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="w-2 h-2 rotate-45 bg-[var(--gold)] shrink-0" />
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)]">
                التلاوات المتاحة
              </h2>
            </div>
            {bundledCount > 0 && (
              <p className="text-xs text-[var(--ink-2)] flex items-center gap-1.5 mt-0.5 tabular-nums">
                <HardDrive className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span>
                  {toArabicDigits(bundledCount, settings.digitsMode)} تلاوة مضمّنة تعمل دون اتصال وتنتقل مع التطبيق
                </span>
              </p>
            )}
          </div>
          <Link
            to="/quran"
            onPointerEnter={() => prefetchRoute('/quran')}
            onTouchStart={() => prefetchRoute('/quran')}
            className="shrink-0 text-xs font-semibold text-[var(--primary)] bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--primary)] rounded-md px-3 py-2 flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <span>كل السور</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {featuredRecitations.length > 0 ? (
          <ListGroup>
            {featuredRecitations.map((rec) => {
              const meta = getSurahMeta(rec.surahNumber);
              const active = selectedSurahNumber === rec.surahNumber && isPlaying;
              const subtitleParts = [
                rec.rewaya,
                formatArabicClock(rec.duration || 0, settings.digitsMode),
                rec.isBundled ? 'مضمّنة بدون نت' : null,
              ].filter(Boolean);
              return (
                <ListRow
                  key={rec.id}
                  className={
                    active
                      ? 'min-h-[68px] py-3.5 bg-[var(--primary-tint)] relative before:content-[""] before:absolute before:inset-y-2.5 before:start-0 before:w-[3px] before:rounded-full before:bg-[var(--primary)]'
                      : 'min-h-[68px] py-3.5'
                  }
                  leading={
                    <span
                      className={`w-11 h-11 rounded-md flex items-center justify-center text-sm font-semibold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[var(--nav-active-bg-mid)] text-[var(--nav-active-ink)] border-[var(--nav-active-border)]'
                          : 'bg-[var(--surface-2)] text-[var(--primary)] border-[var(--line-strong)]'
                      }`}
                    >
                      {toArabicDigits(rec.surahNumber, settings.digitsMode)}
                    </span>
                  }
                  title={
                    <span className={`font-amiri text-lg font-bold leading-snug ${active ? 'text-[var(--primary)]' : 'text-[var(--ink)]'}`}>
                      سورة {meta.name}
                    </span>
                  }
                  subtitle={subtitleParts.join(' · ')}
                  trailing={
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        active
                          ? 'bg-[var(--nav-active-bg-mid)] text-[var(--nav-active-ink)] border-[var(--nav-active-border)]'
                          : 'bg-[var(--primary-tint)] text-[var(--primary)] border-[var(--line-strong)] hover:bg-[var(--primary)] hover:text-[var(--on-primary)]'
                      }`}
                    >
                      {active ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ms-0.5" />}
                    </span>
                  }
                  onClick={() => {
                    if (selectedSurahNumber === rec.surahNumber) {
                      onTogglePlayPause();
                    } else {
                      onSelectSurah(rec.surahNumber, true, 'now');
                    }
                  }}
                />
              );
            })}
          </ListGroup>
        ) : (
          <Surface padding="md" className="rounded-lg border-[var(--line-strong)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Headphones className="w-5 h-5 text-[var(--primary)] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  المصحف الشريف متاح كاملًا دون اتصال
                </p>
                <p className="text-xs text-[var(--ink-2)]">
                  تصفّح السور الـ ١١٤، احفظ العلامات، ورتّل وردك اليومي
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/quran')}>
              المصحف
            </Button>
          </Surface>
        )}
      </section>
    </div>
  );
};
