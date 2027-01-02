import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AppMakerConfig, ReciterProfile } from '../types';

export interface SplashScreenProps {
  onDismiss: () => void;
  makerConfig: AppMakerConfig;
  reciterProfile?: ReciterProfile;
  isRepeatVisit?: boolean;
  isPreview?: boolean;
}

const MAX_SPLASH_MS = 900;

/**
 * Code-drawn Mihrab & Lamp splash screen (B8).
 * - Never exceeds 900ms.
 * - Uses zero raster images and zero blocking fetches.
 * - Shows dedication, reciter name, and maker signature using active theme tokens.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDismiss,
  makerConfig,
  reciterProfile,
  isPreview = false,
}) => {
  const [exiting, setExiting] = useState(false);
  const exitedRef = useRef(false);

  const dedicationEnabled =
    makerConfig.dedicationEnabled !== false &&
    Boolean((makerConfig.dedicationText || '').trim());
  const dedicationText = (makerConfig.dedicationText || 'على روح خال القارئ').trim();
  const makerTitle = makerConfig.makerTitle || 'بقلم إسلام رمضان';
  const reciterName = reciterProfile?.name || 'القارئ فريد حسين';
  const reciterSubtitle =
    makerConfig.introCreditSubtext || 'تلاوات خاشعة برواية حفص عن عاصم';

  const handleExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 180);
  }, [onDismiss]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duration = isPreview ? 1800 : prefersReduced ? 350 : MAX_SPLASH_MS;
    const timer = window.setTimeout(handleExit, duration);
    return () => window.clearTimeout(timer);
  }, [handleExit, isPreview]);

  return (
    <div
      onClick={handleExit}
      className={`fixed inset-0 z-layer-splash flex flex-col items-center justify-between px-6 py-10 bg-[var(--canvas)] text-[var(--ink)] transition-opacity duration-200 cursor-pointer select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="region"
      aria-label="افتتاحية تطبيق القارئ فريد حسين"
    >
      <div className="pt-[max(0.5rem,var(--safe-top))] text-center">
        <p className="font-quran text-lg text-[var(--primary)]">
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </p>
      </div>

      <div className="flex flex-col items-center text-center gap-5 max-w-sm">
        {/* Code-drawn Mihrab + Lamp SVG with soft steady radial glow */}
        <div
          className="relative w-28 h-28 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--light) 34%, transparent) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 120 120"
            className="w-24 h-24 text-[var(--primary)]"
            fill="none"
          >
            <path
              d="M22 104V52C22 34 42 24 60 12C78 24 98 34 98 52V104Z"
              fill="var(--surface)"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M60 22V44"
              stroke="var(--light)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M49 45H71"
              stroke="var(--light)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M52 47C52 56 42 60 42 71C42 81 49.5 88 60 88C70.5 88 78 81 78 71C78 60 68 56 68 47"
              stroke="var(--light)"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="color-mix(in srgb, var(--light) 22%, transparent)"
            />
            <path
              d="M52 70V74M56 66V78M60 62V82M64 66V78M68 70V74"
              stroke="var(--light-ink)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M16 105H104"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-signature text-3xl text-[var(--ink)]">{reciterName}</h1>
          <p className="text-sm text-[var(--ink-2)]">{reciterSubtitle}</p>
        </div>

        {dedicationEnabled && (
          <div className="pt-2 border-t border-[var(--line)] w-full max-w-[240px] space-y-1">
            <p className="text-xs text-[var(--light-ink)]">صدقةٌ جارية</p>
            <p className="text-sm font-medium text-[var(--ink)]">{dedicationText}</p>
          </div>
        )}
      </div>

      <footer className="pb-[max(0.5rem,var(--safe-bottom))] text-center space-y-1">
        <p className="font-signature text-base text-[var(--primary)]">{makerTitle}</p>
        {makerConfig.copyrightText && (
          <p className="text-xs text-[var(--ink-2)]">{makerConfig.copyrightText}</p>
        )}
      </footer>
    </div>
  );
};
