import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BookOpen,
  ChevronLeft,
  Clock,
  Compass,
  Film,
  HardDrive,
  Headphones,
  HeartHandshake,
  Music2,
  Pause,
  Play,
  Share2,
  Sparkles,
  Tv,
} from 'lucide-react';
import type { Recitation } from '../types';
import { getSurahMeta, SURAHS_META } from '../data/quranData';
import { getResolvedPrayerTimesFromPrefs } from '../services/prayerTimes';
import { PRAYER_PREFS_UPDATED_EVENT } from '../services/permissions';
import { formatArabicClock, toArabicDigits } from '../utils/arabicNumbers';
import { getEffectiveShareConfig } from '../utils/shareApp';
import {
  Button,
  ListGroup,
  ListRow,
  Surface,
} from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';
import reciterPortraitCutout from '../assets/images/reciter_portrait_cutout.webp';

interface HomePageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean, targetRoute?: 'now' | 'read') => void;
  onTogglePlayPause: () => void;
}

function getArabicGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'صباح الطمأنينة';
  if (hour >= 12 && hour < 17) return 'طاب يومك بالقرآن';
  if (hour >= 17 && hour < 21) return 'مساء السكينة';
  return 'ليلة عامرة بالذكر';
}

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

  const settings = useUserDataStore((s) => s.settings);
  const history = useUserDataStore((s) => s.history);

  const publishedRecitations = useMemo(
    () => recitations.filter((r) => r.status !== 'draft' && r.audioUrl),
    [recitations]
  );

  const bundledCount = useMemo(
    () => publishedRecitations.filter((r) => r.isBundled).length,
    [publishedRecitations]
  );

  const [prayerRevision, setPrayerRevision] = useState(0);
  const [heroAvatarFailed, setHeroAvatarFailed] = useState(false);

  useEffect(() => {
    setHeroAvatarFailed(false);
  }, [reciterProfile.avatarUrl]);

  const isCustomRemoteAvatar = Boolean(
    reciterProfile.avatarUrl &&
      /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl) &&
      !heroAvatarFailed
  );

  useEffect(() => {
    const onUpdate = () => setPrayerRevision((n) => n + 1);
    window.addEventListener(PRAYER_PREFS_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(PRAYER_PREFS_UPDATED_EVENT, onUpdate);
  }, []);

  const { prefs, prayerTimes } = useMemo(
    () => getResolvedPrayerTimesFromPrefs(settings.digitsMode),
    [settings.digitsMode, prayerRevision]
  );

  // Determine Continue / Featured target: last history entry -> bundled/active recitation -> Al-Insan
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
              className="share-jewel-btn shrink-0 min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-3.5 py-1.5 rounded-2xl inline-flex items-center gap-2 cursor-pointer"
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
            aria-label="اتجاه القبلة ومواقيت الصلاة"
            className="qibla-header-btn shrink-0 min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-3 py-1.5 rounded-2xl inline-flex items-center gap-2 text-start cursor-pointer"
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

                {/* Ambient inner cavity halo */}
                <circle cx="12" cy="12" r="9.4" fill="url(#qiblaCoreGlow)" />

                {/* Fine engraved astrolabe degree ring */}
                <circle
                  cx="12"
                  cy="12"
                  r="9.2"
                  stroke="url(#qiblaRimGrad)"
                  strokeWidth="0.95"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="7.1"
                  stroke="#F3DC99"
                  strokeOpacity="0.28"
                  strokeWidth="0.65"
                  strokeDasharray="1.1 2.2"
                />

                {/* Four cardinal ticks */}
                <path
                  d="M12 1.6V3.5M12 20.5V22.4M1.6 12H3.5M20.5 12H22.4"
                  stroke="#F6E2A6"
                  strokeOpacity="0.72"
                  strokeWidth="1"
                  strokeLinecap="round"
                />

                {/* Primary sculpted Qibla pointer polygon (illuminated facet) */}
                <polygon
                  points="18.6,5.4 12.1,12.2 13.7,19.1"
                  fill="url(#qiblaGoldBright)"
                  stroke="#FFF6D6"
                  strokeOpacity="0.55"
                  strokeWidth="0.35"
                  strokeLinejoin="round"
                />
                {/* Shaded companion facet for true 3D metallic crease */}
                <polygon
                  points="18.6,5.4 4.9,10.3 12.1,12.2"
                  fill="url(#qiblaGoldShade)"
                  stroke="#F6E09E"
                  strokeOpacity="0.38"
                  strokeWidth="0.35"
                  strokeLinejoin="round"
                />
                {/* Specular ridge highlight down the spine */}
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
                {/* Center jewel pivot */}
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

      {/* Architectural Hero Showcase */}
      <Surface
        variant="elevated"
        padding="none"
        className="relative overflow-hidden rounded-3xl border border-[var(--gold)]/38 shadow-[0_14px_38px_-14px_rgba(9,67,54,0.22),0_2px_8px_rgba(9,67,54,0.06)]"
      >
        {/* Subtle inset hairline double-frame matching classical manuscript binding */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-[20px] border border-[var(--gold)]/22 z-10"
        />

        {/* Delicate corner rosette accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-3 start-3 w-4 h-4 text-[var(--gold)]/55 z-10"
          fill="none"
        >
          <path d="M2 10V2H10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="5.5" cy="5.5" r="1.2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-3 end-3 w-4 h-4 text-[var(--gold)]/55 z-10 -scale-x-100"
          fill="none"
        >
          <path d="M2 10V2H10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="5.5" cy="5.5" r="1.2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute bottom-3 start-3 w-4 h-4 text-[var(--gold)]/55 z-10 -scale-y-100"
          fill="none"
        >
          <path d="M2 10V2H10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="5.5" cy="5.5" r="1.2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute bottom-3 end-3 w-4 h-4 text-[var(--gold)]/55 z-10 -scale-x-100 -scale-y-100"
          fill="none"
        >
          <path d="M2 10V2H10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="5.5" cy="5.5" r="1.2" fill="currentColor" />
        </svg>

        <div className="relative grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Frameless Cutout Portrait seamlessly dissolving into the card surface */}
          <div className="relative md:col-span-5 flex items-end justify-center px-4 pt-6 pb-0 overflow-hidden bg-gradient-to-b md:bg-gradient-to-l from-[var(--primary)]/8 via-transparent to-transparent">
            {/* Soft luminous sanctuary ambient glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 w-64 h-64 rounded-full bg-gradient-to-tr from-[var(--primary)]/20 via-[var(--gold)]/18 to-transparent blur-3xl"
            />

            {/* Delicate arched gold hairline silhouette framing the portrait artistically */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 w-56 sm:w-64 md:w-72 h-[82%] rounded-t-full border-t border-x border-[var(--gold)]/28 bg-gradient-to-b from-[var(--gold)]/8 via-transparent to-transparent"
            />

            <img
              src={isCustomRemoteAvatar ? reciterProfile.avatarUrl : reciterPortraitCutout}
              alt={reciterProfile.name || 'القارئ فريد حسين'}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => {
                if (isCustomRemoteAvatar) setHeroAvatarFailed(true);
              }}
              className={`relative z-[1] block w-64 sm:w-72 md:w-[320px] h-auto max-h-[340px] sm:max-h-[370px] md:max-h-[405px] object-contain object-bottom pb-0 select-none drop-shadow-[0_14px_26px_rgba(0,0,0,0.18)] ${
                isCustomRemoteAvatar ? 'portrait-dissolve-bottom' : ''
              }`}
            />
            {/* Smooth surface-color melt so the bottom merges invisibly into the card color */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 z-[2] bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/72 to-transparent"
            />
          </div>

          {/* Focal Details & Primary CTAs */}
          <div className="md:col-span-7 px-6 pb-7 pt-5 md:p-8 flex flex-col justify-between gap-6 min-w-0">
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

              {/* Subtle gold divider */}
              <div
                aria-hidden="true"
                className="flex items-center justify-center md:justify-start gap-2 pt-1"
              >
                <span className="h-px w-12 bg-gradient-to-l from-[var(--gold)]/65 to-transparent" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[var(--gold)]/75" />
                <span className="h-px w-20 bg-gradient-to-r from-[var(--gold)]/65 to-transparent" />
              </div>

              {heroTarget.progressPct > 0 && (
                <div className="space-y-1.5 pt-1 max-w-md mx-auto md:mx-0">
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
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

      {/* Prayer Rhythm Strip */}
      <Link
        to="/prayer"
        className="group block rounded-2xl bg-[var(--surface)] border border-[var(--gold)]/26 hover:border-[var(--gold)]/60 shadow-[0_6px_20px_-10px_rgba(9,67,54,0.14)] px-4 py-3.5 transition-all duration-200 hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--primary)]/14 to-[var(--primary)]/6 border border-[var(--primary)]/18 text-[var(--primary)] flex items-center justify-center shrink-0">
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

      {/* Primary Destinations Grid */}
      <section aria-label="الأقسام الرئيسية" className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/reels"
            className="group relative overflow-hidden min-h-[118px] p-4 rounded-2xl bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[var(--gold)]/[0.08] border border-[var(--gold)]/28 hover:border-[var(--gold)]/70 shadow-[0_8px_22px_-12px_rgba(168,137,75,0.26)] hover:shadow-[0_14px_28px_-14px_rgba(168,137,75,0.34)] flex flex-col justify-between gap-3 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <span aria-hidden="true" className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gold)]/65 to-transparent" />
            <div className="flex items-start justify-between gap-2">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--gold)]/22 to-[var(--gold)]/8 border border-[var(--gold)]/32 text-[var(--gold)] flex items-center justify-center shadow-[0_4px_12px_-6px_rgba(168,137,75,0.35)] transition-transform duration-200 group-hover:scale-105">
                <Film className="w-5 h-5" />
              </span>
              <span className="w-7 h-7 rounded-full bg-[var(--gold)]/10 text-[var(--gold)] group-hover:bg-[var(--gold)]/20 flex items-center justify-center shrink-0 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">مِشكاة</span>
              <span className="block text-xs text-[var(--ink-2)] leading-relaxed truncate">مقاطع وتأملات خاشعة</span>
            </div>
          </Link>

          <Link
            to="/azkar"
            className="group relative overflow-hidden min-h-[118px] p-4 rounded-2xl bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[var(--primary)]/[0.07] border border-[var(--primary)]/24 hover:border-[var(--primary)]/60 shadow-[0_8px_22px_-12px_rgba(9,67,54,0.2)] hover:shadow-[0_14px_28px_-14px_rgba(9,67,54,0.28)] flex flex-col justify-between gap-3 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <span aria-hidden="true" className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--primary)]/55 to-transparent" />
            <div className="flex items-start justify-between gap-2">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--primary)]/18 to-[var(--primary)]/7 border border-[var(--primary)]/26 text-[var(--primary)] flex items-center justify-center shadow-[0_4px_12px_-6px_rgba(9,67,54,0.3)] transition-transform duration-200 group-hover:scale-105">
                <Compass className="w-5 h-5" />
              </span>
              <span className="w-7 h-7 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] group-hover:bg-[var(--primary)]/18 flex items-center justify-center shrink-0 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">الأذكار</span>
              <span className="block text-xs text-[var(--ink-2)] leading-relaxed truncate">حصن المسلم اليومي</span>
            </div>
          </Link>

          <Link
            to="/duas"
            className="group relative overflow-hidden min-h-[118px] p-4 rounded-2xl bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[var(--gold)]/[0.08] border border-[var(--gold)]/28 hover:border-[var(--gold)]/70 shadow-[0_8px_22px_-12px_rgba(168,137,75,0.26)] hover:shadow-[0_14px_28px_-14px_rgba(168,137,75,0.34)] flex flex-col justify-between gap-3 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <span aria-hidden="true" className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gold)]/65 to-transparent" />
            <div className="flex items-start justify-between gap-2">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--gold)]/22 to-[var(--gold)]/8 border border-[var(--gold)]/32 text-[var(--gold)] flex items-center justify-center shadow-[0_4px_12px_-6px_rgba(168,137,75,0.35)] transition-transform duration-200 group-hover:scale-105">
                <HeartHandshake className="w-5 h-5" />
              </span>
              <span className="w-7 h-7 rounded-full bg-[var(--gold)]/10 text-[var(--gold)] group-hover:bg-[var(--gold)]/20 flex items-center justify-center shrink-0 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">الأدعية</span>
              <span className="block text-xs text-[var(--ink-2)] leading-relaxed truncate">قرآنية ونبوية مأثورة</span>
            </div>
          </Link>

          <Link
            to="/tasbeeh"
            className="group relative overflow-hidden min-h-[118px] p-4 rounded-2xl bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[var(--primary)]/[0.07] border border-[var(--primary)]/24 hover:border-[var(--primary)]/60 shadow-[0_8px_22px_-12px_rgba(9,67,54,0.2)] hover:shadow-[0_14px_28px_-14px_rgba(9,67,54,0.28)] flex flex-col justify-between gap-3 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <span aria-hidden="true" className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--primary)]/55 to-transparent" />
            <div className="flex items-start justify-between gap-2">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--primary)]/18 to-[var(--primary)]/7 border border-[var(--primary)]/26 text-[var(--primary)] flex items-center justify-center shadow-[0_4px_12px_-6px_rgba(9,67,54,0.3)] transition-transform duration-200 group-hover:scale-105">
                <Sparkles className="w-5 h-5" />
              </span>
              <span className="w-7 h-7 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] group-hover:bg-[var(--primary)]/18 flex items-center justify-center shrink-0 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">المسبحة</span>
              <span className="block text-xs text-[var(--ink-2)] leading-relaxed truncate">تسبيح وأهداف يومية</span>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link
            to="/reciters"
            className="group p-4 rounded-2xl bg-gradient-to-l from-[var(--gold)]/8 via-[var(--surface)] to-[var(--primary)]/10 border border-[var(--primary)]/28 hover:border-[var(--primary)]/65 shadow-[0_6px_20px_-12px_rgba(9,67,54,0.16)] flex items-center justify-between gap-3.5 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--primary)]/8 border border-[var(--primary)]/30 text-[var(--primary)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Headphones className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">
                  القُرّاء
                </span>
                <span className="block text-xs text-[var(--ink-2)] truncate">
                  بث مباشر بجميع المصاحف والروايات مع التنزيل بدون نت
                </span>
              </div>
            </div>
            <span className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--primary)]/25 text-[var(--primary)] flex items-center justify-center shrink-0">
              <ChevronLeft className="w-4 h-4" />
            </span>
          </Link>

          <Link
            to="/islamiyat"
            className="group p-4 rounded-2xl bg-gradient-to-l from-[var(--gold)]/8 via-[var(--surface)] to-[var(--primary)]/10 border border-[var(--primary)]/28 hover:border-[var(--primary)]/65 shadow-[0_6px_20px_-12px_rgba(9,67,54,0.16)] flex items-center justify-between gap-3.5 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--primary)]/8 border border-[var(--primary)]/30 text-[var(--primary)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Tv className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">
                  إسلاميات
                </span>
                <span className="block text-xs text-[var(--ink-2)] truncate">
                  خطب وحلقات فيديو للعلماء · اختيار الدقة حتى 1080p والتنزيل
                </span>
              </div>
            </div>
            <span className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--primary)]/25 text-[var(--primary)] flex items-center justify-center shrink-0">
              <ChevronLeft className="w-4 h-4" />
            </span>
          </Link>

          <Link
            to="/nasheeds"
            className="group md:col-span-2 p-4 rounded-2xl bg-gradient-to-l from-[var(--primary)]/8 via-[var(--surface)] to-[var(--gold)]/8 border border-[var(--gold)]/32 hover:border-[var(--gold)]/70 shadow-[0_6px_20px_-12px_rgba(9,67,54,0.16)] flex items-center justify-between gap-3.5 text-start transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--gold)]/24 to-[var(--gold)]/10 border border-[var(--gold)]/35 text-[var(--gold)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Music2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="block font-amiri text-lg font-bold text-[var(--ink)] leading-snug truncate">
                  الأناشيد الإسلامية
                </span>
                <span className="block text-xs text-[var(--ink-2)] truncate">
                  بحث فوري في المكتبة والأرشيف الإسلامي · أحدث الإصدارات والتنزيل بدون نت
                </span>
              </div>
            </div>
            <span className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--gold)]/30 text-[var(--gold)] flex items-center justify-center shrink-0">
              <ChevronLeft className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Featured & Offline-Bundled Recitations */}
      <section className="space-y-3.5">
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
            className="shrink-0 text-xs font-semibold text-[var(--primary)] hover:text-[var(--gold)] bg-[var(--surface)] border border-[var(--gold)]/28 hover:border-[var(--gold)]/60 rounded-xl px-3 py-2 flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <span>كل السور</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {featuredRecitations.length > 0 ? (
          <ListGroup className="[&>div]:rounded-2xl [&>div]:border-[var(--gold)]/28 [&>div]:shadow-[0_10px_28px_-14px_rgba(9,67,54,0.16)] [&>div]:divide-[var(--gold)]/14">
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
                      ? 'min-h-[68px] py-3.5 bg-[var(--primary)]/[0.06] relative before:content-[""] before:absolute before:inset-y-2.5 before:start-0 before:w-[3px] before:rounded-full before:bg-[var(--gold)]'
                      : 'min-h-[68px] py-3.5'
                  }
                  leading={
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-semibold tabular-nums border transition-colors ${
                        active
                          ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-[var(--gold-soft)] border-[var(--gold)]/55 shadow-[0_6px_14px_-6px_rgba(9,67,54,0.45)]'
                          : 'bg-gradient-to-br from-[var(--primary)]/12 to-[var(--primary)]/5 text-[var(--primary)] border-[var(--gold)]/28'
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
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                        active
                          ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_6px_16px_-4px_rgba(9,67,54,0.45)]'
                          : 'bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20 hover:bg-[var(--primary)] hover:text-white'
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
          <Surface padding="md" className="rounded-2xl border-[var(--gold)]/28 flex flex-wrap items-center justify-between gap-3">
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
