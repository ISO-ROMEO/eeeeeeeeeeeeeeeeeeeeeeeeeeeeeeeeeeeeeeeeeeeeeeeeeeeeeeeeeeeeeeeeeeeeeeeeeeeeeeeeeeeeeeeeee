import React, { useEffect, useRef, useState } from 'react';
import reciterPortraitCutout from '../assets/images/reciter_portrait_cutout.webp';
import reciterPortrait3dHero from '../assets/images/reciter_portrait_3d_fair_1798430218741.webp';

export interface ReciterPortraitProps {
  /** Preferred avatar URL (alias: `src`) */
  avatarUrl?: string;
  /** Alternative avatar URL prop used by ReciterImageEditor */
  src?: string;
  /** Accessible reciter name (alias: `alt`) */
  name?: string;
  /** Alternative accessible name prop used by ReciterImageEditor */
  alt?: string;
  /** Preset layout sizing for framed preview surfaces */
  size?: 'hero' | 'avatar';
  /** Enables interactive living 3D sculpted tilt stage (defaults to true for hero) */
  enable3d?: boolean;
  /** Optional wrapper classes for the 3D stage container */
  stageClassName?: string;
  /** Optional sizing classes for the arched 3D portrait frame */
  frameClassName?: string;
  /** Enables bottom fade scrim automatically (when scrimClassName is omitted) */
  fadeToSurface?: boolean;
  /** Surrounding token used by the automatic bottom fade scrim */
  fadeTarget?: 'surface' | 'canvas';
  /** Percentage focal point for object-position */
  focalPoint?: { x: number; y: number };
  /** Wrapper/image override classes for preview surfaces */
  className?: string;
  /** Tailwind size constraints for the portrait image */
  imgClassName?: string;
  /** Tailwind gradient bottom scrim class (matches surrounding surface/canvas token) */
  scrimClassName?: string;
  /** Additional classes applied to the inner fade scrim */
  scrimHeightClassName?: string;
  /** Eager loading by default for hero surfaces */
  loading?: 'eager' | 'lazy';
  /** Marks this portrait instance as the continuity landing target for SplashScreen */
  isSplashTarget?: boolean;
}

const isRemoteOrDataUrl = (url?: string): boolean =>
  Boolean(url && /^(https?:\/\/|data:image\/|blob:)/i.test(url));

const LIVE_MOTES = [
  { id: 'p1', start: '14%', top: '28%', size: 4, dur: '5.8s', delay: '0s', x: '-8px' },
  { id: 'p2', start: '82%', top: '22%', size: 3.5, dur: '6.6s', delay: '1.1s', x: '8px' },
  { id: 'p3', start: '22%', top: '64%', size: 3, dur: '7.1s', delay: '0.6s', x: '-6px' },
  { id: 'p4', start: '78%', top: '58%', size: 4.5, dur: '6.2s', delay: '1.7s', x: '7px' },
  { id: 'p5', start: '50%', top: '12%', size: 3, dur: '7.4s', delay: '0.9s', x: '5px' },
] as const;

/**
 * High-resolution living 3D reciter portrait component with:
 * - Sculptural 8K 3D studio portrait inside an arched gilded mihrab bezel
 * - Continuous subtle breathing & living 3D parallax sway
 * - Smooth pointer, touch-drag, and passive gyroscope tilt depth
 * - Dynamic specular light sweep & floating golden bokeh motes
 * - Safe fallback to custom uploaded avatarUrl or transparent cutout
 */
