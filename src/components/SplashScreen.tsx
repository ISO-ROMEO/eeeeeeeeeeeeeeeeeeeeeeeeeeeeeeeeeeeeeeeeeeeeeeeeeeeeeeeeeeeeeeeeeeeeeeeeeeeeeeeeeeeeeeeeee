import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppMakerConfig, ReciterProfile } from '../types';
import { MakerSignature } from '../brand';
import reciterPortraitCutout from '../assets/images/reciter_portrait_cutout.webp';
import splashCinemaMihrab from '../assets/images/splash_cinema_mihrab_1798233261693.jpg';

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
 * Film-grade 3-act cinematic opening:
 * - Ken Burns slow camera zoom across an illuminated emerald & gold mihrab plate.
 * - Volumetric golden sunbeam sweep & drifting ambient light motes (compositor-only).
 * - Live traced SVG sacred astrolabe compass framing each act seamlessly.
 * - Ultra-clean cinema chapter timeline & immediate "تخطي" / "ابدأ الاستماع" CTAs.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDismiss,
  makerConfig,
  reciterProfile,
  isRepeatVisit = false,
  isPreview = false,
}) => {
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

  const baseScale = isPreview ? 1 : isRepeatVisit ? 0.56 : 0.82;
  const dedMs = Math.round(
    Math.min(3400, Math.max(1500, makerConfig.dedicationDurationMs ?? 2600)) * baseScale
  );
  const subWriteMs = hasDedicationSubtext
    ? Math.round(
        Math.min(3600, Math.max(1400, makerConfig.dedicationSubtextDurationMs ?? 2800)) *
          baseScale
      )
    : 0;
  const subHoldMs = Math.round(620 * baseScale);
  const makerWriteMs = Math.round(
    Math.min(3000, Math.max(1300, makerConfig.penWriteDurationMs ?? 2300)) * baseScale
  );
  const reciterHoldMs = Math.round(
    Math.min(4200, Math.max(2200, makerConfig.reciterDurationMs ?? 3200)) * baseScale
  );

  const subtextPhraseTimings = useMemo(() => {
    const phrases = splitDedicationPhrases(dedicationSubtext);
    if (phrases.length === 0) return [];
    const totalChars = phrases.reduce((sum, p) => sum + Math.max(4, p.length), 0);
    let cursor = Math.round(dedMs * 0.58);
    return phrases.map((text) => {
      const share = Math.max(4, text.length) / totalChars;
      const durationMs = Math.max(520, Math.round(subWriteMs * share));
      const item = { text, delayMs: cursor, durationMs };
      cursor += durationMs;
      return item;
    });
  }, [dedicationSubtext, subWriteMs, dedMs]);

  const act1TotalMs = useMemo(() => {
    if (!dedicationEnabled) return 0;
    if (subtextPhraseTimings.length > 0) {
      const last = subtextPhraseTimings[subtextPhraseTimings.length - 1];
      return last.delayMs + last.durationMs + subHoldMs;
    }
    return dedMs + subHoldMs;
  }, [dedicationEnabled, subtextPhraseTimings, dedMs, subHoldMs]);

  const act2DurationMs = makerWriteMs + 580;
  const totalDurationMs = act1TotalMs + act2DurationMs + reciterHoldMs;

  const [stage, setStage] = useState<SplashStage>(
    dedicationEnabled ? 'dedication' : 'maker'
  );
  const [exiting, setExiting] = useState(false);
  const [progressStarted, setProgressStarted] = useState(false);
  const exitedRef = useRef(false);

  const handleExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 440);
  }, [onDismiss]);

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
    reciterProfile?.avatarUrl &&
    /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
      ? reciterProfile.avatarUrl
      : reciterPortraitCutout;

  const activeStageIndex = stage === 'dedication' ? 0 : stage === 'maker' ? 1 : 2;
  const totalChapters = dedicationEnabled ? 3 : 2;
  const visibleChapter = dedicationEnabled ? activeStageIndex + 1 : activeStageIndex;

  return (
    <div
      onClick={handleExit}
      className={`fixed inset-0 z-[100] bg-[var(--sanctuary-bar)] text-[var(--sanctuary-ink)] flex flex-col justify-between overflow-hidden overscroll-none touch-none transition-opacity duration-500 cursor-pointer select-none ${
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
          className="w-full h-full object-cover object-center opacity-75 animate-cinema-kenburns"
          style={{ '--cinema-dur': `${Math.max(7000, totalDurationMs + 1200)}ms` } as React.CSSProperties}
        />

        {/* Deep measured obsidian-emerald cinema scrim for radiant gold typography */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 65% at 50% 42%, rgba(5, 16, 13, 0.34) 0%, rgba(5, 16, 13, 0.78) 68%, rgba(3, 10, 8, 0.94) 100%)',
          }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[var(--sanctuary-bar)]/88 via-transparent to-[var(--sanctuary-bar)]/95"
        />

        {/* Volumetric golden sunbeam sweep */}
        <div className="absolute -inset-y-1/4 -start-1/3 w-2/3 animate-cinema-sunbeam opacity-35">
          <div
            className="w-full h-full"
            style={{
              background:
                'linear-gradient(115deg, transparent 22%, rgba(243, 220, 153, 0.28) 48%, rgba(229, 191, 105, 0.14) 56%, transparent 76%)',
            }}
          />
        </div>

        {/* Floating ambient golden light motes */}
        {LIGHT_MOTES.map((m) => (
          <span
            key={m.id}
            className="absolute rounded-full bg-[var(--reels-gold-soft)] animate-cinema-mote"
            style={
              {
                insetInlineStart: m.start,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                boxShadow: '0 0 8px rgba(243, 220, 153, 0.9)',
                '--mote-dur': m.dur,
                '--mote-delay': m.delay,
                '--mote-drift': m.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Layer 2: Architectural Cinema Frame & Delicate Corner Diamonds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 sm:inset-5 rounded-[24px] border border-[var(--reels-gold)]/28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-6 rounded-[20px] border border-[var(--reels-gold-soft)]/14"
      />

      {/* Top Cinema Letterhead Bar: Bismillah + Tactile Skip Button */}
      <header className="relative z-20 w-full max-w-5xl mx-auto flex items-center justify-between gap-4 px-6 sm:px-9 pt-[max(1.25rem,calc(var(--safe-top)+0.75rem))]">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-quran text-base sm:text-xl text-[var(--reels-gold-soft)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] animate-soft-reveal truncate">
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
          className="group relative min-h-[44px] ps-2.5 pe-4 rounded-full bg-[var(--sanctuary-bar)]/78 hover:bg-[var(--primary-deep)]/92 backdrop-blur-md border border-[var(--reels-gold)]/55 text-[var(--reels-gold-soft)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-all shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:border-[var(--reels-gold-bright)]/80"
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
                stroke="var(--reels-gold-bright)"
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
            <ArrowLeft className="w-3.5 h-3.5 absolute text-[var(--reels-gold-bright)] transition-transform group-hover:-translate-x-0.5" />
          </span>
          <span className="tracking-wide">{isPreview ? 'إغلاق المعاينة' : 'تخطي'}</span>
        </button>
      </header>

      {/* Center Cinema Stage: Cross-faded 3 Seamless Acts with Shared Sacred Astrolabe */}
      <main className="relative z-10 flex-1 w-full max-w-xl mx-auto px-6 flex items-center justify-center">
        {/* Shared luminous astrolabe mandala breathing softly behind all acts */}
        <SacredAstrolabeRing
          active={!exiting}
          className={`absolute w-[310px] h-[310px] sm:w-[400px] sm:h-[400px] text-[var(--reels-gold)] transition-all duration-1000 ${
            stage === 'reciter'
              ? 'opacity-45 scale-105'
              : stage === 'maker'
                ? 'opacity-60 scale-95'
                : 'opacity-30 scale-100'
          }`}
        />

        {/* ACT 1: Reverent Dedication */}
        <div
          aria-hidden={stage !== 'dedication'}
          className={`absolute inset-x-4 flex flex-col items-center text-center gap-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
          <p className="text-xs font-medium tracking-widest text-[var(--reels-gold-soft)]/85">
            صدقةٌ جارية
          </p>

          <div className="relative flex items-end justify-center -mb-4">
            <img
              src={portraitSrc}
              alt={reciterName}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-36 sm:w-44 h-auto max-h-48 object-contain object-bottom drop-shadow-[0_12px_28px_rgba(0,0,0,0.75)] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]"
            />
          </div>

          <span className="h-px w-24 bg-gradient-to-r from-transparent via-[var(--reels-gold)] to-transparent animate-gold-rule" aria-hidden="true" />

          <h2 className="font-amiri text-3xl sm:text-5xl font-semibold text-[var(--sanctuary-ink-bright)] leading-snug text-balance drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] animate-ink-write">
            {dedicationText}
          </h2>

          <span className="h-px w-20 bg-gradient-to-r from-transparent via-[var(--reels-gold)] to-transparent animate-gold-rule" aria-hidden="true" />

          {subtextPhraseTimings.length > 0 && (
            <div className="max-w-md w-full pt-1 flex flex-col items-center gap-1.5">
              {subtextPhraseTimings.map((phrase, idx) => (
                <p
                  key={`${idx}-${phrase.text}`}
                  style={
                    {
                      '--ink-write-ms': `${phrase.durationMs}ms`,
                      '--ink-write-delay-ms': `${phrase.delayMs}ms`,
                    } as React.CSSProperties
                  }
                  className="font-amiri text-base sm:text-lg text-[var(--sanctuary-ink-muted)] leading-relaxed animate-ink-write drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
                >
                  {phrase.text}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* ACT 2: Illuminated Maker Signature */}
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
              className="absolute -inset-6 rounded-full opacity-50 blur-2xl animate-mishkah-candle"
              style={{
                background: 'radial-gradient(circle, var(--reels-gold) 0%, transparent 68%)',
              }}
              aria-hidden="true"
            />
            <img
              src={`${import.meta.env.BASE_URL || '/'}app-icon-512.png`}
              alt="شعار تطبيق القارئ فريد حسين"
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border border-[var(--reels-gold)]/55 shadow-[0_18px_46px_rgba(0,0,0,0.75)]"
            />
          </div>

          <div className="space-y-2 drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
            {stage === 'maker' && (
              <MakerSignature
                size="xl"
                animate
                writeDurationMs={makerWriteMs}
                label={makerTitle}
                tone="light"
              />
            )}
          </div>
        </div>

        {/* ACT 3: Grand Hero Reveal */}
        <div
          aria-hidden={stage !== 'reciter'}
          className={`absolute inset-x-4 flex flex-col items-center text-center gap-3 transition-all duration-800 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            stage === 'reciter'
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-6 pointer-events-none'
          }`}
        >
          <div className="relative w-full max-w-[300px] sm:max-w-[340px] flex items-end justify-center overflow-hidden">
            {/* Warm golden halo rising behind the reciter portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 bottom-4 h-48 rounded-full blur-3xl opacity-40 animate-mishkah-candle"
              style={{
                background:
                  'radial-gradient(circle, var(--reels-gold) 0%, rgba(14, 90, 74, 0.35) 55%, transparent 78%)',
              }}
            />
            <img
              src={portraitSrc}
              alt={reciterName}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="relative w-56 sm:w-64 h-auto max-h-72 object-contain object-bottom drop-shadow-[0_16px_42px_rgba(0,0,0,0.85)] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]"
            />
          </div>

          <div className="-mt-7 relative z-10 flex flex-col items-center gap-2.5">
            <h1 className="font-amiri text-4xl sm:text-5xl font-semibold text-[var(--sanctuary-ink-bright)] leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] text-balance">
              {reciterName}
            </h1>

            <div className="flex items-center justify-center gap-2.5 w-44 text-[var(--reels-gold)]" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-l from-current/75 to-transparent" />
              <span className="w-2 h-2 rotate-45 border border-current bg-current/30" />
              <span className="h-px flex-1 bg-gradient-to-r from-current/75 to-transparent" />
            </div>

            <p className="text-sm sm:text-base text-[var(--reels-gold-soft)]/95 font-medium max-w-sm leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {reciterSubtitle}
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleExit();
              }}
              className="btn-3d-gold mt-3 min-h-[48px] px-8 rounded-xl text-sm sm:text-base font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{isPreview ? 'إغلاق المعاينة' : 'ابدأ الاستماع'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Cinema Timeline Footer */}
      <footer className="relative z-20 w-full max-w-md mx-auto px-6 flex flex-col items-center gap-3 pb-[max(1.25rem,calc(var(--safe-bottom)+0.75rem))]">
        <div
          className={`flex flex-col items-center gap-1 transition-opacity duration-500 ${
            stage === 'reciter' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="h-px w-7 bg-gradient-to-l from-[var(--reels-gold)]/70 to-transparent" aria-hidden="true" />
            <span className="font-signature text-lg sm:text-xl text-[var(--reels-gold-bright)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              {makerTitle}
            </span>
            <span className="h-px w-7 bg-gradient-to-r from-[var(--reels-gold)]/70 to-transparent" aria-hidden="true" />
          </div>
          <p className="text-xs text-[var(--sanctuary-ink-dim)]">
            {makerConfig.copyrightText}
          </p>
        </div>

        {/* Sleek Cinema Progress Track with Chapter Dots */}
        <div className="w-full max-w-[220px] flex items-center gap-2.5" aria-hidden="true">
          <div className="flex-1 h-[2.5px] rounded-full bg-[var(--reels-gold-soft)]/18 overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-[var(--reels-gold-bright)] via-[var(--reels-gold)] to-[var(--sanctuary-accent)] origin-right"
              style={{
                transform: progressStarted ? 'scaleX(1)' : 'scaleX(0)',
                transitionProperty: 'transform',
                transitionDuration: `${totalDurationMs}ms`,
                transitionTimingFunction: 'linear',
              }}
            />
          </div>
          <span className="text-xs text-[var(--reels-gold-soft)]/80 tabular-nums shrink-0">
            {visibleChapter}/{totalChapters}
          </span>
        </div>
      </footer>
    </div>
  );
};
