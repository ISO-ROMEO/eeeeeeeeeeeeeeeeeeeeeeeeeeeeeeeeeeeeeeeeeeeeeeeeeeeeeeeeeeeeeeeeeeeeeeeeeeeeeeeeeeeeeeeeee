import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Award,
  Bell,
  BookOpen,
  ChevronLeft,
  Clock,
  Compass,
  Crown,
  Download,
  ExternalLink,
  Film,
  Headphones,
  HeartHandshake,
  Mail,
  Mic,
  Music2,
  Navigation,
  ScrollText,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Trash2,
  Tv,
  User as UserIcon,
} from 'lucide-react';
import mishkahArchwayImg from '../assets/images/mishkah_archway_frame_1798233262390.webp';
import mishkahBannerWideImg from '../assets/images/mishkah_banner_wide_1798233264093.webp';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  getCachedStorageBytes,
} from '../services/audioCache';
import {
  NOTIFICATION_INBOX_UPDATED_EVENT,
  clearNotificationInbox,
  deleteInboxNotification,
  formatRelativeNotificationTime,
  loadNotificationInbox,
  markInboxAllRead,
  markInboxItemRead,
  type NotificationInboxItem,
} from '../services/notificationPlanner';
import {
  BOOTSTRAP_OWNER_EMAIL,
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
} from '../services/firebase';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getEffectiveShareConfig } from '../utils/shareApp';
import { prefetchRoute } from '../utils/routePrefetch';
import { sanitizeSafeHttpsUrl } from '../utils/universalShare';
import { MakerSignature } from '../brand';
import { PWAInstallRow } from '../components/PWAInstallButton';
import { ReciterPortrait } from '../components/ReciterPortrait';
import { Library3DIcon } from '../components/icons/Library3DIcon';
import {
  Button,
  EmptyState,
  ListGroup,
  ListRow,
  ScreenHeader,
  Sheet,
  Surface,
} from '../design/ui';
import { useDownloadsStore, usePlayerStore, useUiStore, useUserDataStore } from '../stores';

