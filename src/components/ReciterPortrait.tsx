import React, { useEffect, useRef, useState } from 'react';
import reciterPortraitCutout from '../assets/images/reciter_portrait_cutout.webp';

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
  /** Enables interactive 3D sculpted tilt stage (defaults to true for hero) */
  enable3d?: boolean;
  /** Optional wrapper classes for the 3D stage container */
  stageClassName?: string;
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
}

const isRemoteOrDataUrl = (url?: string): boolean =>
  Boolean(url && /^(https?:\/\/|data:image\/|blob:)/i.test(url));

/**
 * Single source of truth for displaying the reciter portrait harmonized with
 * the surrounding surface token via a bottom fade scrim, safe cutout fallback,
 * and optional interactive 3D sanctuary stage.
 */
export const ReciterPortrait: React.FC<ReciterPortraitProps> = ({
  avatarUrl,
  src: srcProp,
  name,
  alt,
  size,
  enable3d,
  stageClassName,
  fadeToSurface = false,
  fadeTarget = 'surface',
  focalPoint,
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

  const useCustom = isRemoteOrDataUrl(effectiveUrl) && !remoteFailed;
  const resolvedSrc = useCustom && effectiveUrl ? effectiveUrl : reciterPortraitCutout;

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
    : undefined;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!is3d || reducedMotion || e.pointerType === 'touch') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const cx = clamp(nx);
    const cy = clamp(ny);
    setTilt({
      rx: (0.5 - cy) * 14,
      ry: (cx - 0.5) * 16,
      px: Math.round(cx * 100),
      py: Math.round(cy * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  if (is3d) {
    return (
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`portrait-3d-stage relative inline-flex items-end justify-center select-none ${
          stageClassName ?? ''
        }`}
      >
        <div
          data-tilting={tilt.active ? 'true' : 'false'}
          className="portrait-3d-card relative inline-flex items-end justify-center"
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                }
          }
        >
          {/* Backplane luminous aura */}
          <div
            aria-hidden="true"
            className="portrait-3d-halo pointer-events-none absolute -top-2 inset-x-3 bottom-6 rounded-t-full opacity-90 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--gold) 36%, transparent) 0%, color-mix(in srgb, var(--primary) 26%, transparent) 52%, transparent 78%)',
            }}
          />

          {/* Recessed arched Mihrab inner depth plane */}
          <div
            aria-hidden="true"
            className="portrait-3d-arch pointer-events-none absolute bottom-0 inset-x-2 top-5 rounded-t-full border-t border-x"
            style={{
              borderColor: 'color-mix(in srgb, var(--gold) 44%, transparent)',
              background:
                'linear-gradient(180deg, color-mix(in srgb, var(--gold) 15%, transparent) 0%, color-mix(in srgb, var(--primary) 12%, transparent) 48%, transparent 100%)',
            }}
          >
            <div
              className="absolute inset-x-2.5 top-2.5 bottom-4 rounded-t-full border-t border-x"
              style={{
                borderColor: 'color-mix(in srgb, var(--gold-soft) 32%, transparent)',
              }}
            />
          </div>

          {/* Grounded floating contact shadow */}
          <div
            aria-hidden="true"
            className="portrait-3d-shadow pointer-events-none absolute bottom-1 inset-x-0 mx-auto w-[72%] h-7 rounded-full"
          />

          {/* Elevated foreground cutout */}
          <div className="portrait-3d-figure relative z-layer-portrait flex items-end justify-center">
            <img
              src={resolvedSrc}
              alt={effectiveName}
              loading={loading}
              decoding="async"
              referrerPolicy="no-referrer"
              style={objectPosition ? { objectPosition } : undefined}
              onError={() => {
                if (useCustom) setRemoteFailed(true);
              }}
              className={`portrait-3d-rim ${computedImgClassName} ${
                useCustom ? 'portrait-dissolve-bottom' : ''
              }`}
            />
          </div>

          {/* Interactive specular rim sheen tracking cursor */}
          <div
            aria-hidden="true"
            className="portrait-3d-sheen pointer-events-none absolute inset-0 rounded-t-full"
            style={{
              opacity: tilt.active ? 0.65 : 0.16,
              background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, color-mix(in srgb, var(--gold-soft) 44%, transparent) 0%, transparent 56%)`,
            }}
          />

          {resolvedScrim && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 ${scrimHeightClassName} z-layer-scrim bg-gradient-to-t ${resolvedScrim}`}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <img
        src={resolvedSrc}
        alt={effectiveName}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        style={objectPosition ? { objectPosition } : undefined}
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
