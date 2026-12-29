import React from 'react';
import { Loader2, Pause, Play, Repeat, SkipBack, SkipForward, X } from 'lucide-react';
import type { DigitsMode } from '../../types';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import { Button, Slider } from '../../design/ui';
import type { ActiveReciterStream } from './ReciterDetailView';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export interface RecitersDockedPlayerProps {
  activeStream: ActiveReciterStream;
  activeSurahName: string;
  isPlayingOffline: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  autoPlayNext: boolean;
  playbackRate: number;
  currentTime: number;
  duration: number;
  digitsMode: DigitsMode;
  onStepTrack: (direction: 1 | -1) => void;
  onTogglePlayPause: () => void;
  onToggleAutoPlayNext: () => void;
  onChangePlaybackRate: (nextRate: number) => void;
  onClose: () => void;
  onSeek: (nextSec: number) => void;
  onJumpBy: (deltaSec: number) => void;
}

export const RecitersDockedPlayer: React.FC<RecitersDockedPlayerProps> = ({
  activeStream,
  activeSurahName,
  isPlayingOffline,
  isPlaying,
  isBuffering,
  autoPlayNext,
  playbackRate,
  currentTime,
  duration,
  digitsMode,
  onStepTrack,
  onTogglePlayPause,
  onToggleAutoPlayNext,
  onChangePlaybackRate,
  onClose,
  onSeek,
  onJumpBy,
}) => (
  <div
    className="hide-when-keyboard fixed bottom-[max(0.75rem,var(--nav-pad-bottom))] lg:bottom-4 start-2.5 end-2.5 sm:start-3 sm:end-3 lg:start-[calc(var(--rail-width)+1rem)] z-40"
    role="region"
    aria-label="مشغل القُرّاء المباشر"
  >
    <div className="max-w-3xl mx-auto rounded-md bg-[var(--surface)]/96 backdrop-blur-md transform-gpu border border-[var(--line-strong)] shadow-[var(--shadow-lg)] px-3 sm:px-4 py-2.5 sm:py-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
            سورة {activeSurahName}
          </p>
          <p className="text-xs text-[var(--ink-2)] truncate">
            {activeStream.reciter.name} · {activeStream.moshaf.name}
            {isPlayingOffline ? ' · تشغيل بدون إنترنت' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onStepTrack(-1)}
            aria-label="السورة السابقة"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <Button
            variant="primary"
            size="sm"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            className="!rounded-full !w-11 !h-11 !min-w-[44px] !min-h-[44px] !p-0"
          >
            {isBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </Button>
          <button
            type="button"
            onClick={() => onStepTrack(1)}
            aria-label="السورة التالية"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleAutoPlayNext}
            aria-label="تشغيل السورة التالية تلقائيًا"
            aria-pressed={autoPlayNext}
            className={`hidden min-[340px]:flex w-11 h-11 min-w-[44px] min-h-[44px] rounded-full items-center justify-center cursor-pointer border ${
              autoPlayNext
                ? 'bg-[var(--primary-tint)] border-[var(--primary)]/40 text-[var(--primary)]'
                : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const idx = SPEED_OPTIONS.indexOf(playbackRate);
              onChangePlaybackRate(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
            }}
            aria-label="سرعة التشغيل"
            className="hidden min-[380px]:inline-flex items-center justify-center btn-3d-secondary min-w-[44px] min-h-[44px] px-2 rounded-full text-xs font-semibold text-[var(--ink)] cursor-pointer tabular-nums"
          >
            {toArabicDigits(playbackRate, digitsMode)}×
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المشغل"
            className="btn-3d-secondary w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[var(--ink-2)] tabular-nums">
        <button
          type="button"
          onClick={() => onJumpBy(-15)}
          aria-label="رجوع 15 ثانية"
          className="hidden min-[340px]:inline-flex items-center justify-center btn-3d-secondary min-w-[44px] min-h-[44px] px-2 rounded-full text-xs font-semibold text-[var(--ink)] cursor-pointer shrink-0 tabular-nums"
        >
          -{toArabicDigits(15, digitsMode)}ث
        </button>
        <span className="min-w-[36px] text-center shrink-0">
          {formatArabicClock(currentTime, digitsMode)}
        </span>
        <Slider
          min={0}
          max={duration > 0 ? duration : 1}
          step={1}
          value={Math.min(currentTime, duration > 0 ? duration : 1)}
          disabled={duration <= 0}
          onChange={onSeek}
          ariaLabel="موضع التشغيل"
          className="flex-1"
        />
        <span className="min-w-[36px] text-center shrink-0">
          {formatArabicClock(duration, digitsMode)}
        </span>
        <button
          type="button"
          onClick={() => onJumpBy(15)}
          aria-label="تقديم 15 ثانية"
          className="hidden min-[340px]:inline-flex items-center justify-center btn-3d-secondary min-w-[44px] min-h-[44px] px-2 rounded-full text-xs font-semibold text-[var(--primary)] cursor-pointer shrink-0 tabular-nums"
        >
          +{toArabicDigits(15, digitsMode)}ث
        </button>
      </div>
    </div>
  </div>
);
