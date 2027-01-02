import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import {
  HomeIcon,
  IbadaIcon,
  LibraryIcon,
  MishkatIcon,
  PrayerIcon,
  QuranIcon,
} from '../../icons';
import { triggerHaptic } from '../../platform';
import { prefetchRoute } from '../../utils/routePrefetch';

export interface BottomNavProps {
  hapticsEnabled?: boolean;
  isPlaying?: boolean;
  hasActiveTrack?: boolean;
}

export const PRIMARY_NAV_ROUTES = [
  {
    to: '/',
    label: 'الرئيسية',
    Icon: HomeIcon,
    match: (path: string) => path === '/' || path === '/now',
  },
  {
    to: '/quran',
    label: 'المصحف',
    Icon: QuranIcon,
    match: (path: string) => path.startsWith('/quran') || path.startsWith('/read'),
  },
  {
    to: '/reels',
    label: 'مِشكاة',
    Icon: MishkatIcon,
    match: (path: string) => path.startsWith('/reels'),
  },
  {
    to: '/prayer',
    label: 'المواقيت',
    Icon: PrayerIcon,
    match: (path: string) => path.startsWith('/prayer'),
  },
  {
    to: '/azkar',
    label: 'الأذكار',
    Icon: IbadaIcon,
    match: (path: string) => path.startsWith('/azkar'),
  },
  {
    to: '/more',
    label: 'المزيد',
    Icon: LibraryIcon,
    match: (path: string) => path === '/more' || path.startsWith('/more/'),
  },
] as const;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  hapticsEnabled = true,
  isPlaying = false,
  hasActiveTrack = false,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isReels = pathname.startsWith('/reels');

  const activeIndex = useMemo(() => {
    return PRIMARY_NAV_ROUTES.findIndex((r) => r.match(pathname));
  }, [pathname]);

  const navRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const [ready, setReady] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const [isCompactDock, setIsCompactDock] = useState(false);

  // Spring physics state (strictly physical left:0 coords to survive Tailwind v4 RTL flipping)
  const targetRef = useRef({ x: 0, w: 0 });
  const currentRef = useRef({ x: 0, w: 0 });
  const velRef = useRef({ x: 0, w: 0 });
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const measuredRef = useRef(false);

  // Drag / thumb-scrubbing state
  const pointerStateRef = useRef<{
    id: number | null;
    startX: number;
    dragging: boolean;
    lastTabIdx: number;
  }>({
    id: null,
    startX: 0,
    dragging: false,
    lastTabIdx: activeIndex,
  });
  const suppressClickRef = useRef(false);

  const visualActiveIndex = scrubIndex !== null ? scrubIndex : activeIndex;

  const paintLens = useCallback((x: number, w: number, stretch = 0) => {
    const el = lensRef.current;
    if (!el || w <= 0) return;
    const scaleX = 1 + Math.min(0.085, Math.abs(stretch));
    const scaleY = 1 - Math.min(0.045, Math.abs(stretch) * 0.48);
    el.style.width = `${w}px`;
    el.style.transform = `translate3d(${x}px, 0, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
  }, []);

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startSpring = useCallback(() => {
    if (prefersReducedMotion()) {
      stopAnim();
      currentRef.current.x = targetRef.current.x;
      currentRef.current.w = targetRef.current.w;
      velRef.current.x = 0;
      velRef.current.w = 0;
      paintLens(targetRef.current.x, targetRef.current.w, 0);
      return;
    }

    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();

    const stiffness = 360;
    const damping = 30;
    const mass = 0.85;

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const dx = currentRef.current.x - targetRef.current.x;
      const dw = currentRef.current.w - targetRef.current.w;

      velRef.current.x += ((-stiffness * dx - damping * velRef.current.x) / mass) * dt;
      velRef.current.w += ((-stiffness * dw - damping * velRef.current.w) / mass) * dt;

      currentRef.current.x += velRef.current.x * dt;
      currentRef.current.w += velRef.current.w * dt;

      const speedStretch = Math.min(0.08, Math.abs(velRef.current.x) * 0.00012);
      paintLens(currentRef.current.x, currentRef.current.w, speedStretch);

      const settled =
        Math.abs(currentRef.current.x - targetRef.current.x) < 0.15 &&
        Math.abs(currentRef.current.w - targetRef.current.w) < 0.15 &&
        Math.abs(velRef.current.x) < 0.8;

      if (settled) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.w = targetRef.current.w;
        velRef.current.x = 0;
        velRef.current.w = 0;
        paintLens(targetRef.current.x, targetRef.current.w, 0);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [paintLens, stopAnim]);

  const measureTabBounds = useCallback((idx: number) => {
    const trackEl = trackRef.current;
    const tabEl = tabRefs.current[idx];
    if (!trackEl || !tabEl) return null;
    const trackRect = trackEl.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    if (trackRect.width <= 0 || tabRect.width <= 0) return null;
    return {
      x: tabRect.left - trackRect.left,
      w: tabRect.width,
    };
  }, []);

  const syncToIndex = useCallback(
    (idx: number, snap: boolean) => {
      const bounds = measureTabBounds(idx);
      if (!bounds) return;
      targetRef.current = bounds;
      if (snap || !measuredRef.current) {
        stopAnim();
        measuredRef.current = true;
        currentRef.current = { ...bounds };
        velRef.current = { x: 0, w: 0 };
        paintLens(bounds.x, bounds.w, 0);
        setReady(true);
      } else {
        setReady(true);
        startSpring();
      }
    },
    [measureTabBounds, paintLens, startSpring, stopAnim]
  );

  useEffect(() => {
    const sheenEl = sheenRef.current;
    if (!sheenEl) return;
    if (hoveredIndex === null || hoveredIndex === visualActiveIndex || scrubIndex !== null) {
      sheenEl.style.opacity = '0';
      return;
    }
    const bounds = measureTabBounds(hoveredIndex);
    if (!bounds) return;
    sheenEl.style.width = `${bounds.w}px`;
    sheenEl.style.transform = `translate3d(${bounds.x}px, 0, 0)`;
    sheenEl.style.opacity = '1';
  }, [hoveredIndex, measureTabBounds, scrubIndex, visualActiveIndex]);

  useLayoutEffect(() => {
    if (activeIndex < 0) return;
    syncToIndex(activeIndex, !measuredRef.current);
  }, [activeIndex, syncToIndex]);

  const activeIndexRef = useRef(activeIndex);
  const scrubIndexRef = useRef(scrubIndex);
  activeIndexRef.current = activeIndex;
  scrubIndexRef.current = scrubIndex;

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;

    const updateWidthState = () => {
      const w = trackEl.getBoundingClientRect().width;
      if (w > 0) setIsCompactDock(w < 340);
    };
    updateWidthState();

    const ro = new ResizeObserver(() => {
      updateWidthState();
      const idx = scrubIndexRef.current !== null ? scrubIndexRef.current : activeIndexRef.current;
      syncToIndex(idx, true);
    });
    ro.observe(trackEl);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) {
            const idx = scrubIndexRef.current !== null ? scrubIndexRef.current : activeIndexRef.current;
            syncToIndex(idx, true);
          }
        })
        .catch((err) => {
          console.warn('[BottomNav] document.fonts.ready failed:', err);
        });
    }

    return () => {
      cancelled = true;
      ro.disconnect();
      stopAnim();
    };
  }, [stopAnim, syncToIndex]);

  const findTabIndexAtClientX = useCallback((clientX: number): number => {
    let closestIdx = 0;
    let minDist = Number.POSITIVE_INFINITY;
    tabRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(clientX - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    return closestIdx;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStateRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      dragging: false,
      lastTabIdx: activeIndex,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStateRef.current;
    if (st.id !== e.pointerId) return;

    const dist = Math.abs(e.clientX - st.startX);
    if (!st.dragging && dist > 10) {
      st.dragging = true;
      suppressClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (!st.dragging) return;

    const idx = findTabIndexAtClientX(e.clientX);
    if (idx !== st.lastTabIdx) {
      st.lastTabIdx = idx;
      setScrubIndex(idx);
      syncToIndex(idx, false);
      triggerHaptic('light', hapticsEnabled);
    }
  };

  const finishScrub = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const st = pointerStateRef.current;
    if (st.id !== e.pointerId) return;

    const wasDragging = st.dragging;
    const targetIdx = st.lastTabIdx;

    pointerStateRef.current = {
      id: null,
      startX: 0,
      dragging: false,
      lastTabIdx: activeIndex,
    };

    if (!wasDragging) return;

    setScrubIndex(null);
    if (!cancelled && targetIdx !== activeIndex) {
      navigate(PRIMARY_NAV_ROUTES[targetIdx].to);
      triggerHaptic('medium', hapticsEnabled);
    } else {
      syncToIndex(activeIndex, false);
    }

    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  const isScrubbing = scrubIndex !== null;

  return (
    <div className="responsive-bottom-nav hide-when-keyboard lg:hidden pointer-events-none fixed bottom-0 inset-x-0 z-30 px-2.5 sm:px-6 pb-[var(--nav-pad-bottom)]">
      <nav
        ref={navRef}
        aria-label="التنقل الرئيسي"
        data-reels={isReels ? 'true' : undefined}
        data-scrubbing={isScrubbing ? 'true' : undefined}
        className={`pointer-events-auto relative mx-auto w-full max-w-[460px] sm:max-w-[700px] ${
          isCompactDock ? 'h-[54px]' : 'h-[66px] sm:h-[64px]'
        } rounded-lg sm:rounded-lg select-none transition-colors duration-300 ${
          isReels ? 'nav-sanctuary-dock-reels' : 'nav-sanctuary-dock'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 inset-x-6 h-px rounded-full ${
            isReels
              ? 'bg-gradient-to-r from-transparent via-[var(--reels-gold-soft)]/55 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[var(--gold-soft)]/60 to-transparent'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 inset-x-10 h-px rounded-full ${
            isReels
              ? 'bg-gradient-to-r from-transparent via-[var(--reels-gold)]/30 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[var(--gold)]/28 to-transparent'
          }`}
        />

        <span
          aria-hidden="true"
          className={`hidden sm:block pointer-events-none absolute top-1/2 start-2.5 -translate-y-1/2 w-1.5 h-1.5 rotate-45 ${
            isReels ? 'bg-[var(--reels-gold)]/60' : 'bg-[var(--gold)]/55'
          }`}
        />
        <span
          aria-hidden="true"
          className={`hidden sm:block pointer-events-none absolute top-1/2 end-2.5 -translate-y-1/2 w-1.5 h-1.5 rotate-45 ${
            isReels ? 'bg-[var(--reels-gold)]/60' : 'bg-[var(--gold)]/55'
          }`}
        />

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishScrub(e, false)}
          onPointerCancel={(e) => finishScrub(e, true)}
          onPointerLeave={() => setHoveredIndex(null)}
          className="relative h-full p-[5px] sm:px-5 sm:py-[6px] touch-pan-y"
        >
          <div dir="ltr" aria-hidden="true" className="pointer-events-none absolute inset-y-[5px] sm:inset-y-[6px] inset-x-0 z-0">
            <div
              ref={sheenRef}
              className={`absolute top-0 bottom-0 rounded-lg sm:rounded-lg transition-opacity duration-200 ${
                isReels ? 'bg-[var(--reels-ink)]/[0.07]' : 'bg-[var(--primary-tint)]'
              }`}
              style={{
                left: 0,
                right: 'auto',
                opacity: 0,
              }}
            />

            <div
              ref={lensRef}
              className={`absolute top-0 bottom-0 rounded-lg sm:rounded-lg will-change-transform origin-center ${
                isReels ? 'nav-sanctuary-lens-reels' : 'nav-sanctuary-lens'
              } ${isScrubbing ? 'nav-sanctuary-lens-lifting' : ''}`}
              style={{
                left: 0,
                right: 'auto',
                opacity: ready && visualActiveIndex >= 0 ? 1 : 0,
                transition: 'opacity 180ms ease, box-shadow 220ms ease',
              }}
            >
              <span
                className={`absolute top-0 inset-x-2.5 sm:inset-x-4 h-[1.5px] rounded-full ${
                  isReels
                    ? 'bg-gradient-to-r from-transparent via-[var(--reels-gold-bright)] to-transparent'
                    : 'bg-gradient-to-r from-transparent via-[var(--gold-soft)] to-transparent'
                }`}
              />
              <span
                className={`absolute top-[2.5px] inset-x-0 mx-auto w-[3px] h-[3px] rotate-45 opacity-85 ${
                  isReels ? 'bg-[var(--reels-on-gold)]' : 'bg-[var(--gold-soft)]'
                }`}
              />
              <span
                className={`absolute bottom-[3px] inset-x-0 mx-auto w-[3.5px] h-[3.5px] rotate-45 ${
                  isReels ? 'bg-[var(--reels-gold-soft)]' : 'bg-[var(--gold-soft)]'
                }`}
              />
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-6 h-full items-stretch">
            {PRIMARY_NAV_ROUTES.map(({ to, label, Icon }, idx) => {
              const isActive = idx === visualActiveIndex;
              const showLiveEq = isPlaying && hasActiveTrack && to === '/';

              return (
                <NavLink
                  key={to}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  to={to}
                  draggable={false}
                  onPointerEnter={() => {
                    setHoveredIndex(idx);
                    prefetchRoute(to);
                  }}
                  onTouchStart={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  onClick={(e) => {
                    if (suppressClickRef.current) {
                      e.preventDefault();
                      return;
                    }
                    triggerHaptic('light', hapticsEnabled);
                  }}
                  aria-current={idx === activeIndex ? 'page' : undefined}
                  aria-label={label}
                  title={isCompactDock ? label : undefined}
                  className={`group relative min-w-0 min-h-[44px] h-full overflow-hidden flex flex-col sm:flex-row items-center justify-center gap-[3px] sm:gap-2 px-0.5 sm:px-2 rounded-lg sm:rounded-lg transition-transform duration-150 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
                    isActive && !ready
                      ? isReels
                        ? 'nav-sanctuary-lens-reels'
                        : 'nav-tab-active-fallback'
                      : ''
                  } ${
                    isReels
                      ? 'focus-visible:outline-[var(--reels-gold-soft)]'
                      : 'focus-visible:outline-[var(--primary)]'
                  }`}
                >
                  <span
                    className={`relative shrink-0 nav-icon-3d ${
                      isReels
                        ? isActive
                          ? 'nav-icon-3d-active-reels'
                          : 'nav-icon-3d-reels'
                        : isActive
                          ? 'nav-icon-3d-active'
                          : ''
                    }`}
                  >
                    <Icon
                      size={18}
                      active={isActive}
                      className={`transition-all duration-200 ${
                        isActive
                          ? isReels
                            ? 'text-[var(--reels-on-gold)] nav-icon-svg-3d-active'
                            : 'text-[var(--nav-active-ink)] nav-icon-svg-3d-active'
                          : isReels
                            ? 'text-[var(--reels-ink)]/90 nav-icon-svg-3d group-hover:text-[var(--reels-ink)]'
                            : 'text-[var(--ink)]/85 nav-icon-svg-3d group-hover:text-[var(--primary)]'
                      }`}
                    />

                    {showLiveEq && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -end-2.5 flex items-end gap-[1.5px] h-[9px]"
                      >
                        <span
                          className={`w-[2px] rounded-full nav-eq-bar-1 ${
                            isActive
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
                            isActive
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
                            isActive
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

                  {!isCompactDock && (
                    <span
                      className={`text-xs sm:text-[13px] leading-none whitespace-nowrap overflow-hidden text-ellipsis tracking-[-0.01em] transition-all duration-200 max-w-full ${
                        isActive
                          ? isReels
                            ? 'text-[var(--reels-on-gold)] font-semibold -translate-y-[0.5px] sm:translate-y-0'
                            : 'text-[var(--nav-active-ink)] font-semibold -translate-y-[0.5px] sm:translate-y-0'
                          : isReels
                            ? 'text-[var(--reels-ink)]/85 font-medium group-hover:text-[var(--reels-ink)]'
                            : 'text-[var(--ink-2)] font-medium group-hover:text-[var(--ink)]'
                      }`}
                    >
                      {label}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
};
