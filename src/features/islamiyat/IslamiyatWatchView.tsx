import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BellOff,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Minimize2,
  Share2,
} from 'lucide-react';
import { SakinaVideoPlayer } from '../../components/SakinaVideoPlayer';
import {
  VERIFIED_CHANNEL_BY_ID,
  formatArabicRelativeTime,
  formatArabicViews,
  type YouTubeVideoItem,
} from '../../services/islamiyatYouTube';
import { buildUniversalShareUrl } from '../../utils/universalShare';
import { toArabicDigits } from '../../utils/arabicNumbers';
import type { DigitsMode } from '../../types';
import { ScholarAvatar, VideoThumbnail } from './IslamiyatMediaAtoms';

export interface IslamiyatWatchViewProps {
  video: YouTubeVideoItem;
  suggestedVideos: YouTubeVideoItem[];
  digitsMode: DigitsMode;
  subscribedSet: Set<string>;
  watchLaterSet: Set<string>;
  descExpanded: boolean;
  onToggleDesc: () => void;
  onBack: () => void;
  onSelectChannel: (channelId: string) => void;
  onToggleSubscribe: (channelId: string, e?: React.MouseEvent) => void;
  onToggleWatchLater: (video: YouTubeVideoItem, e?: React.MouseEvent) => void;
  onShare: (video: YouTubeVideoItem, e?: React.MouseEvent) => void;
  onMinimize: (video: YouTubeVideoItem) => void;
  onSelectVideo: (video: YouTubeVideoItem) => void;
}

export const IslamiyatWatchView: React.FC<IslamiyatWatchViewProps> = ({
  video,
  suggestedVideos,
  digitsMode,
  subscribedSet,
  watchLaterSet,
  descExpanded,
  onToggleDesc,
  onBack,
  onSelectChannel,
  onToggleSubscribe,
  onToggleWatchLater,
  onShare,
  onMinimize,
  onSelectVideo,
}) => {
  const ch = VERIFIED_CHANNEL_BY_ID.get(video.channelId);
  const isSub = subscribedSet.has(video.channelId);
  const inWatchLater = watchLaterSet.has(video.videoId);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start max-w-[1440px] mx-auto">
      <div className="space-y-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          العودة إلى قائمة الفيديوهات
        </button>

        {/* Custom Sakina Theater Player */}
        <SakinaVideoPlayer
          videoId={video.videoId}
          title={video.title}
          author={video.author}
          thumbnailUrl={video.thumbnailUrl}
          channelKey={`islamiyat:${video.channelId}`}
          kind="islamiyat"
          watchUrl={buildUniversalShareUrl({
            type: 'video',
            videoId: video.videoId,
            title: video.title,
            author: video.author,
          })}
          onMinimize={() => onMinimize(video)}
        />

        {/* Title */}
        <h1 className="text-lg sm:text-xl font-semibold text-[var(--ink)] leading-snug">
          {video.title}
        </h1>

        {/* Channel Bar + Subscribe + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-[var(--line)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectChannel(video.channelId)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer text-start"
            >
              <ScholarAvatar channel={ch} name={video.author} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)] flex items-center gap-1 truncate">
                  <span className="truncate">{ch?.name || video.author}</span>
                  <BadgeCheck className="w-4 h-4 text-[var(--primary)] shrink-0" />
                </p>
                <p className="text-xs text-[var(--ink-2)] truncate">
                  {ch ? `${ch.origin} · ${ch.specialty}` : 'قناة إسلامية رسمية موثقة'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => onToggleSubscribe(video.channelId, e)}
              className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0 ${
                isSub
                  ? 'bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--line)] hover:opacity-85'
                  : 'bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-90'
              }`}
            >
              {isSub ? (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  مشترك
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  اشتراك
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onMinimize(video)}
              className="h-9 px-3.5 rounded-full bg-[var(--primary-tint)] border border-[var(--primary)]/35 text-[var(--primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              نافذة صغيرة
            </button>

            <button
              type="button"
              onClick={(e) => onToggleWatchLater(video, e)}
              className={`h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                inWatchLater
                  ? 'bg-[var(--primary-tint)] border-[var(--primary)]/40 text-[var(--primary)]'
                  : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]'
              }`}
            >
              {inWatchLater ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              {inWatchLater ? 'محفوظ' : 'المشاهدة لاحقاً'}
            </button>

            <button
              type="button"
              onClick={(e) => onShare(video, e)}
              className="h-9 px-3.5 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              مشاركة
            </button>

            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              المصدر الأصلي
            </a>
          </div>
        </div>

        {/* Expandable Description Box */}
        <div
          onClick={onToggleDesc}
          className="rounded-lg bg-[var(--surface-2)] border border-[var(--line)] p-3.5 cursor-pointer space-y-1.5"
        >
          <p className="text-xs font-semibold text-[var(--ink)] tabular-nums">
            {formatArabicViews(video.views, digitsMode)} ·{' '}
            {formatArabicRelativeTime(video.publishedAt, digitsMode)}
          </p>
          <p
            className={`text-xs sm:text-[13px] text-[var(--ink-2)] whitespace-pre-wrap leading-relaxed ${
              descExpanded ? '' : 'line-clamp-3'
            }`}
          >
            {video.description || 'مقطع إسلامي موثّق ضمن مكتبة إسلاميات.'}
          </p>
          <span className="text-xs font-semibold text-[var(--primary)]">
            {descExpanded ? 'عرض أقل' : 'عرض المزيد'}
          </span>
        </div>
      </div>

      {/* Suggested Videos Sidebar */}
      <aside className="space-y-2.5" aria-label="فيديوهات مقترحة">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--ink)]">مقترح لك</h2>
          <span className="text-xs text-[var(--ink-2)] tabular-nums">
            {toArabicDigits(suggestedVideos.length, digitsMode)} فيديو
          </span>
        </div>
        <div className="space-y-2.5 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:pe-1">
          {suggestedVideos.map((v) => {
            const suggestedCh = VERIFIED_CHANNEL_BY_ID.get(v.channelId);
            return (
              <button
                key={v.videoId}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="group w-full flex items-start gap-2.5 text-start cursor-pointer rounded-md p-1 hover:bg-[var(--surface-2)] transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnailUrl}
                  alt={v.title}
                  durationSec={v.durationSec}
                  digitsMode={digitsMode}
                  isShort={v.isShort}
                  className="w-36 aspect-video rounded-lg shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1 py-0.5">
                  <p className="text-[12.5px] font-semibold text-[var(--ink)] line-clamp-2 leading-snug">
                    {v.title}
                  </p>
                  <p className="text-xs text-[var(--ink-2)] truncate flex items-center gap-1">
                    <span className="truncate">{suggestedCh?.name || v.author}</span>
                    <BadgeCheck className="w-3 h-3 text-[var(--primary)] shrink-0" />
                  </p>
                  <p className="text-xs text-[var(--ink-2)] tabular-nums truncate">
                    {formatArabicRelativeTime(v.publishedAt, digitsMode)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
