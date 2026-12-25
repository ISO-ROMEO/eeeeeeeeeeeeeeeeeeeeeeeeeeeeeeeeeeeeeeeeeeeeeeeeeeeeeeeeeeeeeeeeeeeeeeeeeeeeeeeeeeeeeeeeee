import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppMakerConfig, ReciterProfile } from '../types';
import { MakerSignature } from '../brand';
import reciterPortraitCutout from '../assets/images/reciter_portrait_cutout.webp';

export interface SplashScreenProps {
  onDismiss: () => void;
  makerConfig: AppMakerConfig;
  reciterProfile?: ReciterProfile;
  isRepeatVisit?: boolean;
  isPreview?: boolean;
}

type SplashStage = 'dedication' | 'dedication_out' | 'maker' | 'reciter';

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

/**
 * Refined, responsive 3-act calligraphic splash screen:
 * - Soft emerald & brushed-gold atmospheric halo (pure CSS compositor transforms/opacity).
 * - Crisp high-resolution app emblem (`app-icon-512.png`) instead of a cramped white card.
 * - Balanced flexbox positioning (zero hardcoded -38vh overlap on small 360x640 screens).
 * - Faster welcoming pacing with a delicate progress hairline and immediate "ابدأ الاستماع" CTA.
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

  // Snappier, serene pacing capped reasonably so users enter quickly without losing reverence
  const baseScale = isPreview ? 1 : isRepeatVisit ? 0.52 : 0.72;
  const dedMs = Math.round(Math.min(3000, Math.max(1200, makerConfig.dedicationDurationMs ?? 2400)) * baseScale);
  const subWriteMs = hasDedicationSubtext
    ? Math.round(Math.min(3200, Math.max(1200, makerConfig.dedicationSubtextDurationMs ?? 2600)) * baseScale)
    : 0;
  const subHoldMs = Math.round(520 * baseScale);
  const makerWriteMs = Math.round(Math.min(2800, Math.max(1100, makerConfig.penWriteDurationMs ?? 2100)) * baseScale);
  const reciterHoldMs = Math.round(Math.min(3600, Math.max(1800, makerConfig.reciterDurationMs ?? 2800)) * baseScale);

  const subtextPhraseTimings = useMemo(() => {
    const phrases = splitDedicationPhrases(dedicationSubtext);
    if (phrases.length === 0) return [];
    const totalChars = phrases.reduce((sum, p) => sum + Math.max(4, p.length), 0);
    let cursor = Math.round(dedMs * 0.65);
    return phrases.map((text) => {
      const share = Math.max(4, text.length) / totalChars;
      const durationMs = Math.max(480, Math.round(subWriteMs * share));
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

  const totalDurationMs = useMemo(() => {
    const dFade = dedicationEnabled ? 380 : 0;
    return act1TotalMs + dFade + makerWriteMs + 500 + reciterHoldMs;
  }, [dedicationEnabled, act1TotalMs, makerWriteMs, reciterHoldMs]);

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
    }, 360);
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
      schedule(handleExit, isPreview ? 2600 : 1400);
      return () => {
        cancelAnimationFrame(raf);
        timers.forEach(window.clearTimeout);
      };
    }

    let t = 0;
    if (dedicationEnabled) {
      setStage('dedication');
      t += act1TotalMs;
      schedule(() => setStage('dedication_out'), t);
      t += 380;
      schedule(() => setStage('maker'), t);
    } else {
      setStage('maker');
    }

    t += makerWriteMs + 500;
    schedule(() => setStage('reciter'), t);

    t += reciterHoldMs;
    schedule(handleExit, t);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(window.clearTimeout);
    };
  }, [dedicationEnabled, act1TotalMs, makerWriteMs, reciterHoldMs, isPreview, handleExit]);

  const showDedication = stage === 'dedication' || stage === 'dedication_out';
  const showMakerCenter = stage === 'maker';
  const showReciter = stage === 'reciter';

  return (
    <div
      onClick={handleExit}
      className={`fixed inset-0 z-[100] bg-[var(--canvas)] text-[var(--ink)] flex flex-col justify-between px-5 pt-safe-page pb-safe-page overflow-hidden overscroll-none touch-none transition-opacity duration-400 cursor-pointer select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="region"
      aria-label="افتتاحية تطبيق القارئ فريد حسين"
    >
      {/* Layered artistic emerald & brushed-gold illumination */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 58% at 50% 30%, rgba(14, 90, 74, 0.18) 0%, rgba(183, 147, 74, 0.08) 44%, transparent 78%), radial-gradient(ellipse 70% 42% at 50% 92%, rgba(183, 147, 74, 0.12) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Delicate architectural double-hairline art frame */}
      <div
        className="pointer-events-none absolute inset-3 sm:inset-5 rounded-[28px] border border-[var(--gold)]/28 shadow-[inset_0_0_0_1px_rgba(14,90,74,0.08)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-4 sm:inset-6 rounded-[24px] border border-[var(--primary)]/12"
        aria-hidden="true"
      />

      {/* Subtle top-end & bottom-start Islamic geometric 8-point rosettes */}
      <svg
        viewBox="0 0 240 240"
        className="pointer-events-none absolute -top-16 -end-16 w-64 h-64 text-[var(--gold)] opacity-[0.14]"
        aria-hidden="true"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="44" y="44" width="152" height="152" rx="4" />
          <rect x="44" y="44" width="152" height="152" rx="4" transform="rotate(45 120 120)" />
          <circle cx="120" cy="120" r="56" />
          <circle cx="120" cy="120" r="24" />
        </g>
      </svg>

      <svg
        viewBox="0 0 240 240"
        className="pointer-events-none absolute -bottom-20 -start-20 w-60 h-60 text-[var(--primary)] opacity-[0.10]"
        aria-hidden="true"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="44" y="44" width="152" height="152" rx="4" />
          <rect x="44" y="44" width="152" height="152" rx="4" transform="rotate(45 120 120)" />
          <circle cx="120" cy="120" r="64" />
        </g>
      </svg>

      {/* Top Bar: Bismillah + Tactile 3D Green Skip Button */}
      <header className="relative z-20 w-full max-w-md mx-auto flex items-center justify-between gap-3 pt-2 px-1">
        <span className="font-quran text-sm sm:text-base text-[var(--primary)] opacity-95 drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)] animate-soft-reveal">
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExit();
          }}
          className="btn-3d-emerald min-h-[42px] px-5 rounded-xl text-xs sm:text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>{isPreview ? 'إغلاق المعاينة' : 'تخطي'}</span>
          <ArrowLeft className="w-3.5 h-3.5 opacity-95" />
        </button>
      </header>

      {/* Main Responsive Stage (never overlaps bottom on 360x640) */}
      <main className="relative z-10 flex-1 w-full max-w-md mx-auto flex flex-col items-center justify-center py-4">
        {/* Act 1: Dedication */}
        {showDedication && (
          <div
            style={
              {
                '--ink-write-ms': `${Math.max(680, Math.round(dedMs * 0.85))}ms`,
                '--ink-write-delay-ms': '100ms',
                '--rule-draw-ms': '720ms',
                '--rule-draw-delay-ms': '40ms',
              } as React.CSSProperties
            }
            className={`w-full flex flex-col items-center text-center gap-4 transition-opacity duration-400 ${
              stage === 'dedication' ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="relative flex items-end justify-center -mb-4">
              <img
                src={
                  reciterProfile?.avatarUrl &&
                  /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
                    ? reciterProfile.avatarUrl
                    : reciterPortraitCutout
                }
                alt={reciterName}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`w-40 sm:w-48 h-auto max-h-52 object-contain object-bottom select-none ${
                  reciterProfile?.avatarUrl &&
                  /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
                    ? 'portrait-dissolve-bottom'
                    : ''
                }`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[var(--canvas)] via-[var(--canvas)]/75 to-transparent"
              />
            </div>
            <span className="h-px w-20 bg-[var(--gold)] animate-gold-rule" aria-hidden="true" />
            <p className="font-amiri text-3xl sm:text-4xl font-semibold text-[var(--ink)] leading-relaxed px-2 animate-ink-write">
              {dedicationText}
            </p>
            <span className="h-px w-16 bg-[var(--gold)] animate-gold-rule" aria-hidden="true" />

            {subtextPhraseTimings.length > 0 && (
              <div className="max-w-sm w-full pt-1 flex flex-col items-center gap-1.5">
                {subtextPhraseTimings.map((phrase, idx) => (
                  <p
                    key={`${idx}-${phrase.text}`}
                    style={
                      {
                        '--ink-write-ms': `${phrase.durationMs}ms`,
                        '--ink-write-delay-ms': `${phrase.delayMs}ms`,
                      } as React.CSSProperties
                    }
                    className="font-amiri text-base sm:text-lg text-[var(--ink-2)] leading-relaxed px-2 animate-ink-write"
                  >
                    {phrase.text}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Act 2: Maker Calligraphy centered naturally */}
        {showMakerCenter && (
          <div className="w-full flex flex-col items-center justify-center text-center gap-5 animate-soft-reveal">
            <div className="relative">
              <div
                className="absolute -inset-3 rounded-lg opacity-35 blur-xl"
                style={{ background: 'radial-gradient(circle, var(--gold) 0%, transparent 70%)' }}
                aria-hidden="true"
              />
              <img
                src={`${import.meta.env.BASE_URL || '/'}app-icon-512.png`}
                alt="شعار تطبيق القارئ فريد حسين"
                className="relative w-20 h-20 rounded-2xl shadow-[0_14px_34px_rgba(6,49,40,0.28)]"
              />
            </div>
            <MakerSignature
              size="xl"
              animate
              writeDurationMs={makerWriteMs}
              label={makerTitle}
            />
          </div>
        )}

        {/* Act 3: Hero Portrait + Crisp Emblem + Title + Inviting CTA */}
        {showReciter && (
          <div
            style={
              {
                '--portrait-bloom-ms': '900ms',
                '--portrait-bloom-delay-ms': '80ms',
                '--ink-write-ms': '1100ms',
                '--ink-write-delay-ms': '200ms',
                '--reveal-ms': '700ms',
                '--reveal-delay-ms': '360ms',
                '--rule-draw-ms': '800ms',
                '--rule-draw-delay-ms': '280ms',
              } as React.CSSProperties
            }
            className="w-full flex flex-col items-center text-center gap-3"
          >
            <div className="relative w-full max-w-[300px] flex items-end justify-center overflow-hidden animate-portrait-bloom">
              <img
                src={
                  reciterProfile?.avatarUrl &&
                  /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
                    ? reciterProfile.avatarUrl
                    : reciterPortraitCutout
                }
                alt={reciterName}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`w-56 sm:w-64 h-auto max-h-72 object-contain object-bottom select-none ${
                  reciterProfile?.avatarUrl &&
                  /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
                    ? 'portrait-dissolve-bottom'
                    : ''
                }`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--canvas)] via-[var(--canvas)]/75 to-transparent"
              />
            </div>

            <div className="-mt-6 relative z-10 flex flex-col items-center gap-2.5">

              <h1 className="font-amiri text-3xl sm:text-4xl font-semibold text-[var(--ink)] leading-snug px-2 animate-ink-write">
                {reciterName}
              </h1>

              <span className="h-px w-20 bg-[var(--gold)] animate-gold-rule" aria-hidden="true" />

              <p className="text-sm text-[var(--ink-2)] font-medium animate-soft-reveal max-w-xs leading-relaxed">
                {reciterSubtitle}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleExit();
                }}
                className="btn-3d-emerald mt-2 min-h-[46px] px-7 rounded-xl text-sm font-semibold flex items-center gap-2 animate-soft-reveal cursor-pointer"
              >
                <span>{isPreview ? 'إغلاق المعاينة' : 'ابدأ الاستماع'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Footer: Maker Credit + Delicate Arrival Hairline */}
      <footer className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center gap-2.5 pb-1">
        <div
          className={`flex flex-col items-center gap-0.5 transition-opacity duration-500 ${
            showReciter ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="font-amiri text-sm font-semibold text-[var(--primary)]">
            {makerTitle}
          </span>
          <p className="text-xs text-[var(--ink-2)]">
            {makerConfig.copyrightText}
          </p>
        </div>

        <div className="h-[2px] w-36 rounded-full bg-[var(--line)] overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[var(--gold)] origin-right"
            style={{
              transform: progressStarted ? 'scaleX(1)' : 'scaleX(0)',
              transitionProperty: 'transform',
              transitionDuration: `${totalDurationMs}ms`,
              transitionTimingFunction: 'linear',
            }}
          />
        </div>
      </footer>
    </div>
  );
};
