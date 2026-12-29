import React from 'react';
import {
  CheckCircle2,
  Download,
  Globe2,
  HardDrive,
  Headphones,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
  Video,
  WifiOff,
} from 'lucide-react';
import { externalAudioEngine } from '../../engines';
import {
  ISLAMIYAT_CATEGORY_LABELS,
  type IslamicEpisode,
  type IslamicScholar,
  type IslamiyatCategory,
  type OnlineScholarSearchResult,
  type VideoQualityOption,
} from '../../services/islamiyatApi';
import { formatBytesArabic } from '../../services/externalAudioCache';
import { toArabicDigits } from '../../utils/arabicNumbers';
import type { DigitsMode } from '../../types';
import { Button, Chip, EmptyState, Sheet, Surface } from '../../design/ui';
import { VideoThumbnail } from './IslamiyatMediaAtoms';

const ARCHIVE_CATEGORY_KEYS: IslamiyatCategory[] = [
  'all',
  'tafseer',
  'khutab',
  'seerah',
  'tajweed',
  'series',
  'offline',
  'favorites',
];

export interface IslamiyatArchiveViewProps {
  digitsMode: DigitsMode;
  archiveCategory: IslamiyatCategory;
  onSelectCategory: (cat: IslamiyatCategory) => void;
  savedItemsCount: number;
  savedAsEpisodes: IslamicEpisode[];
  savedUrlSet: Set<string>;
  archiveFavSet: Set<string>;
  filteredScholars: IslamicScholar[];
  onlineResults: OnlineScholarSearchResult[];
  selectedScholar: IslamicScholar | null;
  customCollection: OnlineScholarSearchResult | null;
  episodes: IslamicEpisode[];
  episodesLoading: boolean;
  episodesError: string | null;
  episodesFromCache: boolean;
  playerEpisode: IslamicEpisode | null;
  playerQuality: VideoQualityOption | null;
  playerSrc: string;
  playerLoading: boolean;
  playerOffline: boolean;
  playerError: string | null;
  autoPlayNext: boolean;
  onToggleAutoPlayNext: () => void;
  onBackToArchive: () => void;
  onRetrySource: (quality: VideoQualityOption) => void;
  onMediaError: () => void;
  onStepEpisode: (direction: 1 | -1) => void;
  onOpenDownloadTarget: (episode: IslamicEpisode) => void;
  onOpenScholar: (scholar: IslamicScholar, force?: boolean) => void;
  onOpenCustomCollection: (item: OnlineScholarSearchResult) => void;
  onOpenEpisode: (
    episode: IslamicEpisode,
    playlistContext?: IslamicEpisode[],
    preferredQuality?: VideoQualityOption
  ) => void;
  onRemoveSaved: (url: string) => void;
  onToggleFavorite: (scholarId: string, e?: React.MouseEvent) => void;
}

