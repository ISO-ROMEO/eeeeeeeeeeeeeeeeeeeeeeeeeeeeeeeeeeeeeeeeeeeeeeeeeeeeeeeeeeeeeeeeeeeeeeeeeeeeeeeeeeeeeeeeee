import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DigitsMode } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { triggerHaptic } from '../../platform';

export interface ReaderPageNavDeckProps {
  position: 'top' | 'bottom';
  activePage: number;
  startPage: number;
  endPage: number;
  digitsMode: DigitsMode;
  hapticsEnabled: boolean;
  onSelectPage: (page: number) => void;
  onOpenPagePicker: () => void;
}

export const ReaderPageNavDeck: React.FC<ReaderPageNavDeckProps> = ({
  position,
  activePage,
  startPage,
  endPage,
  digitsMode,
  hapticsEnabled,
  onSelectPage,
  onOpenPagePicker,
}) => {
  const canPrev = activePage > startPage;
  const canNext = activePage < endPage;
  const prevPageNum = Math.max(startPage, activePage - 1);
  const nextPageNum = Math.min(endPage, activePage + 1);

  return (
    <div
      className={`grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 p-2 rounded-lg bg-[var(--surface)]/95 border border-[var(--gold)]/38 shadow-[0_8px_22px_-12px_rgba(6,28,22,0.22)] ${
        position === 'bottom' ? 'mt-1' : ''
      }`}
    >
      {/* Previous Page — Right side in RTL */}
      <button
        type="button"
        disabled={!canPrev}
        aria-label={canPrev ? `الصفحة السابقة (ص ${prevPageNum})` : 'لا توجد صفحة سابقة'}
        onClick={() => {
          triggerHaptic('light', hapticsEnabled);
          onSelectPage(prevPageNum);
          if (position === 'bottom') window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="miniplayer-ctrl-btn min-h-[50px] px-2.5 sm:px-3.5 py-1.5 rounded-md flex items-center justify-start gap-2 text-start text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0"
      >
        <span className="w-7 h-7 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
          <ChevronRight className="w-4.5 h-4.5" strokeWidth={2.4} />
        </span>
        <span className="min-w-0 flex flex-col leading-tight">
          <span className="text-xs sm:text-xs font-semibold truncate">
            الصفحة السابقة
          </span>
          <span className="text-xs font-medium text-[var(--ink-2)] tabular-nums truncate">
            {canPrev
              ? `ص ${toArabicDigits(prevPageNum, digitsMode)}`
              : 'بداية السورة'}
          </span>
        </span>
      </button>

      {/* Center Interactive Page Counter */}
      <button
        type="button"
        onClick={onOpenPagePicker}
        aria-label="الانتقال السريع إلى صفحة"
        className="min-h-[50px] px-3 sm:px-4 rounded-md bg-[var(--surface-2)] hover:border-[var(--primary)] border border-[var(--line-strong)] flex flex-col items-center justify-center leading-tight cursor-pointer transition-colors shrink-0"
      >
        <span className="text-xs sm:text-sm font-semibold text-[var(--primary)] tabular-nums whitespace-nowrap">
          ص {toArabicDigits(activePage, digitsMode)} / {toArabicDigits(endPage, digitsMode)}
        </span>
        <span className="text-xs font-medium text-[var(--gold)] whitespace-nowrap">
          اختر صفحة
        </span>
      </button>

      {/* Next Page — Left side in RTL */}
      <button
        type="button"
        disabled={!canNext}
        aria-label={canNext ? `الصفحة التالية (ص ${nextPageNum})` : 'لا توجد صفحة تالية'}
        onClick={() => {
          triggerHaptic('light', hapticsEnabled);
          onSelectPage(nextPageNum);
          if (position === 'bottom') window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className={`min-h-[50px] px-2.5 sm:px-3.5 py-1.5 rounded-md flex items-center justify-end gap-2 text-end disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-w-0 ${
          canNext ? 'btn-3d-emerald' : 'miniplayer-ctrl-btn text-[var(--ink-2)]'
        }`}
      >
        <span className="min-w-0 flex flex-col leading-tight">
          <span className="text-xs sm:text-xs font-semibold truncate">
            الصفحة التالية
          </span>
          <span
            className={`text-xs font-medium tabular-nums truncate ${
              canNext ? 'text-[#FFF4D2]/90' : 'text-[var(--ink-2)]'
            }`}
          >
            {canNext
              ? `ص ${toArabicDigits(nextPageNum, digitsMode)}`
              : 'نهاية السورة'}
          </span>
        </span>
        <span
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
            canNext
              ? 'bg-white/18 text-[#FFF4D2]'
              : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
          }`}
        >
          <ChevronLeft className="w-4.5 h-4.5" strokeWidth={2.4} />
        </span>
      </button>
    </div>
  );
};
