import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  ChevronUpIcon,
  CloseIcon,
  PauseIcon,
  PlayIcon,
  SkipNextIcon,
} from '../../icons';
import type { Recitation, ReciterProfile } from '../../types';
import { SURAHS_META } from '../../data/quranData';
import { audioEngine, syncEngine } from '../../engines';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import { usePlayerStore, useUserDataStore } from '../../stores';
import reciterPortraitCutout from '../../assets/images/reciter_portrait_cutout.webp';

export interface MiniPlayerProps {
  currentRecitation: Recitation | null;
  reciterProfile: ReciterProfile;
  isPlaying: boolean;
  durationSec: number;
  onTogglePlayPause: () => void;
  onNextSurah: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  currentRecitation,
  reciterProfile,
  isPlaying,
  durationSec,
  onTogglePlayPause,
  onNextSurah,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);
  const miniPlayerDismissed = usePlayerStore((s) => s.miniPlayerDismissed);
  const setMiniPlayerDismissed = usePlayerStore((s) => s.setMiniPlayerDismissed);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressDotTrackRef = useRef<HTMLDivElement | null>(null);
  const clockRef = useRef<HTMLSpanElement | null>(null);
  const ayahRef = useRef<HTMLSpanElement | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    setPortraitFailed(false);
  }, [reciterProfile.avatarUrl]);

  const hidden = !currentRecitation || pathname === '/now' || miniPlayerDismissed;

  const handleClose = () => {
    audioEngine.pause();
    setIsPlaying(false);
    setMiniPlayerDismissed(true);
  };

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    if (!hidden) {
      root.dataset.miniPlayerOwner = 'quran';
      root.style.setProperty('--miniplayer-height', '78px');
    } else if (root.dataset.miniPlayerOwner !== 'external') {
      root.dataset.miniPlayerOwner = '';
      root.style.setProperty('--miniplayer-height', '0px');
    }
    return () => {
      if (root.dataset.miniPlayerOwner === 'quran') {
        root.dataset.miniPlayerOwner = '';
        root.style.setProperty('--miniplayer-height', '0px');
      }
    };
  }, [hidden]);

  useEffect(() => {
    if (hidden) return undefined;
    const unsubTime = audioEngine.subscribeTime((sec, dur) => {
      const total = dur > 0 ? dur : durationSec;
      const pct = total > 0 ? Math.min(100, Math.max(0, (sec / total) * 100)) : 0;
      const ratio = pct / 100;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (progressDotTrackRef.current) {
        const isLtr = document.documentElement.dir === 'ltr';
        progressDotTrackRef.current.style.transform = `translate3d(${isLtr ? pct : -pct}%, 0, 0)`;
      }
      if (clockRef.current) {
        clockRef.current.textContent =
          total > 0
            ? `${formatArabicClock(sec, digitsMode)} / ${formatArabicClock(total, digitsMode)}`
            : formatArabicClock(sec, digitsMode);
      }
    });
    const unsubAyah = syncEngine.subscribeActiveAyah((ayahNum) => {
      if (!ayahRef.current) return;
      if (ayahNum && ayahNum > 0) {
        ayahRef.current.textContent = ` · آية ${toArabicDigits(ayahNum, digitsMode)}`;
      } else {
        ayahRef.current.textContent = '';
      }
    });
    return () => {
      unsubTime();
      unsubAyah();
    };
  }, [hidden, durationSec, digitsMode]);

  if (hidden || !currentRecitation) return null;

  const surahMeta = SURAHS_META.find((s) => s.number === currentRecitation.surahNumber);
  const surahNumberLabel = toArabicDigits(currentRecitation.surahNumber, digitsMode);
  const initialClock =
    durationSec > 0
      ? `${formatArabicClock(audioEngine.getCurrentTimeSec(), digitsMode)} / ${formatArabicClock(durationSec, digitsMode)}`
      : formatArabicClock(audioEngine.getCurrentTimeSec(), digitsMode);

  return (
    <div
      role="region"
      aria-label="المشغّل المصغّر"
      className="hide-when-keyboard pointer-events-none fixed bottom-[calc(66px+var(--nav-pad-bottom)+0.55rem)] sm:bottom-[calc(64px+var(--nav-pad-bottom)+0.65rem)] lg:bottom-3.5 inset-x-0 px-2.5 sm:px-6 lg:ps-[calc(var(--rail-width)+0.75rem)] lg:pe-4 transition-[padding-inline-start,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-20"
    >
      <div className="pointer-events-auto relative max-w-[460px] sm:max-w-[700px] lg:max-w-4xl mx-auto rounded-lg overflow-hidden miniplayer-3d-card">
        {/* Delicate brushed-gold top rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-6 h-px z-10 bg-gradient-to-r from-transparent via-[var(--gold-soft)]/70 to-transparent"
        />
        {/* Top Glowing Progress Track */}
        <div className="relative h-[3.5px] w-full bg-[var(--surface-2)]/90" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="progress-scale-fill h-full w-full bg-gradient-to-l from-[var(--gold)] via-[var(--primary)] to-[var(--primary-deep)]"
            style={{ transform: 'scaleX(0)' }}
          />
          <div
            ref={progressDotTrackRef}
            className="pointer-events-none absolute inset-0 transition-transform duration-200 will-change-transform"
            style={{ transform: 'translate3d(0%, 0, 0)' }}
          >
            <span className="absolute top-1/2 -translate-y-1/2 start-0 translate-x-1/2 rtl:translate-x-1/2 ltr:-translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[var(--gold-soft)] border border-[var(--gold)] shadow-[0_0_8px_var(--gold)]" />
          </div>
        </div>

        {/* Main Content Row */}
        <div className="min-h-[68px] px-2 min-[360px]:px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-1.5 min-[360px]:gap-2.5">
          {/* Open Dedicated Full-Screen Player */}
          <button
            type="button"
            onClick={() => navigate('/now')}
            title={`فتح شاشة التشغيل الكاملة لسورة ${surahMeta?.name || currentRecitation.surahName}`}
            className="group min-w-0 flex-1 flex items-center gap-2 min-[360px]:gap-3 text-start cursor-pointer py-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <span className="sr-only">فتح شاشة التشغيل الكاملة — </span>
            {/* Frameless Mini Reciter Cutout + Surah Badge */}
            <span className="relative shrink-0 w-9 h-9 min-[360px]:w-12 min-[360px]:h-12 flex items-end justify-center overflow-visible">
              <img
                src={
                  !portraitFailed &&
                  reciterProfile.avatarUrl &&
                  /^(https?:\/\/|data:image\/|blob:)/i.test(reciterProfile.avatarUrl)
                    ? reciterProfile.avatarUrl
                    : reciterPortraitCutout
                }
                alt={reciterProfile.name || 'القارئ فريد حسين'}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-9 h-9 min-[360px]:w-12 min-[360px]:h-12 object-contain object-bottom select-none"
              />
              <span className="absolute -bottom-0.5 -start-0.5 min-w-[19px] h-[17px] px-1 rounded-full bg-[var(--primary-deep)] text-[var(--gold-soft)] text-xs font-semibold flex items-center justify-center tabular-nums shadow-xs">
                {surahNumberLabel}
              </span>
            </span>

            {/* Rich Surah + Live Progress Metadata */}
            <span className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-amiri text-[15px] sm:text-base font-bold text-[var(--ink)] truncate leading-snug">
                  سورة {surahMeta?.name || currentRecitation.surahName}
                </span>

                {isPlaying && (
                  <span
                    aria-hidden="true"
                    className="inline-flex items-end gap-[2px] h-[11px] shrink-0"
                  >
                    <span className="w-[2.5px] rounded-full bg-[var(--gold)] nav-eq-bar-1" />
                    <span className="w-[2.5px] rounded-full bg-[var(--primary)] nav-eq-bar-2" />
                    <span className="w-[2.5px] rounded-full bg-[var(--gold)] nav-eq-bar-3" />
                  </span>
                )}

                <ChevronUpIcon
                  size={14}
                  className="text-[var(--gold)] shrink-0 opacity-80 group-hover:-translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>

              <span className="flex items-center gap-1 text-xs text-[var(--ink-2)] truncate tabular-nums">
                <span className="truncate font-medium text-[var(--primary)]/90 dark:text-[var(--gold-soft)]">
                  {reciterProfile.name || 'القارئ فريد حسين'}
                </span>
                <span aria-hidden="true">·</span>
                <span ref={clockRef} className="shrink-0 opacity-90">
                  {initialClock}
                </span>
                <span ref={ayahRef} className="shrink-0 text-[var(--gold)] font-semibold" />
              </span>
            </span>
          </button>

          {/* Tactile 3D Controls */}
          <div className="flex items-center gap-1 min-[360px]:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              className="btn-3d-emerald w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
            >
              {isPlaying ? (
                <PauseIcon size={18} />
              ) : (
                <PlayIcon size={18} className="ms-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNextSurah}
              aria-label="السورة التالية"
              className="miniplayer-ctrl-btn hidden min-[300px]:flex w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink)] hover:text-[var(--primary)] hover:border-[var(--primary)] items-center justify-center cursor-pointer shrink-0"
            >
              <SkipNextIcon size={16} />
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="إغلاق المشغّل المصغّر"
              title="إغلاق"
              className="miniplayer-ctrl-btn w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink-2)] hover:text-[var(--danger)] hover:border-[var(--danger)]/45 flex items-center justify-center cursor-pointer shrink-0"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
