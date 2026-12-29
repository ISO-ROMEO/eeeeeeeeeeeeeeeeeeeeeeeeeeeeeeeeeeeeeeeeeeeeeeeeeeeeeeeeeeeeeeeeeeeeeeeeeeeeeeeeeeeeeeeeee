import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppMakerConfig, ReciterProfile } from '../types';
import { MakerSignature } from '../brand';
import reciterPortrait3dHero from '../assets/images/reciter_portrait_3d_fair_1798430218741.webp';
import splashCinemaMihrab from '../assets/images/splash_cinema_mihrab_1798233261693.webp';
import { getThemeAppIcon, useActiveResolvedTheme } from '../utils/dynamicAppIcon';

export interface SplashScreenProps {
  onDismiss: () => void;
  makerConfig: AppMakerConfig;
  reciterProfile?: ReciterProfile;
  isRepeatVisit?: boolean;
  isPreview?: boolean;
}

type SplashStage = 'dedication' | 'maker' | 'reciter';

function splitDedicationPhrases(rawText: string): string[] {
  const cleaned = rawText.trim();
  if (!cleaned) return [];
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const phrases: string[] = [];
  for (const line of lines) {
    const parts = line
      .split(/(?<=[،,])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    phrases.push(...parts);
  }
  return phrases;
}

// Deterministic floating golden light motes (pure CSS compositor transform/opacity)
const LIGHT_MOTES = [
  { id: 'm1', start: '12%', top: '76%', size: 3, dur: '7.5s', delay: '0s', drift: '-22px' },
  { id: 'm2', start: '24%', top: '62%', size: 2, dur: '9.2s', delay: '0.8s', drift: '18px' },
  { id: 'm3', start: '38%', top: '82%', size: 4, dur: '8.4s', delay: '1.4s', drift: '-14px' },
  { id: 'm4', start: '56%', top: '72%', size: 2.5, dur: '10.1s', delay: '0.3s', drift: '20px' },
  { id: 'm5', start: '71%', top: '80%', size: 3.5, dur: '7.8s', delay: '1.9s', drift: '-26px' },
  { id: 'm6', start: '84%', top: '66%', size: 2, dur: '8.9s', delay: '0.5s', drift: '14px' },
  { id: 'm7', start: '18%', top: '42%', size: 2, dur: '9.6s', delay: '2.1s', drift: '16px' },
  { id: 'm8', start: '63%', top: '38%', size: 3, dur: '8.2s', delay: '1.1s', drift: '-18px' },
  { id: 'm9', start: '48%', top: '52%', size: 2.5, dur: '11s', delay: '0.2s', drift: '12px' },
  { id: 'm10', start: '79%', top: '46%', size: 2, dur: '8.7s', delay: '1.6s', drift: '-12px' },
] as const;

const SacredAstrolabeRing: React.FC<{ active: boolean; className?: string }> = ({
  active,
  className = '',
}) => (
  <svg
    viewBox="0 0 360 360"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <g
      className={active ? 'animate-cinema-mandala' : ''}
      style={{ transformOrigin: '180px 180px' }}
    >
      <circle
        cx="180"
        cy="180"
        r="164"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.36"
        strokeDasharray="6 8"
      />
      <rect
        x="68"
        y="68"
        width="224"
        height="224"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.32"
        className="animate-cinema-compass"
      />
      <rect
        x="68"
        y="68"
        width="224"
        height="224"
        transform="rotate(45 180 180)"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.32"
        className="animate-cinema-compass"
      />
      <circle
        cx="180"
        cy="180"
        r="134"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.48"
        className="animate-cinema-compass"
      />
    </g>
    <circle
      cx="180"
      cy="180"
      r="116"
      stroke="currentColor"
      strokeWidth="0.7"
      strokeOpacity="0.28"
    />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <circle
        key={deg}
        cx={180 + Math.cos((deg * Math.PI) / 180) * 164}
        cy={180 + Math.sin((deg * Math.PI) / 180) * 164}
        r="2.4"
        fill="currentColor"
        fillOpacity="0.75"
      />
    ))}
  </svg>
);

