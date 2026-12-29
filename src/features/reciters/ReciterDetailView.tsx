import React from 'react';
import {
  CheckCircle2,
  Download,
  Headphones,
  Heart,
  Loader2,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  buildSurahAudioUrl,
  type Mp3QuranMoshaf,
  type Mp3QuranReciter,
} from '../../services/recitersApi';
import type { SURAHS_META } from '../../data/quranData';
import type { DigitsMode } from '../../types';
import { triggerHaptic } from '../../platform';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Chip, EmptyState, Surface } from '../../design/ui';

export interface ActiveReciterStream {
  reciter: Mp3QuranReciter;
  moshaf: Mp3QuranMoshaf;
  surahNumber: number;
  url: string;
}

export interface ReciterDetailViewProps {
  selectedReciter: Mp3QuranReciter;
  selectedMoshaf: Mp3QuranMoshaf;
  availableSurahs: Array<(typeof SURAHS_META)[number]>;
  filteredSurahs: Array<(typeof SURAHS_META)[number]>;
  surahFilterQuery: string;
  isFavorite: boolean;
  activeStream: ActiveReciterStream | null;
  isPlaying: boolean;
  isBuffering: boolean;
  savedUrlSet: Set<string>;
  downloadingUrls: Record<string, boolean>;
  downloadProgress: Record<string, number>;
  digitsMode: DigitsMode;
  hapticsEnabled: boolean;
  onToggleFavorite: (reciterId: number) => void;
  onSelectMoshaf: (moshafId: number) => void;
  onChangeSurahFilter: (val: string) => void;
  onPlaySurah: (reciter: Mp3QuranReciter, moshaf: Mp3QuranMoshaf, surahNumber: number) => void;
  onDownloadSurah: (
    reciter: Mp3QuranReciter,
    moshaf: Mp3QuranMoshaf,
    surahNumber: number,
    surahName: string
  ) => void;
}

export const ReciterDetailView: React.FC<ReciterDetailViewProps> = ({
  selectedReciter,
  selectedMoshaf,
  availableSurahs,
  filteredSurahs,
  surahFilterQuery,
  isFavorite,
  activeStream,
  isPlaying,
  isBuffering,
  savedUrlSet,
  downloadingUrls,
  downloadProgress,
  digitsMode,
  hapticsEnabled,
  onToggleFavorite,
  onSelectMoshaf,
  onChangeSurahFilter,
  onPlaySurah,
  onDownloadSurah,
}) => (
  <div className="space-y-4">
    <Surface variant="elevated" padding="md" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-12 h-12 rounded-md bg-[var(--primary-tint)] text-[var(--primary)] font-amiri text-2xl font-bold flex items-center justify-center shrink-0">
            {selectedReciter.letter || selectedReciter.name.charAt(0)}
          </span>
          <div className="min-w-0">
            <h2 className="font-amiri text-2xl font-bold text-[var(--ink)] truncate">
              {selectedReciter.name}
            </h2>
            <p className="text-xs text-[var(--ink-2)] tabular-nums">
              {toArabicDigits(selectedReciter.moshaf.length, digitsMode)} مصحف متاح
              <span className="mx-1.5" aria-hidden="true">·</span>
              {toArabicDigits(availableSurahs.length, digitsMode)} سورة في المصحف المختار
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(selectedReciter.id)}
          aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          aria-pressed={isFavorite}
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
            isFavorite
              ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-[var(--ink-2)]">
          اختر المصحف / الرواية:
        </p>
        <div className="flex flex-wrap gap-2">
          {selectedReciter.moshaf.map((m) => {
            const active = m.id === selectedMoshaf.id;
            return (
              <Chip
                key={m.id}
                active={active}
                onClick={() => {
                  triggerHaptic('light', hapticsEnabled);
                  onSelectMoshaf(m.id);
                }}
              >
                {m.name} ({toArabicDigits(m.surah_total, digitsMode)})
              </Chip>
            );
          })}
        </div>
      </div>
    </Surface>

    <div className="relative">
      <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={surahFilterQuery}
        onChange={(e) => onChangeSurahFilter(e.target.value)}
        placeholder="ابحث عن سورة داخل هذا المصحف..."
        aria-label="بحث عن سورة"
        className="w-full min-h-[44px] ps-10 pe-10 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
      />
      {surahFilterQuery && (
        <button
          type="button"
          onClick={() => onChangeSurahFilter('')}
          aria-label="مسح البحث"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--ink-2)] absolute end-0 top-1/2 -translate-y-1/2 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>

    {filteredSurahs.length === 0 ? (
      <EmptyState
        icon={<Headphones className="w-6 h-6" />}
        title="لا توجد سورة مطابقة"
        description="جرّب كتابة اسم السورة أو رقمها."
      />
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filteredSurahs.map((surah) => {
          const url = buildSurahAudioUrl(selectedMoshaf.server, surah.number);
          const isCurrent = activeStream?.url === url;
          const isTrackPlaying = isCurrent && isPlaying;

          return (
            <Surface
              key={surah.number}
              padding="sm"
              className={`flex items-center justify-between gap-2.5 transition-colors ${
                isCurrent ? 'border-[var(--primary)] bg-[var(--primary-tint)]/35' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onPlaySurah(selectedReciter, selectedMoshaf, surah.number)}
                className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
              >
                <span
                  className={`w-10 h-10 rounded-sm flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums ${
                    isCurrent
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface-2)] text-[var(--primary)]'
                  }`}
                >
                  {isTrackPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : isCurrent && isBuffering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    toArabicDigits(surah.number, digitsMode)
                  )}
                </span>
                <div className="min-w-0">
                  <span className="block font-amiri text-base font-bold text-[var(--ink)] truncate">
                    سورة {surah.name}
                  </span>
                  <span className="block text-xs text-[var(--ink-2)] tabular-nums">
                    {surah.revelationType} · {toArabicDigits(surah.ayahCount, digitsMode)} آية
                    {savedUrlSet.has(url) ? (
                      <span className="text-[var(--primary)] font-semibold"> · محفوظة بدون نت</span>
                    ) : null}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onDownloadSurah(selectedReciter, selectedMoshaf, surah.number, surah.name)
                  }
                  disabled={Boolean(downloadingUrls[url])}
                  aria-label={
                    savedUrlSet.has(url)
                      ? `حذف سورة ${surah.name} من التنزيلات`
                      : `تنزيل سورة ${surah.name} داخل التطبيق`
                  }
                  title={
                    savedUrlSet.has(url)
                      ? 'محفوظة بدون نت — اضغط للحذف'
                      : 'تنزيل للتشغيل بدون إنترنت'
                  }
                  className={`min-w-[44px] min-h-[44px] px-2 rounded-sm border flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                    savedUrlSet.has(url)
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)]/35 text-[var(--primary)] hover:bg-[var(--danger-tint)] hover:text-[var(--danger)] hover:border-[var(--danger)]/35'
                      : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)]'
                  }`}
                >
                  {downloadingUrls[url] ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
                      <span className="tabular-nums">{downloadProgress[url] || 0}%</span>
                    </>
                  ) : savedUrlSet.has(url) ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onPlaySurah(selectedReciter, selectedMoshaf, surah.number)}
                  aria-label={isTrackPlaying ? 'إيقاف مؤقت' : `تشغيل سورة ${surah.name}`}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center cursor-pointer"
                >
                  {isTrackPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              </div>
            </Surface>
          );
        })}
      </div>
    )}
  </div>
);