export const IslamiyatArchiveView: React.FC<IslamiyatArchiveViewProps> = ({
  digitsMode,
  archiveCategory,
  onSelectCategory,
  savedItemsCount,
  savedAsEpisodes,
  savedUrlSet,
  archiveFavSet,
  filteredScholars,
  onlineResults,
  selectedScholar,
  customCollection,
  episodes,
  episodesLoading,
  episodesError,
  episodesFromCache,
  playerEpisode,
  playerQuality,
  playerSrc,
  playerLoading,
  playerOffline,
  playerError,
  autoPlayNext,
  onToggleAutoPlayNext,
  onBackToArchive,
  onRetrySource,
  onMediaError,
  onStepEpisode,
  onOpenDownloadTarget,
  onOpenScholar,
  onOpenCustomCollection,
  onOpenEpisode,
  onRemoveSaved,
  onToggleFavorite,
}) => (
  <div className="space-y-4 max-w-6xl mx-auto">
    <Surface
      variant="elevated"
      padding="md"
      className="rounded-lg flex flex-wrap items-center justify-between gap-3"
    >
      <div>
        <h2 className="font-amiri text-xl font-bold text-[var(--ink)]">
          أرشيف التحميل بدون إنترنت (MP3 &amp; MP4)
        </h2>
        <p className="text-xs text-[var(--ink-2)] mt-0.5">
          مكتبة إضافية تتيح حفظ الدروس والصوتيات داخل التطبيق للاستماع بدون اتصال بالإنترنت.
        </p>
      </div>
      {(selectedScholar || customCollection || playerEpisode) && (
        <Button variant="secondary" size="sm" onClick={onBackToArchive}>
          العودة لقائمة الأرشيف
        </Button>
      )}
    </Surface>

    {playerEpisode && playerQuality ? (
      <div className="space-y-3">
        <div className="rounded-lg overflow-hidden bg-black border border-[var(--line)]">
          {playerLoading ? (
            <div className="aspect-video flex items-center justify-center text-white">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : playerError ? (
            <div className="aspect-video p-6 flex flex-col items-center justify-center gap-3 text-center text-white">
              <WifiOff className="w-8 h-8 text-[#F3DC99]" />
              <p className="text-sm">{playerError}</p>
              <Button variant="primary" size="sm" onClick={() => onRetrySource(playerQuality)}>
                إعادة المحاولة
              </Button>
            </div>
          ) : playerQuality.kind === 'video' ? (
            <video
              key={playerSrc}
              src={playerSrc}
              poster={playerEpisode.thumbnailUrl || undefined}
              controls
              autoPlay
              playsInline
              onEnded={() => {
                if (autoPlayNext) onStepEpisode(1);
              }}
              onError={onMediaError}
              className="w-full aspect-video bg-black"
            />
          ) : (
            <div className="aspect-video p-6 flex flex-col items-center justify-center gap-4 text-center bg-[#061813]">
              <Headphones className="w-12 h-12 text-[#F5DF9F]" />
              <div className="space-y-1">
                <p className="text-white font-semibold">{playerEpisode.title}</p>
                <p className="text-xs text-white/75">
                  يستمر التشغيل في الخلفية عند الرجوع للشاشة الرئيسية
                </p>
              </div>
              <ArchivePersistentAudioControl
                episode={playerEpisode}
                qualityUrl={playerQuality.url}
              />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-[var(--ink)]">{playerEpisode.title}</p>
            <p className="text-xs text-[var(--ink-2)]">
              {playerEpisode.scholarName}
              {playerOffline ? ' · يعمل بدون نت' : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoPlayNext}
              aria-pressed={autoPlayNext}
              className={`min-h-[44px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                autoPlayNext
                  ? 'bg-[var(--primary-tint)] border-[var(--primary)]/40 text-[var(--primary)]'
                  : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              تلقائي
            </button>
            <button
              type="button"
              onClick={() => onStepEpisode(-1)}
              aria-label="الحلقة السابقة"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-center cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepEpisode(1)}
              aria-label="الحلقة التالية"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-center cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <Button
              variant="primary"
              size="sm"
              icon={<Download className="w-4 h-4" />}
              onClick={() => onOpenDownloadTarget(playerEpisode)}
            >
              تنزيل
            </Button>
          </div>
        </div>
      </div>
    ) : selectedScholar || customCollection ? (
      episodesLoading ? (
        <div className="py-12 flex flex-col items-center gap-2 text-[var(--ink-2)]">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
          <span className="text-sm">جارٍ جلب الحلقات...</span>
        </div>
      ) : episodesError ? (
        <EmptyState
          icon={<WifiOff className="w-6 h-6" />}
          title="تعذّر تحميل الحلقات"
          description={episodesError}
          actionLabel="إعادة المحاولة"
          onAction={() => {
            if (selectedScholar) onOpenScholar(selectedScholar, true);
            else if (customCollection) onOpenCustomCollection(customCollection);
          }}
        />
      ) : (
        <div className="space-y-2">
          {episodesFromCache ? (
            <p className="text-xs text-[var(--ink-2)]">تم التحميل من الذاكرة السريعة</p>
          ) : null}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {episodes.map((ep) => {
              const hasSaved = ep.qualities.some((q) => savedUrlSet.has(q.url));
              return (
                <div
                  key={ep.id}
                  className="group rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--line)] flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onOpenEpisode(ep, episodes)}
                    className="text-start cursor-pointer"
                  >
                    <VideoThumbnail
                      src={ep.thumbnailUrl}
                      alt={ep.title}
                      durationSec={ep.durationSec}
                      digitsMode={digitsMode}
                      isAudioOnly={ep.qualities.every((q) => q.kind === 'audio')}
                      isOffline={hasSaved}
                      className="w-full aspect-video"
                    />
                  </button>
                  <div className="p-3 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEpisode(ep, episodes)}
                      className="min-w-0 flex-1 text-start cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[var(--ink)] line-clamp-2">
                        {ep.title}
                      </p>
                      <p className="text-xs text-[var(--ink-2)] truncate mt-0.5">
                        {ep.scholarName}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDownloadTarget(ep)}
                      aria-label={`تنزيل ${ep.title}`}
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {hasSaved ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )
    ) : (
      <>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {ARCHIVE_CATEGORY_KEYS.map((key) => (
            <Chip
              key={key}
              active={archiveCategory === key}
              onClick={() => onSelectCategory(key)}
            >
              {ISLAMIYAT_CATEGORY_LABELS[key]}
              {key === 'offline' ? ` (${toArabicDigits(savedItemsCount, digitsMode)})` : ''}
            </Chip>
          ))}
        </div>

        {archiveCategory === 'offline' ? (
          savedAsEpisodes.length === 0 ? (
            <EmptyState
              icon={<HardDrive className="w-6 h-6" />}
              title="لا توجد ملفات محفوظة بدون نت بعد"
              description="افتح أي سلسلة واضغط زر التنزيل لحفظ الصوت (MP3) أو الفيديو داخل التطبيق."
              actionLabel="تصفّح الأرشيف"
              onAction={() => onSelectCategory('all')}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedAsEpisodes.map((ep) => {
                const q = ep.qualities[0];
                return (
                  <div
                    key={ep.id}
                    className="group rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--line)] flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEpisode(ep, savedAsEpisodes, q)}
                      className="text-start cursor-pointer"
                    >
                      <VideoThumbnail
                        src={ep.thumbnailUrl}
                        alt={ep.title}
                        durationSec={ep.durationSec}
                        digitsMode={digitsMode}
                        isAudioOnly={q.kind === 'audio'}
                        isOffline
                        className="w-full aspect-video"
                      />
                    </button>
                    <div className="p-3 flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold line-clamp-2 flex-1">{ep.title}</p>
                      <button
                        type="button"
                        onClick={() => onRemoveSaved(q.url)}
                        aria-label={`حذف ${ep.title}`}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-center shrink-0 cursor-pointer text-[var(--danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredScholars.map((s) => (
              <div
                key={s.id}
                className="group rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--line)] flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenScholar(s)}
                  className="text-start cursor-pointer"
                >
                  <VideoThumbnail
                    src={
                      s.identifiers[0]
                        ? `https://archive.org/services/img/${encodeURIComponent(s.identifiers[0])}`
                        : ''
                    }
                    alt={s.name}
                    digitsMode={digitsMode}
                    isAudioOnly={s.id === 'nour-eldin-misallati'}
                    className="w-full aspect-video"
                  />
                </button>
                <div className="p-3 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenScholar(s)}
                    className="min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <h3 className="font-amiri text-lg font-bold text-[var(--ink)] truncate">
                      {s.name}
                    </h3>
                    <p className="text-xs font-semibold text-[var(--gold)] truncate">
                      {s.seriesTitle}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onToggleFavorite(s.id, e)}
                    aria-label={archiveFavSet.has(s.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    aria-pressed={archiveFavSet.has(s.id)}
                    className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                      archiveFavSet.has(s.id) ? 'text-[var(--danger)]' : 'text-[var(--ink-2)]'
                    }`}
                  >
                    <Heart
                      className="w-4 h-4"
                      fill={archiveFavSet.has(s.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {onlineResults.length > 0 ? (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-[var(--gold)]" />
              نتائج البحث في الأرشيف
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {onlineResults.map((item) => (
                <button
                  key={item.identifier}
                  type="button"
                  onClick={() => onOpenCustomCollection(item)}
                  className="group rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--line)] text-start cursor-pointer"
                >
                  <VideoThumbnail
                    src={item.thumbnailUrl}
                    alt={item.title}
                    digitsMode={digitsMode}
                    className="w-full aspect-video"
                  />
                  <div className="p-3">
                    <p className="text-sm font-semibold line-clamp-2">{item.title}</p>
                    <p className="text-xs text-[var(--ink-2)] truncate">{item.creator}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </>
    )}
  </div>
);

export interface IslamiyatDownloadSheetProps {
  target: IslamicEpisode | null;
  savedUrlSet: Set<string>;
  downloadingUrls: Record<string, boolean>;
  downloadProgress: Record<string, number>;
  onClose: () => void;
  onSelectQuality: (episode: IslamicEpisode, quality: VideoQualityOption) => void;
}

export const IslamiyatDownloadSheet: React.FC<IslamiyatDownloadSheetProps> = ({
  target,
  savedUrlSet,
  downloadingUrls,
  downloadProgress,
  onClose,
  onSelectQuality,
}) => (
  <Sheet open={Boolean(target)} onClose={onClose} title="اختيار الدقة والتنزيل">
    {target ? (
      <div className="space-y-3">
        <div>
          <p className="font-amiri text-lg font-bold text-[var(--ink)]">{target.title}</p>
          <p className="text-xs text-[var(--ink-2)]">{target.scholarName}</p>
        </div>
        <div className="space-y-2">
          {target.qualities.map((q) => {
            const isSaved = savedUrlSet.has(q.url);
            const isDl = Boolean(downloadingUrls[q.url]);
            const pct = downloadProgress[q.url] || 0;
            return (
              <button
                key={q.id}
                type="button"
                disabled={isDl}
                onClick={() => onSelectQuality(target, q)}
                className={`w-full p-3 rounded-md border flex items-center justify-between gap-3 text-start cursor-pointer ${
                  isSaved
                    ? 'bg-[var(--primary-tint)]/60 border-[var(--primary)]/40'
                    : 'bg-[var(--surface)] border-[var(--line)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {q.kind === 'audio' ? (
                    <Headphones className="w-5 h-5 text-[var(--gold)] shrink-0" />
                  ) : (
                    <Video className="w-5 h-5 text-[var(--primary)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{q.label}</p>
                    <p className="text-xs text-[var(--ink-2)] tabular-nums">
                      {formatBytesArabic(q.sizeBytes) || 'حجم غير محدد'}
                    </p>
                  </div>
                </div>
                {isDl ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] tabular-nums">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {pct}%
                  </span>
                ) : isSaved ? (
                  <CheckCircle2 className="w-5 h-5 text-[var(--primary)]" />
                ) : (
                  <Download className="w-4 h-4 text-[var(--primary)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    ) : null}
  </Sheet>
);

const ArchivePersistentAudioControl: React.FC<{
  episode: IslamicEpisode;
  qualityUrl: string;
}> = ({ episode, qualityUrl }) => {
  const [snap, setSnap] = React.useState(() => externalAudioEngine.getSnapshot());
  React.useEffect(() => externalAudioEngine.subscribe(setSnap), []);
  const isCurrent = snap.track?.url === qualityUrl;
  const isPlaying = isCurrent && snap.isPlaying;

  return (
    <button
      type="button"
      onClick={() => {
        if (isCurrent) {
          externalAudioEngine.togglePlayPause();
        } else {
          void externalAudioEngine.playTrack({
            id: episode.id,
            kind: 'archive',
            title: episode.title,
            artist: episode.scholarName,
            subtitle: 'أرشيف إسلاميات',
            url: qualityUrl,
            sourceRoute: '/islamiyat',
            durationHintSec: episode.durationSec,
          });
        }
      }}
      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5DF9F] text-[#061813] text-sm font-semibold cursor-pointer hover:opacity-90 transition-opacity"
    >
      {isPlaying ? (
        <>
          <Pause className="w-4 h-4 fill-current" />
          <span>إيقاف مؤقت</span>
        </>
      ) : (
        <>
          <Play className="w-4 h-4 fill-current" />
          <span>{isCurrent ? 'استئناف التشغيل' : 'تشغيل مستمر'}</span>
        </>
      )}
    </button>
  );
};
