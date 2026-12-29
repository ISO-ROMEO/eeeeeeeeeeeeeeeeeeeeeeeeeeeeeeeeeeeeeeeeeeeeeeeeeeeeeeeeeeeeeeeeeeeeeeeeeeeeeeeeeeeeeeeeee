import React from 'react';
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Share2,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import type { LiveYouTubeNasheed, NasheedTrack } from '../../services/nasheedsApi';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import { buildUniversalShareUrl } from '../../utils/universalShare';
import type { DigitsMode } from '../../types';
import { Button, Sheet, Slider } from '../../design/ui';
import { SakinaVideoPlayer } from '../../components/SakinaVideoPlayer';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export interface NasheedDockedPlayerProps {
  track: NasheedTrack;
  digitsMode: DigitsMode;
  isPlaying: boolean;
  isBuffering: boolean;
  isPlayingOffline: boolean;
  currentTime: number;
  duration: number;
  autoPlayNext: boolean;
  playbackRate: number;
  onStepTrack: (dir: 1 | -1) => void;
  onTogglePlayPause: () => void;
  onToggleAutoPlayNext: () => void;
  onChangeSpeed: (rate: number) => void;
  onShare: (track: NasheedTrack, e?: React.MouseEvent) => void;
  onClose: () => void;
  onSeek: (nextSec: number) => void;
  onJumpBy: (deltaSec: number) => void;
}

export const NasheedDockedPlayer: React.FC<NasheedDockedPlayerProps> = ({
  track,
  digitsMode,
  isPlaying,
  isBuffering,
  isPlayingOffline,
  currentTime,
  duration,
  autoPlayNext,
  playbackRate,
  onStepTrack,
  onTogglePlayPause,
  onToggleAutoPlayNext,
  onChangeSpeed,
  onShare,
  onClose,
  onSeek,
  onJumpBy,
}) => (
  <div
    className="hide-when-keyboard fixed bottom-[max(0.75rem,var(--nav-pad-bottom))] lg:bottom-4 start-3 end-3 lg:start-[calc(var(--rail-width)+1rem)] z-40"
    role="region"
    aria-label="مشغل الأناشيد الإسلامية"
  >
    <div className="max-w-3xl mx-auto rounded-lg bg-[var(--surface)]/96 backdrop-blur-md transform-gpu border border-[var(--gold)]/35 shadow-[var(--shadow-lg)] px-3.5 py-2.5 space-y-1.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
            {track.title}
          </p>
          <p className="text-xs text-[var(--ink-2)] truncate">
            {track.artist}
            {isPlayingOffline ? ' · تشغيل بدون إنترنت' : ' · بث أون لاين'}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1 shrink-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onStepTrack(-1)}
            aria-label="النشيد السابق"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <Button
            variant="primary"
            size="sm"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            className="!rounded-full !w-11 !h-11 !min-w-[44px] !min-h-[44px] !p-0 shrink-0"
          >
            {isBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ms-0.5" />
            )}
          </Button>
          <button
            type="button"
            onClick={() => onStepTrack(1)}
            aria-label="النشيد التالي"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleAutoPlayNext}
            aria-label="تشغيل تلقائي للتالي"
            aria-pressed={autoPlayNext}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 cursor-pointer border ${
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
              onChangeSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
            }}
            aria-label="سرعة التشغيل"
            className="btn-3d-secondary min-w-[44px] h-11 px-2 rounded-full text-xs font-semibold text-[var(--ink)] shrink-0 cursor-pointer tabular-nums"
          >
            {toArabicDigits(playbackRate, digitsMode)}×
          </button>
          <button
            type="button"
            onClick={(e) => onShare(track, e)}
            aria-label="مشاركة النشيد"
            title="مشاركة رابط النشيد"
            className="btn-3d-secondary w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المشغل"
            className="btn-3d-secondary w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)] tabular-nums">
        <button
          type="button"
          onClick={() => onJumpBy(-15)}
          aria-label="رجوع 15 ثانية"
          className="btn-3d-secondary min-h-[44px] min-w-[44px] px-2.5 rounded-full text-xs font-semibold text-[var(--ink)] cursor-pointer shrink-0 tabular-nums"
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
          className="btn-3d-secondary min-h-[44px] min-w-[44px] px-2.5 rounded-full text-xs font-semibold text-[var(--primary)] cursor-pointer shrink-0 tabular-nums"
        >
          +{toArabicDigits(15, digitsMode)}ث
        </button>
      </div>
    </div>
  </div>
);

export interface NasheedVideoSheetProps {
  item: LiveYouTubeNasheed | null;
  onClose: () => void;
  onShare: (item: LiveYouTubeNasheed, e?: React.MouseEvent) => void;
}

export const NasheedVideoSheet: React.FC<NasheedVideoSheetProps> = ({
  item,
  onClose,
  onShare,
}) => (
  <Sheet open={Boolean(item)} onClose={onClose} title={item?.title || 'تشغيل النشيد'}>
    {item && (
      <div className="space-y-3">
        <SakinaVideoPlayer
          videoId={item.videoId}
          title={item.title}
          author={item.author}
          channelKey={`nasheed:${item.channelId || item.author}`}
          kind="nasheed"
          thumbnailUrl={item.thumbnailUrl}
          watchUrl={buildUniversalShareUrl({
            type: 'nasheed',
            title: item.title,
            author: item.author,
            videoId: item.videoId,
          })}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--ink)] truncate">{item.author}</p>
            {item.publishedAt && (
              <p className="text-xs text-[var(--ink-2)]">
                تاريخ النشر: {new Date(item.publishedAt).toLocaleDateString('ar-EG')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => onShare(item, e)}
              className="min-h-[44px] px-3.5 rounded-md bg-[var(--primary-tint)] border border-[var(--gold)]/35 text-xs font-semibold text-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة الرابط</span>
            </button>
          </div>
        </div>
      </div>
    )}
  </Sheet>
);
