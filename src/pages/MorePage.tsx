import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Award,
  Bell,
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
  Settings,
  Share2,
  Shield,
  Sparkles,
  Tv,
  User as UserIcon,
} from 'lucide-react';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  getCachedStorageBytes,
} from '../services/audioCache';
import {
  loadNotificationInbox,
  markInboxAllRead,
  type NotificationInboxItem,
} from '../services/notificationPlanner';
import {
  BOOTSTRAP_OWNER_EMAIL,
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
} from '../services/firebase';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getEffectiveShareConfig } from '../utils/shareApp';
import { MakerSignature } from '../brand';
import { PWAInstallRow } from '../components/PWAInstallButton';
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
  const isOwnerCandidate =
    isOwner || normalizedEmail === BOOTSTRAP_OWNER_EMAIL;
  const showVerifyBanner = Boolean(
    user && user.emailVerified === false && isOwnerCandidate
  );
  const unreadCount = inboxItems.filter((i) => !i.read).length;
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    const refresh = () => {
      getCachedStorageBytes()
        .then((bytes) => {
          setCachedMb(bytes > 0 ? (bytes / (1024 * 1024)).toFixed(1) : null);
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
  }, [downloadedCount]);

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

  const featuredDestinations = [
    {
      to: '/reels',
      title: 'مِشكاة',
      subtitle: 'مقاطع وتأملات خاشعة',
      Icon: Film,
      accent: 'gold' as const,
    },
    {
      to: '/islamiyat',
      title: 'إسلاميات',
      subtitle: 'خطب ودروس في مسرح سكينة',
      Icon: Tv,
      accent: 'primary' as const,
    },
    {
      to: '/nasheeds',
      title: 'الأناشيد',
      subtitle: 'ابتهالات وإصدارات إسلامية',
      Icon: Music2,
      accent: 'gold' as const,
    },
    {
      to: '/reciters',
      title: 'القُرّاء',
      subtitle: 'بث مباشر وتنزيل السور',
      Icon: Headphones,
      accent: 'primary' as const,
    },
  ];

  const worshipShortcuts = [
    {
      to: '/prayer',
      label: 'المواقيت',
      Icon: Clock,
    },
    {
      to: '/azkar',
      label: 'الأذكار',
      Icon: Compass,
    },
    {
      to: '/duas',
      label: 'الأدعية',
      Icon: HeartHandshake,
    },
    {
      to: '/tasbeeh',
      label: 'المسبحة',
      Icon: Sparkles,
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="المزيد"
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

      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-4 pb-10 space-y-6">
        {/* Hero Account Sanctuary Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] bg-gradient-to-br from-[var(--sanctuary-bg-start)] via-[var(--sanctuary-surface)] to-[var(--sanctuary-bg-end)] text-[var(--sanctuary-ink)] p-5 sm:p-6 shadow-[0_18px_40px_-20px_rgba(4,24,18,0.55)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -start-12 w-60 h-60 rounded-full"
            style={{
              background:
                'radial-gradient(circle, color-mix(in srgb, var(--gold) 22%, transparent) 0%, transparent 70%)',
            }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            fill="none"
            className="pointer-events-none absolute -bottom-6 -end-6 w-36 h-36 text-[var(--gold-soft)] opacity-[0.12]"
          >
            <rect x="24" y="24" width="72" height="72" stroke="currentColor" strokeWidth="1.2" />
            <rect
              x="24"
              y="24"
              width="72"
              height="72"
              transform="rotate(45 60 60)"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" />
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold-soft)] to-transparent opacity-85"
          />

          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {user && user.photoURL && !avatarLoadError ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'صورة الحساب'}
                  onError={() => setAvatarLoadError(true)}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-2xl object-cover border border-[color-mix(in_srgb,var(--gold-soft)_55%,transparent)] shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] border border-[color-mix(in_srgb,var(--gold-soft)_45%,transparent)] text-[var(--gold-soft)] font-amiri text-2xl font-semibold flex items-center justify-center shrink-0">
                  {user ? (user.displayName || user.email || 'م').charAt(0) : <UserIcon className="w-6 h-6" />}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-[var(--gold-soft)] font-medium">
                  {user ? roleLabel : 'بوابة التطبيق والخدمات'}
                </p>
                <h2 className="font-amiri text-2xl font-semibold text-[var(--sanctuary-ink-bright)] leading-tight truncate">
                  {user ? user.displayName || 'مستخدم مسجّل' : 'حساب المستمع'}
                </h2>
                <p className="text-xs text-[var(--sanctuary-ink-muted)] truncate mt-0.5">
                  {user
                    ? user.email || 'مزامنة العلامات والسجل مفعّلة'
                    : 'سجّل الدخول لحفظ علاماتك وسجل التلاوة بين أجهزتك'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  إدارة الحساب
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthSheetOpen(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-[var(--gold-soft)] text-[var(--sanctuary-bg-end)] text-xs font-semibold cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  تسجيل الدخول
                </button>
              )}
            </div>
          </div>

          {/* Quiet metadata strip */}
          <div className="relative mt-4 pt-3.5 border-t border-[color-mix(in_srgb,var(--sanctuary-ink)_16%,transparent)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--sanctuary-ink-muted)] tabular-nums">
            <span>
              التلاوات المحفوظة: {toArabicDigits(downloadedCount, settings.digitsMode)}
              {cachedMb ? ` (${toArabicDigits(cachedMb, settings.digitsMode)} م.ب)` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              التنبيهات غير المقروءة: {toArabicDigits(unreadCount, settings.digitsMode)}
            </span>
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
                  } catch {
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
                  } catch {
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

        {/* Featured 2x2 Visual Bento Hub */}
        <section aria-label="المكتبة المرئية والصوتية" className="space-y-3">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="w-2 h-2 rotate-45 bg-[var(--gold)] shrink-0" />
            <h2 className="font-amiri text-xl font-semibold text-[var(--ink)]">
              المكتبة والمنصات
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {featuredDestinations.map(({ to, title, subtitle, Icon, accent }) => {
              const isGold = accent === 'gold';
              return (
                <Link
                  key={to}
                  to={to}
                  className={`group relative overflow-hidden min-h-[132px] p-4 sm:p-5 rounded-3xl border flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5 ${
                    isGold
                      ? 'bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[color-mix(in_srgb,var(--gold)_10%,transparent)] border-[color-mix(in_srgb,var(--gold)_32%,transparent)] hover:border-[color-mix(in_srgb,var(--gold)_70%,transparent)]'
                      : 'bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-[color-mix(in_srgb,var(--primary)_10%,transparent)] border-[color-mix(in_srgb,var(--primary)_26%,transparent)] hover:border-[color-mix(in_srgb,var(--primary)_62%,transparent)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 inset-x-5 h-px bg-gradient-to-l from-transparent to-transparent ${
                      isGold ? 'via-[var(--gold)]' : 'via-[var(--primary)]'
                    } opacity-65`}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        isGold
                          ? 'bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] border-[color-mix(in_srgb,var(--gold)_36%,transparent)] text-[var(--gold)]'
                          : 'bg-[color-mix(in_srgb,var(--primary)_15%,transparent)] border-[color-mix(in_srgb,var(--primary)_30%,transparent)] text-[var(--primary)]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] group-hover:text-[var(--primary)] flex items-center justify-center shrink-0">
                      <ChevronLeft className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-amiri text-xl font-semibold text-[var(--ink)] leading-snug truncate">
                      {title}
                    </h3>
                    <p className="text-xs text-[var(--ink-2)] leading-relaxed truncate mt-0.5">
                      {subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Compact Worship Quick Grid */}
        <section aria-label="العبادة اليومية" className="space-y-3">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="w-2 h-2 rotate-45 bg-[var(--primary)] shrink-0" />
            <h2 className="font-amiri text-xl font-semibold text-[var(--ink)]">
              زاد اليوم والعبادة
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {worshipShortcuts.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                className="group min-h-[78px] p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--line)] hover:border-[color-mix(in_srgb,var(--gold)_48%,transparent)] flex flex-col items-center justify-center gap-2 text-center transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-[var(--surface-2)] text-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)] flex items-center justify-center transition-colors">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap">
                  {label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Branded Share Jewel Card */}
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
            className="w-full rounded-3xl border border-[color-mix(in_srgb,var(--gold)_46%,transparent)] bg-gradient-to-l from-[color-mix(in_srgb,var(--gold)_18%,var(--surface))] via-[var(--surface)] to-[color-mix(in_srgb,var(--primary)_10%,var(--surface))] p-4 sm:p-5 flex items-center justify-between gap-3 text-start cursor-pointer hover:border-[var(--gold)] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-12 h-12 rounded-2xl bg-[var(--primary-deep)] text-[var(--gold-soft)] border border-[color-mix(in_srgb,var(--gold)_48%,transparent)] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-amiri text-xl font-semibold text-[var(--ink)] leading-snug truncate">
                  {shareCfg.label}
                </p>
                <p className="text-xs text-[var(--ink-2)] truncate mt-0.5">
                  افتح نافذة المشاركة لإرساله عبر واتساب وتيليجرام وباقي تطبيقاتك
                </p>
              </div>
            </div>
            <span className="min-h-[38px] px-3.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold inline-flex items-center shrink-0 whitespace-nowrap">
              مشاركة
            </span>
          </button>
        )}

        {/* Preferences & Downloads */}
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

        {/* Authorized Dashboards */}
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

        {/* Elevated Maker Signature & Channels */}
        <Surface
          variant="default"
          padding="lg"
          className="relative overflow-hidden rounded-3xl text-center space-y-3 border-[color-mix(in_srgb,var(--gold)_32%,transparent)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-80"
          />
          <MakerSignature size="lg" animate label={makerConfig.makerTitle || 'بقلم إسلام رمضان'} />
          <p className="text-xs text-[var(--ink-2)]">
            {makerConfig.introCreditSubtext || 'تطبيق تلاوات القارئ فريد حسين'}
          </p>

          {visibleChannels.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {visibleChannels.map((ch) => {
                const isEmail =
                  ch.platform === 'email' || (!ch.value.startsWith('http') && ch.value.includes('@'));
                const href = isEmail
                  ? `mailto:${ch.value}`
                  : /^https?:\/\//i.test(ch.value)
                  ? ch.value
                  : `https://${ch.value}`;
                return (
                  <a
                    key={ch.id}
                    href={href}
                    target={isEmail ? undefined : '_blank'}
                    rel={isEmail ? undefined : 'noopener noreferrer'}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] hover:border-[color-mix(in_srgb,var(--gold)_45%,transparent)] text-xs font-semibold text-[var(--primary)] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isEmail ? <Mail className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                    <span>{ch.label}</span>
                  </a>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--ink-2)]">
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

      {/* Notification Inbox Sheet */}
      <Sheet
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        title="سجل التنبيهات"
        footer={
          inboxItems.length > 0 ? (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setInboxItems(markInboxAllRead())}
            >
              تحديد الكل كمقروء
            </Button>
          ) : undefined
        }
      >
        {inboxItems.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="لا توجد تنبيهات مسجلة"
            description="ستظهر هنا تنبيهات المواقيت المجدولة وتحديثات التطبيق."
          />
        ) : (
          <ListGroup>
            {inboxItems.map((item) => (
              <ListRow
                key={item.id}
                title={item.title}
                subtitle={item.body}
                trailing={
                  !item.read ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />
                  ) : undefined
                }
              />
            ))}
          </ListGroup>
        )}
      </Sheet>
    </div>
  );
};
