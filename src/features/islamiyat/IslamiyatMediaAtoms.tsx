import React, { useEffect, useState } from 'react';
import { Flame, Headphones, Play } from 'lucide-react';
import type { YouTubeScholarChannel } from '../../services/islamiyatYouTube';
import { formatArabicClock } from '../../utils/arabicNumbers';
import type { DigitsMode } from '../../types';

export interface VideoThumbnailProps {
  src?: string;
  alt: string;
  durationSec?: number;
  digitsMode: DigitsMode;
  isAudioOnly?: boolean;
  isOffline?: boolean;
  isShort?: boolean;
  isNew?: boolean;
  className?: string;
}

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({
  src,
  alt,
  durationSec,
  digitsMode,
  isAudioOnly,
  isOffline,
  isShort,
  isNew,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#0A2E24] via-[#0F4234] to-[#061A14] flex items-center justify-center shrink-0 ${className}`}
    >
      {src && !imgFailed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-[#F0D794]/80">
          {isAudioOnly ? <Headphones className="w-6 h-6" /> : <Play className="w-6 h-6 fill-current" />}
        </div>
      )}

      <span className="absolute inset-0 bg-black/10 group-hover:bg-black/28 transition-colors flex items-center justify-center pointer-events-none">
        <span className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all">
          {isAudioOnly ? (
            <Headphones className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 fill-current ms-0.5" />
          )}
        </span>
      </span>

      {durationSec && durationSec > 0 ? (
        <span className="absolute bottom-1.5 start-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-xs font-semibold tabular-nums leading-none">
          {formatArabicClock(durationSec, digitsMode)}
        </span>
      ) : null}

      {isShort ? (
        <span className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded bg-[var(--primary-deep)] border border-[color-mix(in_srgb,var(--gold)_48%,transparent)] text-[var(--gold-soft)] text-xs font-semibold leading-none inline-flex items-center gap-0.5">
          <Flame className="w-2.5 h-2.5" />
          مقطع قصير
        </span>
      ) : isNew ? (
        <span className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold leading-none">
          جديد
        </span>
      ) : null}

      {isOffline ? (
        <span className="absolute top-1.5 end-1.5 px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold leading-none">
          محفوظة
        </span>
      ) : null}
    </div>
  );
};

export interface ScholarAvatarProps {
  channel?: YouTubeScholarChannel;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ScholarAvatar: React.FC<ScholarAvatarProps> = ({ channel, name, size = 'md' }) => {
  const dim =
    size === 'lg'
      ? 'w-14 h-14 text-2xl'
      : size === 'sm'
        ? 'w-7 h-7 text-xs'
        : 'w-9 h-9 text-sm';
  const letter = channel?.letter || (name || 'إ').trim().charAt(0) || 'إ';
  const bg = channel?.avatarBg || 'from-[#0E5A4A] to-[#062C24]';
  return (
    <span
      className={`${dim} rounded-full bg-gradient-to-br ${bg} text-[#F6E2A5] font-amiri font-bold flex items-center justify-center shrink-0 border border-[#F6E2A5]/30 select-none`}
      aria-hidden="true"
    >
      {letter}
    </span>
  );
};
