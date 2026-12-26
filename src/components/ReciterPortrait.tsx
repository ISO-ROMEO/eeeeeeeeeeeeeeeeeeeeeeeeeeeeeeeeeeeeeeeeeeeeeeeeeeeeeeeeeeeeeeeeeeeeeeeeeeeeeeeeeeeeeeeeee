import React, { useEffect, useState } from 'react';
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
 * the surrounding surface token via a bottom fade scrim and safe cutout fallback.
 */
export const ReciterPortrait: React.FC<ReciterPortraitProps> = ({
  avatarUrl,
  src: srcProp,
  name,
  alt,
  size,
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

  useEffect(() => {
    setRemoteFailed(false);
  }, [effectiveUrl]);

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
