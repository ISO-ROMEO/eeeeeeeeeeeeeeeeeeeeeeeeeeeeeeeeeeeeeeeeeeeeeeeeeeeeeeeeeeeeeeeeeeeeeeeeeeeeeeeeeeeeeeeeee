import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  ChevronUp,
  Headphones,
  Music2,
  Pause,
  Play,
  SkipBack,
  Volume2,
  X,
} from 'lucide-react';
import { externalAudioEngine, type ExternalAudioSnapshot } from '../../engines';
import { formatArabicClock } from '../../utils/arabicNumbers';
import { useUserDataStore } from '../../stores';

/**
 * Persistent compact mini-player for external audio (Nasheeds, External Reciters,
 * Islamiyat Archive audio, and Shared audio links). Appears automatically when
 * the user navigates back to Home or any other screen so playback continues
 * smoothly with full controls.
 */
export const ExternalMiniPlayer: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);

  const [snap, setSnap] = useState<ExternalAudioSnapshot>(() =>
    externalAudioEngine.getSnapshot()
  );

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const clockRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    return externalAudioEngine.subscribe(setSnap);
  }, []);

  const track = snap.track;
  const onSourceRoute =
    Boolean(track) &&
    ((track!.kind === 'nasheed' && pathname.startsWith('/nasheeds')) ||
      (track!.kind === 'reciter' && pathname.startsWith('/reciters')) ||
      (track!.kind === 'archive' && pathname.startsWith('/islamiyat')) ||
      (track!.kind === 'shared' && pathname.startsWith('/shared')));

  const hidden =
    !track ||
    onSourceRoute ||
    pathname === '/now' ||
    pathname.startsWith('/reels');

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    if (!hidden) {
      root.dataset.miniPlayerOwner = 'external';
      root.style.setProperty('--miniplayer-height', '78px');
    } else if (root.dataset.miniPlayerOwner === 'external') {
      root.dataset.miniPlayerOwner = '';
      root.style.setProperty('--miniplayer-height', '0px');
    }
    return () => {
      if (root.dataset.miniPlayerOwner === 'external') {
        root.dataset.miniPlayerOwner = '';
        root.style.setProperty('--miniplayer-height', '0px');
      }
    };
  }, [hidden]);

  useEffect(() => {
    if (hidden) return undefined;
    return externalAudioEngine.subscribeTime((sec, dur) => {
      const total = dur > 0 ? dur : snap.duration;
      const ratio = total > 0 ? Math.min(1, Math.max(0, sec / total)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (clockRef.current) {
        clockRef.current.textContent =
          total > 0
            ? `${formatArabicClock(sec, digitsMode)} / ${formatArabicClock(total, digitsMode)}`
            : formatArabicClock(sec, digitsMode);
      }
    });
  }, [hidden, snap.duration, digitsMode]);

  if (hidden || !track) return null;

  const canNext = externalAudioEngine.canStep(1);
  const kindIcon =
    track.kind === 'nasheed' ? (
      <Music2 className="w-4.5 h-4.5" />
    ) : track.kind === 'reciter' ? (
      <Volume2 className="w-4.5 h-4.5" />
    ) : (
      <Headphones className="w-4.5 h-4.5" />
    );

  const kindLabel =
    track.kind === 'nasheed'
      ? 'الأناشيد'
      : track.kind === 'reciter'
        ? 'قُرّاء القرآن'
        : track.kind === 'archive'
          ? 'أرشيف إسلاميات'
          : 'صوت مشارك';

  const isMediaHubRoute =
    pathname.startsWith('/islamiyat') ||
    pathname.startsWith('/reciters') ||
    pathname.startsWith('/nasheeds');

  const bottomClass = isMediaHubRoute
    ? 'bottom-[max(0.75rem,var(--nav-pad-bottom))] lg:bottom-4'
    : 'bottom-[calc(66px+var(--nav-pad-bottom)+0.55rem)] sm:bottom-[calc(64px+var(--nav-pad-bottom)+0.65rem)] lg:bottom-3.5';

  return (
    <div
      role="region"
      aria-label="المشغّل الصوتي المستمر"
      className={`hide-when-keyboard pointer-events-none fixed ${bottomClass} inset-x-0 px-2.5 sm:px-6 lg:ps-[calc(var(--rail-width)+0.75rem)] lg:pe-4 transition-[padding-inline-start,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-20`}
    >
      <div className="pointer-events-auto relative max-w-[460px] sm:max-w-[700px] lg:max-w-4xl mx-auto rounded-lg overflow-hidden miniplayer-3d-card">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-6 h-px z-10 bg-gradient-to-r from-transparent via-[var(--gold-soft)]/70 to-transparent"
        />
        <div className="relative h-[3.5px] w-full bg-[var(--surface-2)]/90" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="progress-scale-fill h-full w-full bg-gradient-to-l from-[var(--gold)] via-[var(--primary)] to-[var(--primary-deep)]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="min-h-[68px] px-2 min-[360px]:px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-1.5 min-[360px]:gap-2.5">
          <button
            type="button"
            onClick={() => navigate(track.sourceRoute)}
            title={`العودة إلى ${kindLabel}`}
            className="group min-w-0 flex-1 flex items-center gap-3 text-start cursor-pointer py-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          >
            <span className="w-10 h-10 rounded-md bg-[var(--primary-tint)] border border-[var(--gold)]/30 text-[var(--primary)] flex items-center justify-center shrink-0">
              {kindIcon}
            </span>

            <span className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-amiri text-[15px] sm:text-base font-bold text-[var(--ink)] truncate leading-snug">
                  {track.title}
                </span>
                {snap.isPlaying && (
                  <span
                    aria-hidden="true"
                    className="inline-flex items-end gap-[2px] h-[11px] shrink-0"
                  >
                    <span className="w-[2.5px] rounded-full bg-[var(--gold)] nav-eq-bar-1" />
                    <span className="w-[2.5px] rounded-full bg-[var(--primary)] nav-eq-bar-2" />
                    <span className="w-[2.5px] rounded-full bg-[var(--gold)] nav-eq-bar-3" />
                  </span>
                )}
                <ChevronUp
                  className="w-3.5 h-3.5 text-[var(--gold)] shrink-0 opacity-80 group-hover:-translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>

              <span className="flex items-center gap-1 text-xs text-[var(--ink-2)] truncate tabular-nums">
                <span className="truncate font-medium text-[var(--primary)]/90 dark:text-[var(--gold-soft)]">
                  {track.artist}
                </span>
                <span aria-hidden="true">·</span>
                <span ref={clockRef} className="shrink-0 opacity-90">
                  {snap.duration > 0
                    ? `${formatArabicClock(externalAudioEngine.getCurrentTime(), digitsMode)} / ${formatArabicClock(snap.duration, digitsMode)}`
                    : kindLabel}
                </span>
                {snap.isOffline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0 text-[var(--gold)] font-semibold">بدون نت</span>
                  </>
                )}
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1 min-[360px]:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => externalAudioEngine.togglePlayPause()}
              aria-label={snap.isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="btn-3d-emerald w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
            >
              {snap.isPlaying ? (
                <Pause className="w-4.5 h-4.5 fill-current" />
              ) : (
                <Play className="w-4.5 h-4.5 fill-current ms-0.5" />
              )}
            </button>

            {canNext && (
              <button
                type="button"
                onClick={() => externalAudioEngine.step(1)}
                aria-label="المقطع التالي"
                className="miniplayer-ctrl-btn hidden min-[300px]:flex w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink)] hover:text-[var(--primary)] hover:border-[var(--primary)] items-center justify-center cursor-pointer shrink-0"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => externalAudioEngine.stopAndClose()}
              aria-label="إغلاق المشغّل الصوتي"
              title="إغلاق"
              className="miniplayer-ctrl-btn w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink-2)] hover:text-[var(--danger)] hover:border-[var(--danger)]/45 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
