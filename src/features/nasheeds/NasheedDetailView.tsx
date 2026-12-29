import React from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Music2,
  Pause,
  Play,
  Search,
  Share2,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  MunshidCollection,
  NasheedTrack,
  OnlineNasheedCollectionResult,
} from '../../services/nasheedsApi';
import { formatBytesArabic } from '../../services/externalAudioCache';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import type { DigitsMode } from '../../types';
import { EmptyState, Surface } from '../../design/ui';

export interface NasheedDetailViewProps {
  selectedMunshid: MunshidCollection | null;
  customCollection: OnlineNasheedCollectionResult | null;
  digitsMode: DigitsMode;
  tracks: NasheedTrack[];
  filteredTracks: NasheedTrack[];
  tracksLoading: boolean;
  tracksError: string | null;
  tracksFromCache: boolean;
  trackFilterQuery: string;
  onTrackFilterChange: (q: string) => void;
  favoriteSet: Set<string>;
  onToggleFavorite: (id: string) => void;
  activeTrack: NasheedTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  savedUrlSet: Set<string>;
  downloadingUrls: Record<string, boolean>;
  downloadProgress: Record<string, number>;
  onRetry: () => void;
  onPlayTrack: (track: NasheedTrack, playlist: NasheedTrack[]) => void;
  onDownloadTrack: (track: NasheedTrack, e?: React.MouseEvent) => void;
  onShareTrack: (track: NasheedTrack, e?: React.MouseEvent) => void;
}

