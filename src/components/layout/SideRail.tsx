import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import {
  BookMarked,
  BookOpen,
  Clock,
  Compass,
  Crown,
  Film,
  Headphones,
  HeartHandshake,
  Home,
  LogIn,
  Menu,
  Mic,
  Music2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  ScrollText,
  Settings,
  Sparkles,
  Tv,
} from 'lucide-react';
import type { AppMakerConfig, Recitation, ReciterProfile, UserProfile } from '../../types';
import { SURAHS_META } from '../../data/quranData';
import { triggerHaptic } from '../../platform';
import { prefetchRoute } from '../../utils/routePrefetch';
import { Library3DIcon } from '../icons/Library3DIcon';

export interface SideRailProps {
  reciterProfile: ReciterProfile;
  user: UserProfile | null;
  makerConfig: AppMakerConfig;
  hapticsEnabled?: boolean;
  collapsed?: boolean;
  currentRecitation?: Recitation | null;
  isPlaying?: boolean;
  onToggleCollapse?: () => void;
  onTogglePlayPause?: () => void;
  onOpenAuth: () => void;
  onOpenLogout: () => void;
}

const PRIMARY_ITEMS = [
  {
    to: '/',
    label: 'الرئيسية',
    shortcut: 'Alt+1',
    Icon: Home,
    match: (path: string) => path === '/' || path === '/now',
  },
  {
    to: '/quran',
    label: 'المصحف',
    shortcut: 'Alt+2',
    Icon: BookOpen,
    match: (path: string) => path.startsWith('/quran') || path.startsWith('/read'),
  },
  {
    to: '/reels',
    label: 'مِشكاة (المقاطع)',
    shortcut: 'Alt+3',
    Icon: Film,
    match: (path: string) => path.startsWith('/reels'),
  },
  {
    to: '/prayer',
    label: 'المواقيت',
    shortcut: 'Alt+4',
    Icon: Clock,
    match: (path: string) => path.startsWith('/prayer'),
  },
  {
    to: '/azkar',
    label: 'الأذكار',
    shortcut: 'Alt+5',
    Icon: Compass,
    match: (path: string) => path.startsWith('/azkar'),
  },
  {
    to: '/more',
    label: 'المزيد',
    shortcut: 'Alt+6',
    Icon: Menu,
    match: (path: string) => path === '/more' || path === '/about',
  },
] as const;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const SideRail: React.FC<SideRailProps> = ({
  reciterProfile,
  user,
  makerConfig,
  hapticsEnabled = true,
  collapsed = false,
  currentRecitation = null,
  isPlaying = false,
  onToggleCollapse,
  onTogglePlayPause,
  onOpenAuth,
  onOpenLogout,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const userRole = user?.role || 'listener';
  const isReels = pathname.startsWith('/reels');
  const [avatarError, setAvatarError] = useState(false);

  const utilityItems = useMemo(() => {
    const items = [
      {
        to: '/reciters',
        label: 'القُرّاء',
        Icon: Headphones,
        match: (path: string) => path.startsWith('/reciters'),
      },
      {
        to: '/nasheeds',
        label: 'الأناشيد الإسلامية',
        Icon: Music2,
        match: (path: string) => path.startsWith('/nasheeds'),
      },
      {
        to: '/islamiyat',
        label: 'إسلاميات',
        Icon: Tv,
        match: (path: string) => path.startsWith('/islamiyat'),
      },
      {
        to: '/duas',
        label: 'الأدعية',
        Icon: HeartHandshake,
        match: (path: string) => path.startsWith('/duas'),
      },
      {
        to: '/tafsir',
        label: 'التفاسير',
        Icon: BookMarked,
        match: (path: string) => path.startsWith('/tafsir'),
      },
      {
        to: '/books',
        label: 'المكتبة والكتب',
        Icon: Library3DIcon,
        match: (path: string) => path.startsWith('/books'),
      },
      {
        to: '/hadith',
        label: 'الأحاديث النبوية',
        Icon: ScrollText,
        match: (path: string) => path.startsWith('/hadith'),
      },
      {
        to: '/tasbeeh',
        label: 'المسبحة',
        Icon: Sparkles,
        match: (path: string) => path.startsWith('/tasbeeh'),
      },
      {
        to: '/settings',
        label: 'الإعدادات',
        Icon: Settings,
        match: (path: string) => path.startsWith('/settings'),
      },
    ];
    if (userRole === 'owner' || userRole === 'reader') {
      items.push({
        to: '/studio',
        label: 'استوديو القارئ',
        Icon: Mic,
        match: (path: string) => path.startsWith('/studio'),
      });
    }
    if (userRole === 'owner') {
      items.push({
        to: '/owner',
        label: 'إدارة المالك',
        Icon: Crown,
        match: (path: string) => path.startsWith('/owner'),
      });
    }
    return items;
  }, [userRole]);

  const allItems = useMemo(() => [...PRIMARY_ITEMS, ...utilityItems], [utilityItems]);

  const activeKey = useMemo(() => {
    const found = allItems.find((item) => item.match(pathname));
    return found ? found.to : null;
  }, [allItems, pathname]);

  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const [indicatorReady, setIndicatorReady] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= PRIMARY_ITEMS.length) {
        e.preventDefault();
        triggerHaptic('light', hapticsEnabled);
        navigate(PRIMARY_ITEMS[num - 1].to);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hapticsEnabled, navigate]);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.photoURL]);

  const updateIndicator = useCallback(
    (instant = false) => {
      const container = navContainerRef.current;
      const indicator = indicatorRef.current;
      const activeEl = activeKey ? itemRefs.current[activeKey] : null;
      if (!container || !indicator || !activeEl) {
        setIndicatorReady(false);
        return;
      }

      const cRect = container.getBoundingClientRect();
      const aRect = activeEl.getBoundingClientRect();
      const y = aRect.top - cRect.top;
      const h = aRect.height;

      if (instant || prefersReducedMotion()) {
        indicator.style.transition = 'opacity 180ms ease';
      } else {
        indicator.style.transition =
          'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
      }

      indicator.style.height = `${h}px`;
      indicator.style.transform = `translate3d(0, ${y}px, 0)`;
      setIndicatorReady(true);
    },
    [activeKey]
  );

  useLayoutEffect(() => {
    updateIndicator(!indicatorReady);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, collapsed, utilityItems.length]);

  useEffect(() => {
    const container = navContainerRef.current;
    if (!container) return undefined;
    const ro = new ResizeObserver(() => {
      updateIndicator(true);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [updateIndicator]);

  const surahMeta = currentRecitation
    ? SURAHS_META.find((s) => s.number === currentRecitation.surahNumber)
    : null;

  const linkClass = (active: boolean) =>
    `group relative z-10 w-full min-h-[44px] ${
      collapsed ? 'px-0 justify-center' : 'px-3.5 justify-start gap-3'
    } py-2 rounded-md flex items-center text-start transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
      isReels ? 'focus-visible:outline-[var(--reels-gold-soft)]' : 'focus-visible:outline-[var(--primary)]'
    } ${
      active
        ? isReels
          ? `text-[var(--reels-on-gold)] font-semibold ${!indicatorReady ? 'nav-sanctuary-lens-reels' : ''}`
          : `text-[var(--nav-active-ink)] font-semibold ${!indicatorReady ? 'nav-tab-active-fallback' : ''}`
        : isReels
          ? 'text-[var(--reels-ink)]/85 hover:text-[var(--reels-ink)] hover:bg-[var(--reels-ink)]/[0.08] font-medium'
          : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--primary-tint)]/55 font-medium'
    }`;

  return (
    <aside
      aria-label="شريط التنقل المكتبي"
      data-reels={isReels ? 'true' : undefined}
      data-collapsed={collapsed ? 'true' : undefined}
      className={`desktop-side-rail hidden lg:flex fixed top-3 bottom-3 start-3 z-30 flex-col justify-between rounded-lg py-4 select-none overflow-hidden transition-[width,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        collapsed ? 'w-[74px] px-2' : 'w-[256px] px-3.5'
      } ${isReels ? 'nav-sanctuary-rail-reels' : 'nav-sanctuary-rail'}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 inset-x-5 h-px rounded-full ${
          isReels
            ? 'bg-gradient-to-r from-transparent via-[var(--reels-gold-soft)]/55 to-transparent'
            : 'bg-gradient-to-r from-transparent via-[var(--gold-soft)]/55 to-transparent'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 inset-x-6 h-px rounded-full ${
          isReels
            ? 'bg-gradient-to-r from-transparent via-[var(--reels-gold)]/28 to-transparent'
            : 'bg-gradient-to-r from-transparent via-[var(--gold)]/25 to-transparent'
        }`}
      />

      <div className="flex flex-col min-h-0 flex-1 overflow-y-auto no-scrollbar">
        <div
          className={`flex items-center pb-4 mb-3 border-b ${
            isReels ? 'border-[var(--reels-gold)]/18' : 'border-[var(--line)]'
          } ${collapsed ? 'flex-col gap-2.5 px-0' : 'justify-between gap-2 px-1'}`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'justify-center' : ''}`}>
            <span
              className={`relative w-11 h-11 rounded-md shrink-0 overflow-hidden flex items-center justify-center ${
                isReels
                  ? 'nav-sanctuary-lens-reels text-[var(--reels-on-gold)]'
                  : 'nav-sanctuary-lens text-[var(--nav-active-ink)]'
              }`}
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 48 48"
                fill="none"
                className="pointer-events-none select-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {/* Delicate 8-pointed Rub el-Hizb geometric filigree */}
                <rect
                  x="10.5"
                  y="10.5"
                  width="27"
                  height="27"
                  rx="2.5"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <rect
                  x="10.5"
                  y="10.5"
                  width="27"
                  height="27"
                  rx="2.5"
                  transform="rotate(45 24 24)"
                  stroke="currentColor"
                  strokeOpacity="0.24"
                  strokeWidth="1"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="17"
                  stroke="currentColor"
                  strokeOpacity="0.34"
                  strokeWidth="0.9"
                />
                {/* Top & bottom cardinal diamond accents */}
                <rect
                  x="22.5"
                  y="4.4"
                  width="3"
                  height="3"
                  transform="rotate(45 24 5.9)"
                  fill="currentColor"
                  fillOpacity="0.68"
                />
                <rect
                  x="22.5"
                  y="40.6"
                  width="3"
                  height="3"
                  transform="rotate(45 24 42.1)"
                  fill="currentColor"
                  fillOpacity="0.52"
                />
              </svg>
              <span
                className="relative font-amiri text-[27px] font-semibold leading-none -mt-1"
                style={{ fontFeatureSettings: '"liga" 1, "calt" 1' }}
              >
                ف
              </span>
              <span
                className={`pointer-events-none absolute inset-0 rounded-md ring-1 ring-inset ${
                  isReels ? 'ring-[var(--reels-ink)]/35' : 'ring-[var(--gold-soft)]/35'
                }`}
              />
            </span>

            {!collapsed && (
              <div className="min-w-0">
                <h1
                  className={`font-amiri text-[17px] leading-tight font-bold truncate ${
                    isReels ? 'text-[var(--reels-gold-bright)]' : 'text-[var(--primary)]'
                  }`}
                >
                  {reciterProfile.name || 'القارئ فريد حسين'}
                </h1>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    isReels ? 'text-[var(--reels-ink)]/60' : 'text-[var(--ink-2)]'
                  }`}
                >
                  برواية حفص عن عاصم
                </p>
              </div>
            )}
          </div>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', hapticsEnabled);
                onToggleCollapse();
              }}
              aria-label={collapsed ? 'توسيع شريط التنقل' : 'طي شريط التنقل'}
              title={collapsed ? 'توسيع شريط التنقل' : 'طي شريط التنقل'}
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isReels
                  ? 'text-[var(--reels-ink)]/65 hover:text-[var(--reels-ink)] hover:bg-[var(--reels-ink)]/10'
                  : 'text-[var(--ink-2)] hover:text-[var(--primary)] hover:bg-[var(--primary-tint)]'
              }`}
            >
              {collapsed ? (
                <PanelRightOpen className="w-[18px] h-[18px]" />
              ) : (
                <PanelRightClose className="w-[18px] h-[18px]" />
              )}
            </button>
          )}
        </div>

        <div ref={navContainerRef} className="relative flex flex-col">
          <div
            ref={indicatorRef}
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 inset-x-0 rounded-md will-change-transform ${
              isReels ? 'nav-sanctuary-lens-reels' : 'nav-sanctuary-lens'
            }`}
            style={{
              opacity: indicatorReady ? 1 : 0,
            }}
          >
            <span
              className={`absolute top-2.5 bottom-2.5 start-[3px] w-[2.5px] rounded-full ${
                isReels ? 'bg-[var(--reels-gold-bright)]' : 'bg-[var(--gold-soft)]'
              }`}
            />
          </div>

          {!collapsed && (
            <p
              className={`px-3 mb-1.5 text-xs font-medium ${
                isReels ? 'text-[var(--reels-ink)]/65' : 'text-[var(--ink-2)]'
              }`}
            >
              الأقسام الرئيسية
            </p>
          )}

          <nav className="space-y-1" aria-label="الأقسام الرئيسية">
            {PRIMARY_ITEMS.map(({ to, label, shortcut, Icon, match }) => {
              const active = match(pathname);
              const showLiveEq = isPlaying && currentRecitation && to === '/';
              return (
                <NavLink
                  key={to}
                  ref={(el) => {
                    itemRefs.current[to] = el;
                  }}
                  to={to}
                  title={collapsed ? `${label} (${shortcut})` : shortcut}
                  onPointerEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  onClick={() => triggerHaptic('light', hapticsEnabled)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  className={linkClass(active)}
                >
                  <span
                    className={`relative shrink-0 nav-icon-3d ${
                      isReels
                        ? active
                          ? 'nav-icon-3d-active-reels'
                          : 'nav-icon-3d-reels'
                        : active
                          ? 'nav-icon-3d-active'
                          : ''
                    }`}
                  >
                    <Icon
                      className={`w-[16px] h-[16px] ${
                        active ? 'nav-icon-svg-3d-active' : 'nav-icon-svg-3d'
                      }`}
                      strokeWidth={active ? 2.3 : 1.9}
                    />
                    {showLiveEq && collapsed && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -end-2 flex items-end gap-[1.5px] h-[8px]"
                      >
                        <span
                          className={`w-[2px] rounded-full nav-eq-bar-1 ${
                            active
                              ? isReels
                                ? 'bg-[var(--reels-on-gold)]'
                                : 'bg-[var(--gold-soft)]'
                              : isReels
                                ? 'bg-[var(--reels-gold-soft)]'
                                : 'bg-[var(--gold)]'
                          }`}
                        />
                        <span
                          className={`w-[2px] rounded-full nav-eq-bar-2 ${
                            active
                              ? isReels
                                ? 'bg-[var(--reels-on-gold)]'
                                : 'bg-[var(--gold-soft)]'
                              : isReels
                                ? 'bg-[var(--reels-gold-soft)]'
                                : 'bg-[var(--gold)]'
                          }`}
                        />
                      </span>
                    )}
                  </span>

                  {!collapsed && (
                    <>
                      <span className="text-[13.5px] whitespace-nowrap truncate flex-1">
                        {label}
                      </span>
                      {showLiveEq && (
                        <span aria-hidden="true" className="flex items-end gap-[2px] h-[11px] shrink-0">
                          <span
                            className={`w-[2px] rounded-full nav-eq-bar-1 ${
                              active
                                ? isReels
                                  ? 'bg-[var(--reels-on-gold)]'
                                  : 'bg-[var(--gold-soft)]'
                                : isReels
                                  ? 'bg-[var(--reels-gold-soft)]'
                                  : 'bg-[var(--gold)]'
                            }`}
                          />
                          <span
                            className={`w-[2px] rounded-full nav-eq-bar-2 ${
                              active
                                ? isReels
                                  ? 'bg-[var(--reels-on-gold)]'
                                  : 'bg-[var(--gold-soft)]'
                                : isReels
                                  ? 'bg-[var(--reels-gold-soft)]'
                                  : 'bg-[var(--gold)]'
                            }`}
                          />
                          <span
                            className={`w-[2px] rounded-full nav-eq-bar-3 ${
                              active
                                ? isReels
                                  ? 'bg-[var(--reels-on-gold)]'
                                  : 'bg-[var(--gold-soft)]'
                                : isReels
                                  ? 'bg-[var(--reels-gold-soft)]'
                                  : 'bg-[var(--gold)]'
                            }`}
                          />
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="my-3.5 px-2 flex items-center gap-2" aria-hidden="true">
            <span className={`flex-1 h-px ${isReels ? 'bg-[var(--reels-ink)]/12' : 'bg-[var(--line)]'}`} />
            <span
              className={`w-1.5 h-1.5 rotate-45 shrink-0 ${
                isReels ? 'bg-[var(--reels-gold)]/55' : 'bg-[var(--gold)]/45'
              }`}
            />
            <span className={`flex-1 h-px ${isReels ? 'bg-[var(--reels-ink)]/12' : 'bg-[var(--line)]'}`} />
          </div>

          {!collapsed && (
            <p
              className={`px-3 mb-1.5 text-xs font-medium ${
                isReels ? 'text-[var(--reels-ink)]/65' : 'text-[var(--ink-2)]'
              }`}
            >
              المكتبات الإسلامية
            </p>
          )}

          <nav className="space-y-1" aria-label="المكتبات الإسلامية">
            {utilityItems.map(({ to, label, Icon, match }) => {
              const active = match(pathname);
              return (
                <NavLink
                  key={to}
                  ref={(el) => {
                    itemRefs.current[to] = el;
                  }}
                  to={to}
                  title={collapsed ? label : undefined}
                  onPointerEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  onClick={() => triggerHaptic('light', hapticsEnabled)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  className={linkClass(active)}
                >
                  <span
                    className={`relative shrink-0 nav-icon-3d ${
                      isReels
                        ? active
                          ? 'nav-icon-3d-active-reels'
                          : 'nav-icon-3d-reels'
                        : active
                          ? 'nav-icon-3d-active'
                          : ''
                    }`}
                  >
                    {to === '/books' ? (
                      <Icon className="w-[20px] h-[20px] nav-icon-svg-3d-active" />
                    ) : (
                      <Icon
                        className={`w-[16px] h-[16px] ${
                          active ? 'nav-icon-svg-3d-active' : 'nav-icon-svg-3d'
                        }`}
                        strokeWidth={active ? 2.3 : 1.9}
                      />
                    )}
                  </span>
                  {!collapsed && (
                    <span className="text-[13.5px] whitespace-nowrap truncate">{label}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div
        className={`pt-3.5 mt-3 border-t space-y-3 ${
          isReels ? 'border-[var(--reels-ink)]/10' : 'border-[var(--line)]'
        }`}
      >
        {currentRecitation && onTogglePlayPause && (
          collapsed ? (
            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'إيقاف التلاوة مؤقتًا' : 'استئناف التلاوة'}
              title={surahMeta ? `سورة ${surahMeta.name}` : currentRecitation.surahName}
              className={`w-full h-11 rounded-md flex items-center justify-center border transition-all cursor-pointer active:scale-95 ${
                isReels
                  ? 'bg-[var(--reels-gold)]/18 border-[var(--reels-gold)]/40 text-[var(--reels-gold-bright)]'
                  : 'bg-[var(--primary-tint)] border-[var(--line-strong)] text-[var(--primary)]'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          ) : (
            <div
              className={`flex items-center gap-2.5 p-2 rounded-md border ${
                isReels
                  ? 'bg-[var(--reels-ink)]/[0.06] border-[var(--reels-ink)]/12 text-[var(--reels-ink)]'
                  : 'bg-[var(--surface-2)]/75 border-[var(--line)] text-[var(--ink)]'
              }`}
            >
              <button
                type="button"
                onClick={onTogglePlayPause}
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-sm flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${
                  isReels
                    ? 'bg-[var(--reels-gold)] text-[var(--reels-on-gold)]'
                    : 'bg-[var(--primary)] text-[var(--on-primary)]'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => navigate('/now')}
                className="min-w-0 flex-1 text-start cursor-pointer"
              >
                <span className="block font-amiri text-[13px] font-bold leading-tight truncate">
                  سورة {surahMeta?.name || currentRecitation.surahName}
                </span>
                <span
                  className={`block text-xs truncate mt-0.5 ${
                    isReels ? 'text-[var(--reels-ink)]/60' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {isPlaying ? 'تُتلى الآن' : 'متوقفة مؤقتًا'}
                </span>
              </button>
            </div>
          )
        )}

        {user ? (
          <button
            type="button"
            onClick={onOpenLogout}
            title={collapsed ? user.displayName || 'حسابي' : undefined}
            className={`w-full min-h-[44px] ${
              collapsed ? 'px-0 justify-center' : 'px-2.5 gap-2.5'
            } py-2 rounded-md border flex items-center text-start transition-colors cursor-pointer ${
              isReels
                ? 'bg-[var(--reels-ink)]/[0.06] border-[var(--reels-ink)]/12 hover:border-[var(--reels-gold)]/55 text-[var(--reels-ink)]'
                : 'bg-[var(--surface-2)]/70 border-[var(--line)] hover:border-[var(--primary)] text-[var(--ink)]'
            }`}
          >
            {user.photoURL && !avatarError ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'صورة الحساب'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-7 h-7 rounded-full object-cover border border-[var(--line-strong)] shrink-0"
              />
            ) : (
              <span
                className={`w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                  isReels
                    ? 'bg-[var(--reels-gold)] text-[var(--reels-on-gold)]'
                    : 'bg-[var(--primary)] text-[var(--on-primary)]'
                }`}
              >
                {(user.displayName || user.email || 'م').charAt(0)}
              </span>
            )}
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold truncate">
                  {user.displayName || 'حسابي'}
                </span>
                <span
                  className={`block text-xs truncate ${
                    isReels ? 'text-[var(--reels-ink)]/60' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {user.email || 'متصل'}
                </span>
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            title={collapsed ? 'تسجيل الدخول' : undefined}
            className={`w-full min-h-[44px] ${
              collapsed ? 'px-0' : 'px-3.5'
            } py-2 rounded-md border flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98] ${
              isReels
                ? 'bg-[var(--reels-gold)]/15 text-[var(--reels-gold-bright)] border-[var(--reels-gold)]/40 hover:bg-[var(--reels-gold)] hover:text-[var(--reels-on-gold)]'
                : 'bg-[var(--primary-tint)] text-[var(--primary)] border-[var(--line-strong)] hover:bg-[var(--primary)] hover:text-[var(--on-primary)]'
            }`}
          >
            <LogIn className="w-4 h-4 shrink-0" />
            {!collapsed && <span>تسجيل الدخول</span>}
          </button>
        )}

        {!collapsed && (
          <div className="text-center space-y-0.5 pt-0.5">
            <p
              className={`font-signature text-[15px] ${
                isReels ? 'text-[var(--reels-gold-soft)]' : 'text-[var(--primary)]'
              }`}
            >
              {makerConfig.makerTitle || 'بقلم إسلام رمضان'}
            </p>
            <p className={`text-xs ${isReels ? 'text-[var(--reels-ink)]/45' : 'text-[var(--ink-2)]'}`}>
              {makerConfig.copyrightText}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