/**
 * Film-grade 3-act cinematic opening that adapts automatically to the active
 * Sakina theme (Light, Dark, OLED, Sunset, Emerald Garden):
 * - Theme-matched reciter app icon and live 3D studio hero portrait.
 * - Ken Burns slow camera zoom across an illuminated mihrab plate.
 * - Volumetric sunbeam sweep & drifting ambient light motes (compositor-only).
 * - Live traced SVG sacred astrolabe compass framing each act seamlessly.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDismiss,
  makerConfig,
  reciterProfile,
  isRepeatVisit = false,
  isPreview = false,
}) => {
  const resolvedTheme = useActiveResolvedTheme();
  const isLightTheme =
    resolvedTheme === 'sakina_light' || resolvedTheme === 'emerald_garden';
  const themeIconUrl = getThemeAppIcon(resolvedTheme);

  const dedicationEnabled =
    makerConfig.dedicationEnabled !== false &&
    Boolean((makerConfig.dedicationText || '').trim());
  const dedicationText = (makerConfig.dedicationText || 'على روح خال القارئ').trim();
  const dedicationSubtext = (makerConfig.dedicationSubtext ?? '').trim();
  const hasDedicationSubtext = dedicationSubtext.length > 0;

  const makerTitle = makerConfig.makerTitle || 'بقلم إسلام رمضان';
  const reciterName = reciterProfile?.name || 'القارئ فريد حسين';
  const reciterSubtitle =
    makerConfig.introCreditSubtext || 'تلاوات خاشعة برواية حفص عن عاصم';

  const baseScale = isPreview ? 1 : isRepeatVisit ? 0.25 : 0.30;
  const dedMs = Math.round(
    Math.min(2400, Math.max(1100, makerConfig.dedicationDurationMs ?? 1900)) * baseScale
  );
  const subWriteMs = hasDedicationSubtext
    ? Math.round(
        Math.min(2400, Math.max(1000, makerConfig.dedicationSubtextDurationMs ?? 1900)) *
          baseScale
      )
    : 0;
  const subHoldMs = Math.round(280 * baseScale);
  const makerWriteMs = Math.round(
    Math.min(2500, Math.max(1400, makerConfig.penWriteDurationMs ?? 2100)) * baseScale
  );
  const reciterHoldMs = Math.round(
    Math.min(2600, Math.max(1500, makerConfig.reciterDurationMs ?? 2000)) * baseScale
  );

  const subtextPhraseTimings = useMemo(() => {
    const phrases = splitDedicationPhrases(dedicationSubtext);
    if (phrases.length === 0) return [];
    const totalChars = phrases.reduce((sum, p) => sum + Math.max(4, p.length), 0);
    let cursor = Math.round(dedMs * 0.56);
    return phrases.map((text) => {
      const share = Math.max(4, text.length) / totalChars;
      const durationMs = Math.max(isPreview ? 420 : 180, Math.round(subWriteMs * share));
      const item = { text, delayMs: cursor, durationMs };
      cursor += durationMs;
      return item;
    });
  }, [dedicationSubtext, subWriteMs, dedMs, isPreview]);

  const act1TotalMs = useMemo(() => {
    if (!dedicationEnabled) return 0;
    if (subtextPhraseTimings.length > 0) {
      const last = subtextPhraseTimings[subtextPhraseTimings.length - 1];
      return last.delayMs + last.durationMs + subHoldMs;
    }
    return dedMs + subHoldMs;
  }, [dedicationEnabled, subtextPhraseTimings, dedMs, subHoldMs]);

  const act2DurationMs = makerWriteMs + (isPreview ? 380 : 180);
  const totalDurationMs = act1TotalMs + act2DurationMs + reciterHoldMs;

  const [stage, setStage] = useState<SplashStage>(
    dedicationEnabled ? 'dedication' : 'maker'
  );
  const [exiting, setExiting] = useState(false);
  const [progressStarted, setProgressStarted] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const [exitPortraitStyle, setExitPortraitStyle] = useState<React.CSSProperties | undefined>(
    undefined
  );
  const exitedRef = useRef(false);
  const heroPortraitRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPortraitFailed(false);
  }, [reciterProfile?.avatarUrl]);

  useEffect(() => {
    setIconFailed(false);
  }, [themeIconUrl]);

  const handleExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && !isPreview && heroPortraitRef.current) {
      const target = document.querySelector<HTMLElement>('[data-splash-portrait-target="true"]');
      if (target) {
        const srcRect = heroPortraitRef.current.getBoundingClientRect();
        const dstRect = target.getBoundingClientRect();
        if (srcRect.width > 0 && dstRect.width > 0 && dstRect.height > 0) {
          const dx = dstRect.left + dstRect.width / 2 - (srcRect.left + srcRect.width / 2);
          const dy = dstRect.top + dstRect.height / 2 - (srcRect.top + srcRect.height / 2);
          const sx = Math.max(0.4, Math.min(1.4, dstRect.width / srcRect.width));
          const sy = Math.max(0.4, Math.min(1.4, dstRect.height / srcRect.height));
          setExitPortraitStyle({
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
            transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          });
        }
      }
    }
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 320);
  }, [onDismiss, isPreview]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setProgressStarted(true));
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const timers: number[] = [];
    const schedule = (fn: () => void, ms: number) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (prefersReduced) {
      setStage('reciter');
      schedule(handleExit, isPreview ? 2600 : 1500);
      return () => {
        cancelAnimationFrame(raf);
        timers.forEach(window.clearTimeout);
      };
    }

    let t = 0;
    if (dedicationEnabled) {
      setStage('dedication');
      t += act1TotalMs;
      schedule(() => setStage('maker'), t);
    } else {
      setStage('maker');
    }

    t += act2DurationMs;
    schedule(() => setStage('reciter'), t);

    t += reciterHoldMs;
    schedule(handleExit, t);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(window.clearTimeout);
    };
  }, [dedicationEnabled, act1TotalMs, act2DurationMs, reciterHoldMs, isPreview, handleExit]);

  const portraitSrc =
    !portraitFailed &&
    reciterProfile?.avatarUrl &&
    /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
      ? reciterProfile.avatarUrl
      : reciterPortrait3dHero;
  const portraitFrameBg = isLightTheme
    ? 'bg-[var(--surface-2)]'
    : 'bg-[var(--sanctuary-bar)]';

  const activeStageIndex = stage === 'dedication' ? 0 : stage === 'maker' ? 1 : 2;
  const totalChapters = dedicationEnabled ? 3 : 2;
  const visibleChapter = dedicationEnabled ? activeStageIndex + 1 : activeStageIndex;

  return (
    <div
      onClick={handleExit}
      data-splash-theme={resolvedTheme}
      className={`splash-shell fixed inset-0 z-layer-splash flex flex-col justify-between overflow-hidden overscroll-none touch-none transition-opacity duration-500 cursor-pointer select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="region"
      aria-label="افتتاحية تطبيق القارئ فريد حسين"
    >
      {/* Layer 1: Ken Burns Slow Cinema Camera Plate */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={splashCinemaMihrab}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-cinema-kenburns"
          style={
            {
              opacity: 'var(--splash-mihrab-opacity)',
              '--cinema-dur': `${Math.max(7000, totalDurationMs + 1200)}ms`,
            } as React.CSSProperties
          }
        />

        {/* Theme-adapted cinema scrim */}
        <div
          className="absolute inset-0"
          style={{ background: 'var(--splash-scrim)' }}
        />

        {/* Volumetric theme-tinted sunbeam sweep */}
        <div className="absolute -inset-y-1/4 -start-1/3 w-2/3 animate-cinema-sunbeam opacity-40">
          <div
            className="w-full h-full"
            style={{ background: 'var(--splash-sunbeam)' }}
          />
        </div>

        {/* Floating ambient light motes */}
        {LIGHT_MOTES.map((m) => (
          <span
            key={m.id}
            className="absolute rounded-full animate-cinema-mote"
            style={
              {
                insetInlineStart: m.start,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                backgroundColor: 'var(--splash-accent-soft)',
                boxShadow: 'var(--splash-mote-glow)',
                '--mote-dur': m.dur,
                '--mote-delay': m.delay,
                '--mote-drift': m.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Layer 2: Architectural Cinema Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 sm:inset-5 rounded-lg border"
        style={{ borderColor: 'var(--splash-border)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-6 rounded-lg border"
        style={{ borderColor: 'var(--splash-border-inner)' }}
      />

      {/* Top Cinema Letterhead Bar: Bismillah + Tactile Skip Button */}
      <header className="relative z-20 w-full max-w-5xl mx-auto flex items-center justify-between gap-4 px-6 sm:px-9 pt-[max(1.1rem,calc(var(--safe-top)+0.6rem))]">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span
            className="font-quran text-base sm:text-xl animate-soft-reveal truncate"
            style={{
              color: isLightTheme ? 'var(--primary-deep)' : 'var(--splash-accent-soft)',
              textShadow: 'var(--splash-text-shadow)',
            }}
          >
            بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExit();
          }}
          aria-label={isPreview ? 'إغلاق المعاينة' : 'تخطي شاشة البداية'}
          className="splash-skip-btn group relative min-h-[44px] ps-2.5 pe-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors"
        >
          {/* Live SVG circular progress ring syncing with intro duration */}
          <span className="relative w-7 h-7 flex items-center justify-center shrink-0" aria-hidden="true">
            <svg viewBox="0 0 32 32" className="w-7 h-7 -rotate-90">
              <circle
                cx="16"
                cy="16"
                r="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                opacity="0.24"
              />
              <circle
                cx="16"
                cy="16"
                r="13"
                fill="none"
                stroke="var(--splash-accent)"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray="81.68"
                strokeDashoffset={progressStarted ? '0' : '81.68'}
                style={{
                  transitionProperty: 'stroke-dashoffset',
                  transitionDuration: `${totalDurationMs}ms`,
                  transitionTimingFunction: 'linear',
                }}
              />
            </svg>
            <ArrowLeft className="w-3.5 h-3.5 absolute transition-transform group-hover:-translate-x-0.5" />
          </span>
          <span className="tracking-wide">{isPreview ? 'إغلاق المعاينة' : 'تخطي'}</span>
        </button>
      </header>

      {/* Center Cinema Stage: Cross-faded 3 Seamless Acts with Shared Sacred Astrolabe */}
      <main className="relative z-10 flex-1 w-full max-w-xl mx-auto px-6 flex items-center justify-center min-h-0">
        {/* Shared luminous astrolabe mandala breathing softly behind all acts */}
        <SacredAstrolabeRing
          active={!exiting}
          className={`absolute w-[290px] h-[290px] sm:w-[400px] sm:h-[400px] transition-all duration-1000 ${
            stage === 'reciter'
              ? 'opacity-45 scale-105'
              : stage === 'maker'
                ? 'opacity-60 scale-95'
                : 'opacity-30 scale-100'
          } ${isLightTheme ? 'text-[var(--primary)]/50' : 'text-[var(--reels-gold)]'}`}
        />

        {/* ACT 1: Reverent Dedication */}
        <div
          aria-hidden={stage !== 'dedication'}
          className={`absolute inset-x-4 flex flex-col items-center text-center gap-3.5 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            stage === 'dedication'
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 -translate-y-4 pointer-events-none'
          }`}
          style={
            {
              '--ink-write-ms': `${Math.max(760, Math.round(dedMs * 0.85))}ms`,
              '--ink-write-delay-ms': '100ms',
              '--rule-draw-ms': '900ms',
              '--rule-draw-delay-ms': '60ms',
            } as React.CSSProperties
          }
        >
          <p
            className="text-xs font-medium tracking-widest"
            style={{ color: isLightTheme ? 'var(--primary)' : 'var(--splash-accent-soft)' }}
          >
            صدقةٌ جارية
          </p>

          <div className="portrait-3d-stage relative flex items-center justify-center">
            <div className={`splash-portrait-arch portrait-3d-card relative w-28 sm:w-36 aspect-[3/4] max-h-[28vh] overflow-hidden ${portraitFrameBg}`} data-live="true" data-tilting="false">
              <img
                src={portraitSrc}
                alt={reciterName}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="portrait-3d-sweep splash-portrait-sheen pointer-events-none absolute inset-y-0 -inset-x-1/2"
              />
            </div>
          </div>

          <span
            className="h-px w-24 animate-gold-rule"
            style={{
              background:
                'linear-gradient(to right, transparent, var(--splash-accent), transparent)',
            }}
            aria-hidden="true"
          />

          <h2
            className="font-amiri text-3xl sm:text-5xl font-semibold leading-snug text-balance animate-ink-write"
            style={{
              color: 'var(--splash-ink-strong)',
              textShadow: 'var(--splash-text-shadow)',
            }}
          >
            {dedicationText}
          </h2>

          <span
            className="h-px w-20 animate-gold-rule"
            style={{
              background:
                'linear-gradient(to right, transparent, var(--splash-accent), transparent)',
            }}
            aria-hidden="true"
          />

          {subtextPhraseTimings.length > 0 && (
            <div className="max-w-md w-full pt-1 flex flex-col items-center gap-1.5">
              {subtextPhraseTimings.map((phrase, idx) => (
                <p
                  key={`${idx}-${phrase.text}`}
                  style={
                    {
                      color: 'var(--splash-ink-muted)',
                      textShadow: 'var(--splash-text-shadow)',
                      '--ink-write-ms': `${phrase.durationMs}ms`,
                      '--ink-write-delay-ms': `${phrase.delayMs}ms`,
                    } as React.CSSProperties
                  }
                  className="font-amiri text-base sm:text-lg leading-relaxed animate-ink-write"
                >
                  {phrase.text}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* ACT 2: Illuminated Maker Signature with Theme-Matched App Icon */}
        <div
          aria-hidden={stage !== 'maker'}
          className={`absolute inset-x-4 flex flex-col items-center justify-center text-center gap-6 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            stage === 'maker'
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-105 translate-y-3 pointer-events-none'
          }`}
        >
          <div className="relative">
            <div
              className="absolute -inset-10 rounded-full opacity-60"
              style={{ background: 'var(--splash-halo)' }}
              aria-hidden="true"
            />
            {iconFailed ? (
              <img
                src={reciterPortrait3dHero}
                alt="شعار تطبيق القارئ فريد حسين"
                className="splash-icon-badge relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover object-top"
              />
            ) : (
              <img
                src={themeIconUrl}
                alt="شعار تطبيق القارئ فريد حسين"
                referrerPolicy="no-referrer"
                onError={() => setIconFailed(true)}
                className="splash-icon-badge relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover"
              />
            )}
          </div>

          <div className={isLightTheme ? 'space-y-2' : 'space-y-2 splash-maker-shadow'}>
            {stage === 'maker' && (
              <MakerSignature
                size="xl"
                animate
                writeDurationMs={makerWriteMs}
                label={makerTitle}
                tone={isLightTheme ? 'default' : 'light'}
              />
            )}
          </div>
        </div>

        {/* ACT 3: Grand Hero Reveal with Live 3D Reciter Portrait */}
        <div
          aria-hidden={stage !== 'reciter'}
          className={`absolute inset-x-4 flex flex-col items-center text-center gap-3.5 transition-all duration-800 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            stage === 'reciter'
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-6 pointer-events-none'
          }`}
        >
          <div className="portrait-3d-stage relative w-full flex items-center justify-center">
            {/* Warm theme-matched halo rising behind the 3D arched portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full opacity-65"
              style={{ background: 'var(--splash-halo)' }}
            />
            <div
              ref={heroPortraitRef}
              style={exitPortraitStyle}
              className={`splash-portrait-arch portrait-3d-card relative w-40 sm:w-52 aspect-[3/4] max-h-[38vh] overflow-hidden ${portraitFrameBg}`}
              data-live="true"
              data-tilting="false"
            >
              <img
                src={portraitSrc}
                alt={reciterName}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full object-cover object-top"
              />
              {/* Soft bottom depth vignette to anchor the portrait */}
              <div
                aria-hidden="true"
                className="splash-portrait-vignette pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
              />
              {/* Sweeping champagne specular light */}
              <div
                aria-hidden="true"
                className="portrait-3d-sweep splash-portrait-sheen pointer-events-none absolute inset-y-0 -inset-x-1/2"
              />
            </div>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-2">
            <h1
              className="font-amiri text-3xl sm:text-5xl font-semibold leading-tight text-balance"
              style={{
                color: 'var(--splash-ink-strong)',
                textShadow: 'var(--splash-text-shadow)',
              }}
            >
              {reciterName}
            </h1>

            <div
              className="flex items-center justify-center gap-2.5 w-44"
              style={{ color: 'var(--splash-accent)' }}
              aria-hidden="true"
            >
              <span className="h-px flex-1 bg-gradient-to-l from-current/75 to-transparent" />
              <span className="w-2 h-2 rotate-45 border border-current bg-current/30" />
              <span className="h-px flex-1 bg-gradient-to-r from-current/75 to-transparent" />
            </div>

            <p
              className="text-sm sm:text-base font-medium max-w-sm leading-relaxed"
              style={{
                color: isLightTheme ? 'var(--primary)' : 'var(--splash-accent-soft)',
                textShadow: 'var(--splash-text-shadow)',
              }}
            >
              {reciterSubtitle}
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleExit();
              }}
              className={`${
                isLightTheme ? 'btn-3d-emerald' : 'btn-3d-gold'
              } mt-2 min-h-[48px] px-8 rounded-md text-sm sm:text-base font-semibold inline-flex items-center gap-2 cursor-pointer`}
            >
              <span>{isPreview ? 'إغلاق المعاينة' : 'ابدأ الاستماع'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Cinema Timeline Footer */}
      <footer className="relative z-20 w-full max-w-md mx-auto px-6 flex flex-col items-center gap-2.5 pb-[max(1rem,calc(var(--safe-bottom)+0.6rem))]">
        <div
          className={`flex flex-col items-center gap-1 transition-opacity duration-500 ${
            stage === 'reciter' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="h-px w-7"
              style={{
                background:
                  'linear-gradient(to left, var(--splash-accent), transparent)',
              }}
              aria-hidden="true"
            />
            <span
              className="font-signature text-lg sm:text-xl"
              style={{
                color: isLightTheme ? 'var(--primary-deep)' : 'var(--splash-accent-soft)',
                textShadow: 'var(--splash-text-shadow)',
              }}
            >
              {makerTitle}
            </span>
            <span
              className="h-px w-7"
              style={{
                background:
                  'linear-gradient(to right, var(--splash-accent), transparent)',
              }}
              aria-hidden="true"
            />
          </div>
          <p className="text-xs" style={{ color: 'var(--splash-ink-muted)' }}>
            {makerConfig.copyrightText}
          </p>
        </div>

        {/* Sleek Cinema Progress Track */}
        <div className="w-full max-w-[220px] flex items-center gap-2.5" aria-hidden="true">
          <div
            className="flex-1 h-[2.5px] rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--splash-progress-bg)' }}
          >
            <div
              className="h-full origin-right"
              style={{
                background: 'var(--splash-progress-fill)',
                transform: progressStarted ? 'scaleX(1)' : 'scaleX(0)',
                transitionProperty: 'transform',
                transitionDuration: `${totalDurationMs}ms`,
                transitionTimingFunction: 'linear',
              }}
            />
          </div>
          <span
            className="text-xs tabular-nums shrink-0"
            style={{ color: isLightTheme ? 'var(--primary-deep)' : 'var(--splash-accent-soft)' }}
          >
            {visibleChapter}/{totalChapters}
          </span>
        </div>
      </footer>
    </div>
  );
};
