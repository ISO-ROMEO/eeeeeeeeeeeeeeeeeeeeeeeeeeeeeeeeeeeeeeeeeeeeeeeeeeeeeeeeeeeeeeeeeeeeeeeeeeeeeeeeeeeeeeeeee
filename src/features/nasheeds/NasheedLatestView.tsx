import React, { useEffect, useState } from 'react';
import { Clock, Loader2, Music2, Play, RefreshCw, Sparkles, WifiOff } from 'lucide-react';
import type {
  LiveYouTubeNasheed,
  OnlineNasheedCollectionResult,
} from '../../services/nasheedsApi';
import { Button, EmptyState, Surface } from '../../design/ui';

function formatSafeArabicDate(raw?: string | number): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-EG');
}

const NasheedThumbImg: React.FC<{ src?: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span className="w-full h-full flex items-center justify-center bg-[var(--primary-tint)] text-[var(--primary)]">
        <Music2 className="w-8 h-8 opacity-75" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
};

export interface NasheedLatestViewProps {
  latestYt: LiveYouTubeNasheed[];
  latestArchive: OnlineNasheedCollectionResult[];
  latestLoading: boolean;
  onRefresh: () => void;
  onOpenVideo: (item: LiveYouTubeNasheed) => void;
  onOpenCollection: (item: OnlineNasheedCollectionResult) => void;
}

export const NasheedLatestView: React.FC<NasheedLatestViewProps> = ({
  latestYt,
  latestArchive,
  latestLoading,
  onRefresh,
  onOpenVideo,
  onOpenCollection,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[var(--gold)]" />
        <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">
          أحدث إصدارات المنشدين الرسميين الآن
        </h3>
      </div>
      <Button
        variant="secondary"
        size="sm"
        icon={<RefreshCw className={`w-3.5 h-3.5 ${latestLoading ? 'animate-spin' : ''}`} />}
        onClick={onRefresh}
        disabled={latestLoading}
      >
        تحديث الآن
      </Button>
    </div>

    {latestLoading && latestYt.length === 0 && latestArchive.length === 0 ? (
      <div className="py-12 flex flex-col items-center gap-3 text-[var(--ink-2)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
        <p className="text-sm">جارٍ جلب أحدث الأناشيد من القنوات الرسمية...</p>
      </div>
    ) : (
      <>
        {latestYt.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {latestYt.slice(0, 24).map((item) => (
              <Surface
                key={item.videoId}
                padding="none"
                className="rounded-lg overflow-hidden border-[var(--line)] hover:border-[var(--gold)]/60 transition-all hover:-translate-y-0.5 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenVideo(item)}
                  className="relative block aspect-video w-full overflow-hidden bg-[var(--surface-2)] text-start cursor-pointer group"
                >
                  <NasheedThumbImg src={item.thumbnailUrl} alt={item.title} />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current ms-0.5" />
                    </span>
                  </span>
                  {item.isNew && (
                    <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold">
                      جديد
                    </span>
                  )}
                </button>
                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenVideo(item)}
                    className="text-start cursor-pointer space-y-1 min-h-[44px]"
                  >
                    <p className="font-amiri text-base font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--ink-2)] truncate flex items-center gap-1.5">
                      <span>{item.author}</span>
                      {formatSafeArabicDate(item.publishedAt) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{formatSafeArabicDate(item.publishedAt)}</span>
                        </>
                      )}
                    </p>
                  </button>
                </div>
              </Surface>
            ))}
          </div>
        )}

        {latestArchive.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h4 className="font-amiri text-lg font-bold text-[var(--ink)]">
              أحدث المجموعات الصوتية (تنزيل MP3 مباشر)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {latestArchive.map((item) => (
                <Surface
                  key={item.identifier}
                  padding="sm"
                  className="rounded-lg hover:border-[var(--gold)]/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCollection(item)}
                    className="w-full flex items-center gap-3 text-start cursor-pointer min-w-0"
                  >
                    <span className="w-10 h-10 rounded-md bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                      <Music2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--ink)] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--ink-2)] truncate tabular-nums">
                        {item.creator || 'أرشيف إسلامي'}
                        {formatSafeArabicDate(item.addedDate)
                          ? ` · ${formatSafeArabicDate(item.addedDate)}`
                          : ''}
                      </p>
                    </div>
                  </button>
                </Surface>
              ))}
            </div>
          </div>
        )}

        {latestYt.length === 0 && latestArchive.length === 0 && (
          <EmptyState
            icon={<WifiOff className="w-6 h-6" />}
            title="تعذّر جلب أحدث الإصدارات الآن"
            description="تأكد من الاتصال بالإنترنت ثم اضغط تحديث الآن."
            actionLabel="إعادة المحاولة"
            onAction={onRefresh}
          />
        )}
      </>
    )}
  </div>
);
