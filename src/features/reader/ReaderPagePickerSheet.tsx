import React from 'react';
import { BookOpen } from 'lucide-react';
import type { DigitsMode } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { triggerHaptic } from '../../platform';
import { Sheet } from '../../design/ui';

export interface ReaderPagePickerSheetProps {
  open: boolean;
  onClose: () => void;
  surahName: string;
  startPage: number;
  endPage: number;
  pageNumbers: number[];
  activePage: number;
  digitsMode: DigitsMode;
  hapticsEnabled: boolean;
  onSelectPage: (page: number) => void;
}

export const ReaderPagePickerSheet: React.FC<ReaderPagePickerSheetProps> = ({
  open,
  onClose,
  surahName,
  startPage,
  endPage,
  pageNumbers,
  activePage,
  digitsMode,
  hapticsEnabled,
  onSelectPage,
}) => (
  <Sheet
    open={open}
    onClose={onClose}
    title={`اختر صفحة من سورة ${surahName}`}
  >
    <div className="space-y-3">
      <p className="text-xs text-[var(--ink-2)] flex items-center gap-1.5">
        <BookOpen className="w-4 h-4 text-[var(--primary)]" />
        <span>
          الصفحات من {toArabicDigits(startPage, digitsMode)} إلى{' '}
          {toArabicDigits(endPage, digitsMode)}
        </span>
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {pageNumbers.map((pg) => {
          const isCurrent = pg === activePage;
          return (
            <button
              key={pg}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => {
                triggerHaptic('light', hapticsEnabled);
                onSelectPage(pg);
                onClose();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`min-h-[44px] rounded-md text-sm font-semibold tabular-nums cursor-pointer transition-all ${
                isCurrent
                  ? 'btn-3d-emerald'
                  : 'miniplayer-ctrl-btn text-[var(--ink)] hover:text-[var(--primary)]'
              }`}
            >
              {toArabicDigits(pg, digitsMode)}
            </button>
          );
        })}
      </div>
    </div>
  </Sheet>
);