export const NasheedDetailView: React.FC<NasheedDetailViewProps> = ({
  selectedMunshid,
  customCollection,
  digitsMode,
  tracks,
  filteredTracks,
  tracksLoading,
  tracksError,
  tracksFromCache,
  trackFilterQuery,
  onTrackFilterChange,
  favoriteSet,
  onToggleFavorite,
  activeTrack,
  isPlaying,
  isBuffering,
  savedUrlSet,
  downloadingUrls,
  downloadProgress,
  onRetry,
  onPlayTrack,
  onDownloadTrack,
  onShareTrack,
}) => (
  <div className="space-y-4">
    <Surface
      variant="elevated"
      padding="md"
      className="rounded-lg border-[var(--gold)]/28 flex items-start justify-between gap-3"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span
          className={`w-13 h-13 rounded-lg flex items-center justify-center font-amiri text-2xl font-bold shrink-0 border ${
            selectedMunshid?.accent === 'gold'
              ? 'bg-gradient-to-br from-[var(--gold)]/20 to-[var(--gold)]/8 text-[var(--gold)] border-[var(--gold)]/35'
              : 'bg-gradient-to-br from-[var(--primary)]/16 to-[var(--primary)]/6 text-[var(--primary)] border-[var(--primary)]/25'
          }`}
        >
          {selectedMunshid?.letter || <Music2 className="w-6 h-6" />}
        </span>
        <div className="min-w-0 space-y-0.5">
          <h2 className="font-amiri text-2xl font-bold text-[var(--ink)] truncate">
            {selectedMunshid?.name || customCollection?.title}
          </h2>
          <p className="text-xs text-[var(--ink-2)] leading-relaxed">
            {selectedMunshid?.description ||
              customCollection?.creator ||
              'مجموعة صوتية من الأرشيف الإسلامي'}
          </p>
          {tracks.length > 0 && (
            <p className="text-xs font-semibold text-[var(--primary)] tabular-nums pt-0.5">
              {toArabicDigits(tracks.length, digitsMode)} نشيد متاح للاستماع والتنزيل داخل التطبيق
              {tracksFromCache ? ' · محفوظة محليًا لسرعة الفتح' : ''}
            </p>
          )}
        </div>
      </div>

      {selectedMunshid && (
        <button
          type="button"
          onClick={() => onToggleFavorite(selectedMunshid.id)}
          aria-label={favoriteSet.has(selectedMunshid.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          aria-pressed={favoriteSet.has(selectedMunshid.id)}
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
            favoriteSet.has(selectedMunshid.id)
              ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
          }`}
        >
          <Heart
            className="w-4 h-4"
            fill={favoriteSet.has(selectedMunshid.id) ? 'currentColor' : 'none'}
          />
        </button>
      )}
    </Surface>

    {/* Track filter */}
    {tracks.length > 0 && (
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={trackFilterQuery}
          onChange={(e) => onTrackFilterChange(e.target.value)}
          placeholder="ابحث داخل أناشيد هذا المنشد..."
          aria-label="بحث داخل الأناشيد"
            className="w-full min-h-[44px] ps-10 pe-12 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
        />
        {trackFilterQuery && (
          <button
            type="button"
            onClick={() => onTrackFilterChange('')}
            aria-label="مسح البحث"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--ink-2)] absolute end-0 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    )}

    {tracksLoading ? (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--ink-2)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
        <p className="text-sm font-medium">جارٍ جلب جميع أناشيد المنشد...</p>
      </div>
    ) : tracksError ? (
      <EmptyState
        icon={<WifiOff className="w-6 h-6" />}
        title="تعذّر تحميل الأناشيد"
        description={tracksError}
        actionLabel="إعادة المحاولة"
        onAction={onRetry}
      />
    ) : filteredTracks.length === 0 ? (
      <EmptyState
        icon={<Music2 className="w-6 h-6" />}
        title="لا توجد نتائج مطابقة"
        description="جرّب كلمة بحث مختلفة."
      />
    ) : (
      <div className="space-y-2">
        {filteredTracks.map((track) => {
          const isCurrent = activeTrack?.url === track.url;
          const isTrackPlaying = isCurrent && isPlaying;
          const isSaved = savedUrlSet.has(track.url);
          const isDl = Boolean(downloadingUrls[track.url]);
          const dlPct = downloadProgress[track.url] || 0;
          const sizeLabel = formatBytesArabic(track.sizeBytes);

          return (
            <Surface
              key={track.id}
              padding="sm"
              className={`rounded-lg flex items-center justify-between gap-2.5 transition-all ${
                isCurrent
                  ? 'border-[var(--gold)]/60 bg-[var(--primary-tint)]/35 shadow-[0_6px_18px_-10px_rgba(9,67,54,0.22)]'
                  : 'hover:border-[var(--gold)]/45'
              }`}
            >
              <button
                type="button"
                onClick={() => onPlayTrack(track, filteredTracks)}
                className="flex items-center gap-3 min-w-0 min-h-[44px] flex-1 text-start cursor-pointer"
              >
                <span
                  className={`w-10 h-10 rounded-md flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums border ${
                    isCurrent
                      ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-[var(--gold-soft)] border-[var(--gold)]/55'
                      : 'bg-[var(--surface-2)] text-[var(--primary)] border-[var(--line)]'
                  }`}
                >
                  {isTrackPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : isCurrent && isBuffering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Music2 className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <span className="block font-amiri text-base font-bold text-[var(--ink)] truncate leading-snug">
                    {track.title}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-[var(--ink-2)] tabular-nums">
                    {track.durationSec ? (
                      <span>{formatArabicClock(track.durationSec, digitsMode)}</span>
                    ) : null}
                    {sizeLabel ? (
                      <span>
                        {track.durationSec ? '· ' : ''}
                        {sizeLabel}
                      </span>
                    ) : null}
                    {isSaved && (
                      <span className="text-[var(--primary)] font-semibold">· محفوظة بدون نت</span>
                    )}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => onDownloadTrack(track, e)}
                  disabled={isDl}
                  aria-label={
                    isSaved
                      ? `حذف ${track.title} من التنزيلات`
                      : `تنزيل ${track.title} داخل التطبيق`
                  }
                  title={
                    isSaved ? 'محفوظة بدون نت — اضغط للحذف' : 'تنزيل للتشغيل بدون إنترنت'
                  }
                  className={`min-w-[44px] h-11 px-2.5 rounded-md border flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                    isSaved
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)]/35 text-[var(--primary)] hover:bg-[var(--danger-tint)] hover:text-[var(--danger)] hover:border-[var(--danger)]/35'
                      : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40'
                  }`}
                >
                  {isDl ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
                      <span className="tabular-nums text-xs">{dlPct}%</span>
                    </>
                  ) : isSaved ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => onShareTrack(track, e)}
                  aria-label={`مشاركة ${track.title}`}
                  title="مشاركة رابط النشيد"
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onPlayTrack(track, filteredTracks)}
                  aria-label={isTrackPlaying ? 'إيقاف مؤقت' : `تشغيل ${track.title}`}
                  className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                    isTrackPlaying
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--primary-tint)] text-[var(--primary)]'
                  }`}
                >
                  {isTrackPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ms-0.5" />
                  )}
                </button>
              </div>
            </Surface>
          );
        })}
      </div>
    )}
  </div>
);