export const MorePage: React.FC = () => {
  const navigate = useNavigate();

  const user = useUserDataStore((s) => s.user);
  const setUser = useUserDataStore((s) => s.setUser);
  const settings = useUserDataStore((s) => s.settings);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const downloadedCount = useDownloadsStore((s) => s.downloadedCount);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const setLogoutModalOpen = useUiStore((s) => s.setLogoutModalOpen);
  const setLegalDoc = useUiStore((s) => s.setLegalDoc);
  const openShareSheet = useUiStore((s) => s.openShareSheet);
  const showToast = useUiStore((s) => s.showToast);

  const [cachedMb, setCachedMb] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxItems, setInboxItems] = useState<NotificationInboxItem[]>(() =>
    loadNotificationInbox()
  );

  const isOwner = user?.role === 'owner';
  const isReader = isOwner || user?.role === 'reader';
  const normalizedEmail = (user?.email || '').trim().toLowerCase();
  const isOwnerCandidate = isOwner || normalizedEmail === BOOTSTRAP_OWNER_EMAIL;
  const showVerifyBanner = Boolean(user && user.emailVerified === false && isOwnerCandidate);
  const unreadCount = inboxItems.filter((i) => !i.read).length;
  const latestAlert = inboxItems[0] ?? null;

  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      getCachedStorageBytes()
        .then((bytes) => {
          if (alive) setCachedMb(bytes > 0 ? (bytes / (1024 * 1024)).toFixed(1) : null);
        })
        .catch((err) => {
          console.warn('[MorePage] failed to read cached audio bytes:', err);
        });
    };
    refresh();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
    return () => {
      alive = false;
      window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
    };
  }, [downloadedCount]);

  useEffect(() => {
    const syncInbox = () => setInboxItems(loadNotificationInbox());
    window.addEventListener(NOTIFICATION_INBOX_UPDATED_EVENT, syncInbox);
    return () => window.removeEventListener(NOTIFICATION_INBOX_UPDATED_EVENT, syncInbox);
  }, []);

  const roleLabel =
    user?.role === 'owner'
      ? 'مالك المنصة'
      : user?.role === 'reader'
        ? 'القارئ'
        : 'مستمع كريم';

  const shareCfg = getEffectiveShareConfig(makerConfig);

  const visibleChannels = makerConfig.channels
    .filter((ch) => ch.visible)
    .sort((a, b) => a.order - b.order);

  const openInbox = () => {
    setInboxItems(loadNotificationInbox());
    setInboxOpen(true);
  };

  const worshipShortcuts = [
    { to: '/tafsir', label: 'التفاسير', sub: 'سبعة تفاسير بلا إنترنت', Icon: BookOpen },
    { to: '/hadith', label: 'الأحاديث', sub: 'موسوعة الحديث وشروحه', Icon: ScrollText },
    { to: '/books', label: 'المكتبة', sub: 'كتب وصوتيات ومقالات', Icon: Library3DIcon },
    { to: '/prayer', label: 'المواقيت', sub: 'أوقات الصلاة والأذان', Icon: Clock },
    { to: '/prayer/qibla', label: 'القبلة', sub: 'اتجاه الكعبة المشرّفة', Icon: Navigation },
    { to: '/azkar', label: 'الأذكار', sub: 'الصباح والمساء والنوم', Icon: Compass },
    { to: '/duas', label: 'الأدعية', sub: 'جوامع الدعاء المأثور', Icon: HeartHandshake },
    { to: '/tasbeeh', label: 'المسبحة', sub: 'عداد الذكر الهادئ', Icon: Sparkles },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="الديوان والمزيد"
        action={
          <Button
            variant="ghost"
            size="sm"
            icon={<Bell className="w-4 h-4" />}
            onClick={openInbox}
          >
            {unreadCount > 0
              ? `التنبيهات (${toArabicDigits(unreadCount, settings.digitsMode)})`
              : 'التنبيهات'}
          </Button>
        }
      />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 pb-14 space-y-8">
        {/* 1. Grand Illuminated Mihrab Masthead */}
        <section
          aria-label="الملف الشخصي وبوابة المحراب"
          className="sanctuary-lattice relative overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] bg-[var(--sanctuary-bg-mid)] text-[var(--sanctuary-ink)] shadow-[0_24px_56px_-22px_rgba(4,24,18,0.62)]"
        >
          {/* Gilded horizon hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold-soft)] to-transparent opacity-90"
          />

          {/* Subtle corner filigree marks */}
          <svg
            aria-hidden="true"
            viewBox="0 0 28 28"
            fill="none"
            className="pointer-events-none absolute top-3.5 start-3.5 w-6 h-6 text-[var(--gold-soft)] opacity-55"
          >
            <path d="M2 14V2H14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="7" cy="7" r="1.4" fill="currentColor" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 28 28"
            fill="none"
            className="pointer-events-none absolute top-3.5 end-3.5 w-6 h-6 text-[var(--gold-soft)] opacity-55 -scale-x-100"
          >
            <path d="M2 14V2H14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="7" cy="7" r="1.4" fill="currentColor" />
          </svg>

          {/* Astrolabe concentric arcs backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 360"
            fill="none"
            className="pointer-events-none absolute -top-20 -end-16 w-80 h-80 text-[var(--gold-soft)] opacity-[0.11]"
          >
            <circle cx="180" cy="180" r="158" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 8" />
            <circle cx="180" cy="180" r="126" stroke="currentColor" strokeWidth="1.1" />
            <circle cx="180" cy="180" r="94" stroke="currentColor" strokeWidth="0.8" strokeDasharray="6 6" />
            <rect x="116" y="116" width="128" height="128" stroke="currentColor" strokeWidth="0.9" />
            <rect
              x="116"
              y="116"
              width="128"
              height="128"
              transform="rotate(45 180 180)"
              stroke="currentColor"
              strokeWidth="0.9"
            />
          </svg>

          <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-6 p-5 sm:p-8">
            {/* Editorial Account & Sanctuary Identity */}
            <div className="md:col-span-7 flex flex-col justify-between gap-5 min-w-0">
              <div className="space-y-2 text-center md:text-start">
                <p className="text-xs font-semibold text-[var(--gold-soft)] tracking-wide">
                  {user ? roleLabel : 'مَقام السكينة والخدمات'}
                </p>
                <div className="flex items-center justify-center md:justify-start gap-3.5 min-w-0">
                  {user && user.photoURL && !avatarLoadError ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'صورة الحساب'}
                      onError={() => setAvatarLoadError(true)}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover border border-[color-mix(in_srgb,var(--gold-soft)_55%,transparent)] shrink-0 shadow-md"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] border border-[color-mix(in_srgb,var(--gold-soft)_48%,transparent)] text-[var(--gold-soft)] font-amiri text-2xl font-semibold flex items-center justify-center shrink-0">
                      {user ? (user.displayName || user.email || 'م').charAt(0) : <UserIcon className="w-6 h-6" />}
                    </div>
                  )}
                  <div className="min-w-0 text-start">
                    <h2 className="font-amiri text-3xl sm:text-4xl font-semibold text-[var(--sanctuary-ink-bright)] leading-tight truncate">
                      {user ? user.displayName || 'مستخدم مسجّل' : 'محراب المستمع'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--sanctuary-ink-muted)] truncate mt-0.5">
                      {user
                        ? user.email || 'مزامنة العلامات والسجل مفعّلة'
                        : 'سجّل الدخول لحفظ علاماتك وسجل التلاوة عبر أجهزتك'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                {user ? (
                  <button
                    type="button"
                    onClick={() => setLogoutModalOpen(true)}
                    className="min-h-[44px] px-5 rounded-lg bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] border border-[color-mix(in_srgb,var(--gold-soft)_38%,transparent)] text-[var(--sanctuary-ink)] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                  >
                    إدارة الحساب
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthSheetOpen(true)}
                    className="min-h-[44px] px-5 rounded-lg bg-[var(--gold-soft)] text-[var(--sanctuary-bg-end)] text-xs font-semibold cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap shadow-sm"
                  >
                    تسجيل الدخول
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="min-h-[44px] px-4 rounded-lg bg-[color-mix(in_srgb,var(--sanctuary-ink)_8%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_16%,transparent)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_20%,transparent)] text-[var(--sanctuary-ink)] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 text-[var(--gold-soft)]" />
                  <span>المظهر والإعدادات</span>
                </button>
              </div>

              {/* Calm unboxed metadata line */}
              <div className="pt-3.5 border-t border-[color-mix(in_srgb,var(--sanctuary-ink)_16%,transparent)] flex flex-wrap items-center justify-center md:justify-start gap-x-3 gap-y-1 text-xs text-[var(--sanctuary-ink-muted)] tabular-nums">
                <span>
                  المحفوظات: {toArabicDigits(downloadedCount, settings.digitsMode)}
                  {cachedMb ? ` (${toArabicDigits(cachedMb, settings.digitsMode)} م.ب)` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  التنبيهات غير المقروءة: {toArabicDigits(unreadCount, settings.digitsMode)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{reciterProfile.name || 'القارئ فريد حسين'}</span>
              </div>
            </div>

            {/* Sculpted 3D Reciter Medallion */}
            <div className="md:col-span-5 flex items-center justify-center overflow-visible">
              <ReciterPortrait
                avatarUrl={reciterProfile.avatarUrl}
                name={reciterProfile.name || 'القارئ فريد حسين'}
                enable3d
                stageClassName="w-full max-w-[230px]"
                frameClassName="w-44 sm:w-48 md:w-[210px]"
              />
            </div>
          </div>
        </section>

        {showVerifyBanner && (
          <Surface
            variant="default"
            padding="sm"
            className="bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold leading-relaxed space-y-2"
          >
            <p>
              بريدك الإلكتروني غير موثّق بعد. افتح رابط التفعيل المرسل إلى بريدك لتفعيل صلاحيات المالك والمزامنة السحابية.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={sendingVerify}
                onClick={async () => {
                  setSendingVerify(true);
                  try {
                    await resendCurrentUserVerification();
                    showToast('تم إرسال رابط التوثيق إلى بريدك الإلكتروني.', 'success');
                  } catch (err) {
                    console.warn('[MorePage] failed to resend verification email:', err);
                    showToast('تعذر إرسال الرابط حاليًا، انتظر دقيقة ثم أعد المحاولة.', 'warning');
                  } finally {
                    setSendingVerify(false);
                  }
                }}
              >
                إعادة إرسال رابط التوثيق
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={refreshingVerify}
                onClick={async () => {
                  setRefreshingVerify(true);
                  try {
                    const refreshed = await refreshCurrentUserProfile();
                    if (refreshed) {
                      setUser(refreshed);
                      showToast(
                        refreshed.emailVerified
                          ? 'تم توثيق البريد وتحديث صلاحياتك بنجاح.'
                          : 'لم يُوثّق البريد بعد؛ افتح الرابط في بريدك أولًا.',
                        refreshed.emailVerified ? 'success' : 'info'
                      );
                    }
                  } catch (err) {
                    console.warn('[MorePage] failed to refresh user profile:', err);
                    showToast('تعذر تحديث حالة الحساب حاليًا.', 'warning');
                  } finally {
                    setRefreshingVerify(false);
                  }
                }}
              >
                تم التوثيق — تحديث
              </Button>
            </div>
          </Surface>
        )}

        {/* 2. Asymmetric Artistic Bento Gallery */}
        <section aria-label="الأروقة والمنصات الفنية" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="w-2.5 h-2.5 rotate-45 bg-[var(--gold)] shrink-0" />
              <h2 className="font-amiri text-2xl font-semibold text-[var(--ink)]">
                الأروقة والمنصات
              </h2>
            </div>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--line)] to-transparent" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
            {/* Hero Feature Card: Mishkah */}
            <Link
              to="/reels"
              onPointerEnter={() => prefetchRoute('/reels')}
              onTouchStart={() => prefetchRoute('/reels')}
              className="group relative md:col-span-7 min-h-[210px] rounded-lg overflow-hidden border border-[color-mix(in_srgb,var(--gold)_46%,transparent)] bg-[var(--sanctuary-bg-end)] flex flex-col justify-between p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-0.5 shadow-[0_18px_40px_-22px_rgba(4,24,18,0.55)]"
            >
              <img
                src={mishkahArchwayImg}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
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
                <span className="w-12 h-12 rounded-lg bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--gold-soft)_58%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </span>
                <span className="w-9 h-9 rounded-full bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </div>

              <div className="relative space-y-1.5 text-[var(--sanctuary-ink)]">
                <p className="text-xs font-semibold text-[var(--gold-soft)]">
                  المسرح العمودي للتلاوات القصيرة
                </p>
                <h3 className="font-amiri text-3xl sm:text-4xl font-semibold leading-tight text-[var(--sanctuary-ink-bright)]">
                  مِشكاة
                </h3>
                <p className="text-xs sm:text-sm text-[var(--sanctuary-ink-muted)] max-w-md leading-relaxed">
                  انقر مرتين على أي مكان للإعجاب وتأمل مقاطع مختارة في أجواء خاشعة وهادئة.
                </p>
              </div>
            </Link>

            {/* Stacked Twin Cards: Islamiyat + Right pair */}
            <Link
              to="/islamiyat"
              onPointerEnter={() => prefetchRoute('/islamiyat')}
              onTouchStart={() => prefetchRoute('/islamiyat')}
              className="group relative md:col-span-5 min-h-[210px] rounded-lg overflow-hidden border border-[color-mix(in_srgb,var(--primary)_38%,transparent)] bg-[var(--sanctuary-bg-end)] flex flex-col justify-between p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <img
                src={mishkahBannerWideImg}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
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
                <span className="w-12 h-12 rounded-lg bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--gold-soft)_48%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shrink-0">
                  <Tv className="w-5 h-5" />
                </span>
                <span className="w-9 h-9 rounded-full bg-[var(--sanctuary-surface)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </div>
              <div className="relative space-y-1 text-[var(--sanctuary-ink)]">
                <p className="text-xs font-semibold text-[var(--gold-soft)]">رواق المعرفة والخطب</p>
                <h3 className="font-amiri text-3xl font-semibold leading-tight text-[var(--sanctuary-ink-bright)]">
                  إسلاميات
                </h3>
                <p className="text-xs text-[var(--sanctuary-ink-muted)] leading-relaxed">
                  دروس ومواعظ منتقاة داخل مسرح سكينة المرئي.
                </p>
              </div>
            </Link>

            {/* Twin Jewel Cards: Nasheeds & Reciters */}
            <Link
              to="/nasheeds"
              className="group relative md:col-span-6 min-h-[144px] rounded-lg overflow-hidden border border-[color-mix(in_srgb,var(--gold)_36%,transparent)] bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[color-mix(in_srgb,var(--gold)_14%,transparent)] p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--gold)]"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-6 h-px bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-70"
              />
              <div className="flex items-start justify-between gap-3">
                <span className="w-12 h-12 rounded-lg bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] text-[var(--gold)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <Music2 className="w-5 h-5" />
                </span>
                <span className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] group-hover:text-[var(--gold)] flex items-center justify-center shrink-0">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="font-amiri text-2xl font-semibold text-[var(--ink)] leading-snug">
                  الأناشيد والابتهالات
                </h3>
                <p className="text-xs text-[var(--ink-2)] mt-0.5 leading-relaxed">
                  باقة مختارة من الإصدارات الروحانية والابتهالات الخالدة
                </p>
              </div>
            </Link>

            <Link
              to="/reciters"
              className="group relative md:col-span-6 min-h-[144px] rounded-lg overflow-hidden border border-[color-mix(in_srgb,var(--primary)_32%,transparent)] bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[color-mix(in_srgb,var(--primary)_14%,transparent)] p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-6 h-px bg-gradient-to-l from-transparent via-[var(--primary)] to-transparent opacity-70"
              />
              <div className="flex items-start justify-between gap-3">
                <span className="w-12 h-12 rounded-lg bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] border border-[color-mix(in_srgb,var(--primary)_36%,transparent)] text-[var(--primary)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <Headphones className="w-5 h-5" />
                </span>
                <span className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] group-hover:text-[var(--primary)] flex items-center justify-center shrink-0">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="font-amiri text-2xl font-semibold text-[var(--ink)] leading-snug">
                  ديوان القُرّاء
                </h3>
                <p className="text-xs text-[var(--ink-2)] mt-0.5 leading-relaxed">
                  تلاوات لكبار القراء مع البث المباشر والتنزيل للاستماع بلا إنترنت
                </p>
              </div>
            </Link>
          </div>
        </section>

        {/* 3. Sculpted Daily Worship Arc */}
        <section aria-label="زاد اليوم والعبادة" className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rotate-45 bg-[var(--primary)] shrink-0" />
            <h2 className="font-amiri text-2xl font-semibold text-[var(--ink)]">
              زاد اليوم والعبادة
            </h2>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--line)] to-transparent" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {worshipShortcuts.map(({ to, label, sub, Icon }) => (
              <Link
                key={to}
                to={to}
                onPointerEnter={() => prefetchRoute(to)}
                onTouchStart={() => prefetchRoute(to)}
                className="group relative overflow-hidden min-h-[112px] p-4 rounded-lg bg-[var(--surface)] border border-[var(--line)] hover:border-[color-mix(in_srgb,var(--gold)_52%,transparent)] flex flex-col items-center justify-center gap-2 text-center transition-all duration-200 hover:-translate-y-0.5"
              >
                <span className="w-10 h-10 rounded-lg bg-[var(--surface-2)] text-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)] flex items-center justify-center transition-colors">
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span className="font-amiri text-lg font-semibold text-[var(--ink)] leading-tight whitespace-nowrap">
                  {label}
                </span>
                <span className="text-xs text-[var(--ink-2)] leading-snug line-clamp-1">
                  {sub}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Live Notification Sanctuary Card */}
        <section aria-label="مركز التنبيهات" className="space-y-3">
          <div className="rounded-lg border border-[color-mix(in_srgb,var(--primary)_28%,transparent)] bg-[var(--surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <span className="w-12 h-12 rounded-lg bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] border border-[color-mix(in_srgb,var(--primary)_28%,transparent)] text-[var(--primary)] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h3 className="font-amiri text-xl font-semibold text-[var(--ink)]">
                    مركز التنبيهات
                  </h3>
                  <span aria-hidden="true" className="text-[var(--ink-2)]">·</span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      unreadCount > 0 ? 'text-[var(--primary)]' : 'text-[var(--ink-2)]'
                    }`}
                  >
                    {unreadCount > 0
                      ? `${toArabicDigits(unreadCount, settings.digitsMode)} غير مقروءة`
                      : 'لا توجد تنبيهات جديدة'}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-2)] leading-relaxed truncate">
                  {latestAlert
                    ? `${latestAlert.title} — ${formatRelativeNotificationTime(latestAlert.createdAt)}`
                    : 'جدول تنبيهات الأذان والأذكار الصامتة وتابع إشعارات التطبيق من هنا.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={openInbox}>
                فتح السجل
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/settings')}>
                الضبط
              </Button>
            </div>
          </div>
        </section>

        {/* 5. Branded Share Jewel Card */}
        {shareCfg.enabled && (
          <button
            type="button"
            onClick={() =>
              openShareSheet({
                title: 'تطبيق القارئ فريد حسين',
                message: shareCfg.message,
                url: shareCfg.url,
                subtitle: 'شارك رابط التطبيق مع من تحب ليكون لك أجر التلاوة',
              })
            }
            className="w-full rounded-lg border border-[color-mix(in_srgb,var(--gold)_48%,transparent)] bg-gradient-to-l from-[color-mix(in_srgb,var(--gold)_18%,var(--surface))] via-[var(--surface)] to-[color-mix(in_srgb,var(--primary)_12%,var(--surface))] p-5 flex items-center justify-between gap-4 text-start cursor-pointer hover:border-[var(--gold)] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-12 h-12 rounded-lg bg-[var(--primary-deep)] text-[var(--gold-soft)] border border-[color-mix(in_srgb,var(--gold)_48%,transparent)] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-amiri text-2xl font-semibold text-[var(--ink)] leading-snug truncate">
                  {shareCfg.label}
                </p>
                <p className="text-xs text-[var(--ink-2)] truncate mt-0.5">
                  افتح نافذة المشاركة لإرساله عبر واتساب وتيليجرام وباقي تطبيقاتك
                </p>
              </div>
            </div>
            <span className="min-h-[42px] px-4 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold inline-flex items-center shrink-0 whitespace-nowrap">
              مشاركة
            </span>
          </button>
        )}

        {/* 6. Preferences & Downloads */}
        <ListGroup title="التطبيق والتفضيلات">
          <ListRow
            title="التلاوات المحفوظة دون اتصال"
            subtitle={
              downloadedCount > 0
                ? `${toArabicDigits(downloadedCount, settings.digitsMode)} سور محفوظة${
                    cachedMb ? ` · ${toArabicDigits(cachedMb, settings.digitsMode)} م.ب` : ''
                  }`
                : 'المصحف متاح كاملًا بلا إنترنت · إدارة التنزيلات'
            }
            leading={<Download className="w-5 h-5 text-[var(--primary)]" />}
            onClick={() => navigate('/quran')}
          />
          <ListRow
            title="عن القارئ فريد حسين"
            subtitle="السيرة الذاتية والقنوات الرسمية"
            leading={<Award className="w-5 h-5 text-[var(--gold)]" />}
            onClick={() => navigate('/about')}
          />
          <ListRow
            title="الإعدادات والمظهر"
            subtitle="سمات سكينة، حجم الخط، المواقيت، والتنبيهات"
            leading={<Settings className="w-5 h-5 text-[var(--primary)]" />}
            onClick={() => navigate('/settings')}
          />
          <PWAInstallRow />
        </ListGroup>

        {/* 7. Authorized Dashboards */}
        {(isReader || isOwner) && (
          <ListGroup title="لوحات الإدارة المخوّلة">
            {isReader && (
              <ListRow
                title="الاستوديو (لوحة القارئ)"
                subtitle="رفع التلاوات، تعديلها، ومزامنة الآيات والكلمات"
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
        )}

        {/* 8. Illuminated Maker Signature & Channels Colophon */}
        <Surface
          variant="default"
          padding="lg"
          className="relative overflow-hidden rounded-lg text-center space-y-4 border-[color-mix(in_srgb,var(--gold)_38%,transparent)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-85"
          />
          <div aria-hidden="true" className="flex items-center justify-center gap-2.5">
            <span className="h-px w-12 bg-gradient-to-l from-[var(--gold)] to-transparent opacity-60" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[var(--gold)] opacity-80" />
            <span className="h-px w-12 bg-gradient-to-r from-[var(--gold)] to-transparent opacity-60" />
          </div>
          <MakerSignature size="lg" animate label={makerConfig.makerTitle || 'بقلم إسلام رمضان'} />
          <p className="text-xs text-[var(--ink-2)]">
            {makerConfig.introCreditSubtext || 'تطبيق تلاوات القارئ فريد حسين'}
          </p>

          {visibleChannels.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {visibleChannels.map((ch) => {
                const rawVal = (ch.value || '').trim();
                const isEmail =
                  ch.platform === 'email' || (!rawVal.startsWith('http') && rawVal.includes('@'));
                let href: string | null = null;
                if (isEmail) {
                  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawVal)) {
                    href = `mailto:${rawVal}`;
                  }
                } else {
                  const candidate = /^https?:\/\//i.test(rawVal) ? rawVal : `https://${rawVal}`;
                  href = sanitizeSafeHttpsUrl(candidate);
                }
                if (!href) return null;
                return (
                  <a
                    key={ch.id}
                    href={href}
                    target={isEmail ? undefined : '_blank'}
                    rel={isEmail ? undefined : 'noopener noreferrer'}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] hover:border-[color-mix(in_srgb,var(--gold)_48%,transparent)] text-xs font-semibold text-[var(--primary)] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isEmail ? <Mail className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                    <span>{ch.label}</span>
                  </a>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--ink-2)]">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="hover:text-[var(--primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>سياسة الخصوصية</span>
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="hover:text-[var(--primary)] cursor-pointer"
            >
              شروط الاستخدام
            </button>
          </div>

          <p className="text-xs text-[var(--ink-2)]">{makerConfig.copyrightText}</p>
        </Surface>
      </div>

      {/* Upgraded Interactive Notification Inbox Sheet */}
      <Sheet
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        title="سجل التنبيهات"
        footer={
          <div className="flex flex-col sm:flex-row gap-2">
            {inboxItems.length > 0 && (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setInboxItems(markInboxAllRead())}
                >
                  تحديد الكل كمقروء
                </Button>
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={() => {
                    setInboxItems(clearNotificationInbox());
                    showToast('تم مسح سجل التنبيهات.', 'info');
                  }}
                >
                  مسح السجل
                </Button>
              </>
            )}
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setInboxOpen(false);
                navigate('/settings');
              }}
            >
              إعدادات التنبيهات
            </Button>
          </div>
        }
      >
        {inboxItems.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="لا توجد تنبيهات مسجلة"
            description="ستظهر هنا تنبيهات المواقيت المجدولة، الأذكار، والتنبيهات التجريبية."
          />
        ) : (
          <div className="space-y-2.5">
            {inboxItems.map((item) => {
              const relTime = formatRelativeNotificationTime(item.createdAt);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.read) setInboxItems(markInboxItemRead(item.id));
                  }}
                  className={`group rounded-lg border p-3.5 transition-colors cursor-pointer ${
                    item.read
                      ? 'bg-[var(--surface)] border-[var(--line)]'
                      : 'bg-[color-mix(in_srgb,var(--primary)_7%,var(--surface))] border-[color-mix(in_srgb,var(--primary)_32%,transparent)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[var(--ink)]">
                          {item.title}
                        </span>
                        {!item.read && (
                          <span
                            aria-label="غير مقروء"
                            className="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-xs text-[var(--ink-2)] leading-relaxed">{item.body}</p>
                      {relTime && (
                        <p className="text-xs text-[var(--ink-2)] opacity-80 tabular-nums">
                          {relTime}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="حذف التنبيه"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInboxItems(deleteInboxNotification(item.id));
                      }}
                      className="min-w-[36px] min-h-[36px] rounded-lg text-[var(--ink-2)] hover:text-[var(--danger)] hover:bg-[var(--danger-tint)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Sheet>
    </div>
  );
};