export const ReciterPortrait: React.FC<ReciterPortraitProps> = ({
  avatarUrl,
  src: srcProp,
  name,
  alt,
  size,
  enable3d,
  stageClassName,
  frameClassName,
  fadeToSurface = false,
  fadeTarget = 'surface',
  focalPoint,
  isSplashTarget = false,
  className,
  imgClassName = 'w-64 sm:w-72 h-auto max-h-68 sm:max-h-72 object-contain object-bottom select-none',
  scrimClassName,
  scrimHeightClassName = 'h-24',
  loading = 'eager',
}) => {
  const effectiveUrl = avatarUrl ?? srcProp;
  const effectiveName = name ?? alt ?? 'القارئ فريد حسين';
  const [remoteFailed, setRemoteFailed] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 35, active: false });
  const [reducedMotion, setReducedMotion] = useState(false);

  const is3d = enable3d ?? size === 'hero';

  useEffect(() => {
    setRemoteFailed(false);
  }, [effectiveUrl]);

  useEffect(() => {
    if (!is3d || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [is3d]);

  // Passive device tilt parallax on mobile/tablet (never prompts permissions unsolicited)
  useEffect(() => {
    if (!is3d || reducedMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }
    let rafId = 0;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const clampedG = Math.max(-22, Math.min(22, e.gamma || 0));
        const clampedB = Math.max(-18, Math.min(18, (e.beta || 45) - 45));
        setTilt((prev) =>
          prev.active
            ? prev
            : {
                rx: (-clampedB / 18) * 7,
                ry: (clampedG / 22) * 8,
                px: Math.round(50 + (clampedG / 22) * 28),
                py: Math.round(40 + (clampedB / 18) * 22),
                active: false,
              }
        );
      });
    };
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [is3d, reducedMotion]);

  const useCustom = isRemoteOrDataUrl(effectiveUrl) && !remoteFailed;
  const resolvedCutoutSrc = useCustom && effectiveUrl ? effectiveUrl : reciterPortraitCutout;
  const resolved3dSrc = useCustom && effectiveUrl ? effectiveUrl : reciterPortrait3dHero;

  const computedImgClassName =
    size === 'hero'
      ? `block w-full h-full object-contain object-bottom select-none ${className ?? ''}`
      : className
        ? `${imgClassName} ${className}`
        : imgClassName;

  const resolvedScrim =
    scrimClassName ??
    (fadeToSurface
      ? fadeTarget === 'canvas'
        ? 'from-[var(--canvas)] via-[var(--canvas)]/75 to-transparent'
        : 'from-[var(--surface)] via-[var(--surface)]/80 to-transparent'
      : undefined);

  const objectPosition = focalPoint
    ? `${Math.max(0, Math.min(100, focalPoint.x))}% ${Math.max(0, Math.min(100, focalPoint.y))}%`
    : '50% 18%';

  const updateTiltFromPoint = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setTilt({
      rx: (0.5 - ny) * 14,
      ry: (nx - 0.5) * 16,
      px: Math.round(nx * 100),
      py: Math.round(ny * 100),
      active: true,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!is3d || reducedMotion) return;
    if (e.pointerType === 'touch' && e.buttons === 0) return;
    updateTiltFromPoint(e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!is3d || reducedMotion) return;
    updateTiltFromPoint(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  if (is3d) {
    return (
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        onPointerLeave={handlePointerLeave}
        className={`portrait-3d-stage relative inline-flex items-end justify-center select-none touch-pan-y ${
          stageClassName ?? ''
        }`}
      >
        <div
          data-live={!reducedMotion ? 'true' : 'false'}
          data-tilting={tilt.active ? 'true' : 'false'}
          className="portrait-3d-card relative inline-flex items-end justify-center pb-2 pt-3 px-2"
          style={
            reducedMotion || !tilt.active
              ? undefined
              : {
                  transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                }
          }
        >
          {/* Backplane luminous theme-reactive aura */}
          <div
            aria-hidden="true"
            className="portrait-3d-halo pointer-events-none absolute -top-2 inset-x-2 bottom-2 rounded-t-full opacity-90 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--gold) 42%, transparent) 0%, color-mix(in srgb, var(--primary) 26%, transparent) 54%, transparent 78%)',
            }}
          />

          {/* Grounded floating contact shadow */}
          <div
            aria-hidden="true"
            className="portrait-3d-shadow pointer-events-none absolute bottom-0 inset-x-0 mx-auto w-[74%] h-6 rounded-full"
          />

          {/* Elevated Living 3D Portrait Frame */}
          <div className="portrait-3d-figure relative z-layer-portrait flex items-end justify-center">
            <div
              data-splash-portrait-target={isSplashTarget || size === 'hero' ? 'true' : undefined}
              className={`portrait-3d-hero-frame relative overflow-hidden bg-[var(--surface-2)] dark:bg-[var(--sanctuary-bg-end)] max-w-full aspect-[3/4] ${
                frameClassName ?? 'w-52 sm:w-60 md:w-[252px] max-h-[320px]'
              }`}
            >
              <img
                src={resolved3dSrc}
                alt={effectiveName}
                loading={loading}
                decoding="async"
                referrerPolicy="no-referrer"
                style={{ objectPosition }}
                onError={() => {
                  if (useCustom) setRemoteFailed(true);
                }}
                className="w-full h-full object-cover select-none transition-transform duration-500 scale-[1.03]"
              />

              {/* Subtle sweeping golden light reflection */}
              {!reducedMotion && (
                <div
                  aria-hidden="true"
                  className="portrait-3d-sweep pointer-events-none absolute inset-y-0 w-1/2"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255, 245, 210, 0.32) 50%, transparent 100%)',
                  }}
                />
              )}

              {/* Delicate bottom harmony scrim inside frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[var(--sanctuary-bg-end)]/55 via-transparent to-transparent"
              />
            </div>
          </div>

          {/* Floating 3D foreground light motes */}
          {!reducedMotion &&
            LIVE_MOTES.map((m) => (
              <span
                key={m.id}
                aria-hidden="true"
                className="portrait-3d-mote pointer-events-none absolute rounded-full"
                style={
                  {
                    insetInlineStart: m.start,
                    top: m.top,
                    width: `${m.size}px`,
                    height: `${m.size}px`,
                    background: 'var(--gold-soft)',
                    boxShadow: '0 0 10px color-mix(in srgb, var(--gold) 85%, transparent)',
                    '--pmote-dur': m.dur,
                    '--pmote-delay': m.delay,
                    '--pmote-x': m.x,
                  } as React.CSSProperties
                }
              />
            ))}

          {/* Interactive specular rim sheen tracking cursor / touch */}
          <div
            aria-hidden="true"
            className="portrait-3d-sheen pointer-events-none absolute inset-0 rounded-t-full"
            style={{
              opacity: tilt.active ? 0.56 : 0.14,
              background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, color-mix(in srgb, var(--gold-soft) 48%, transparent) 0%, transparent 56%)`,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <img
        data-splash-portrait-target={isSplashTarget ? 'true' : undefined}
        src={resolvedCutoutSrc}
        alt={effectiveName}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        style={focalPoint ? { objectPosition } : undefined}
        onError={() => {
          if (useCustom) setRemoteFailed(true);
        }}
        className={`relative z-layer-portrait ${computedImgClassName} ${
          useCustom ? 'portrait-dissolve-bottom' : ''
        }`}
      />
      {resolvedScrim && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 ${scrimHeightClassName} z-layer-scrim bg-gradient-to-t ${resolvedScrim}`}
        />
      )}
    </>
  );
};
