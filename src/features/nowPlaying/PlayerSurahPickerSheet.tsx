import React from 'react';
import type { DigitsMode, Recitation } from '../../types';
import { SURAHS_META } from '../../data/quranData';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Sheet } from '../../design/ui';

export interface PlayerSurahPickerSheetProps {
  open: boolean;
  onClose: () => void;
  selectedSurahNumber: number;
  availableRecitationSurahs: Map<number, Recitation>;
  digitsMode: DigitsMode;
  onSelectSurah: (surahNumber: number, autoPlay?: boolean) => void;
}

export const PlayerSurahPickerSheet: React.FC<PlayerSurahPickerSheetProps> = ({
  open,
  onClose,
  selectedSurahNumber,
  availableRecitationSurahs,
  digitsMode,
  onSelectSurah,
}) => (
  <Sheet open={open} onClose={onClose} title="اختيار سورة">
    <div className="space-y-1">
      {SURAHS_META.map((s) => {
        const hasRec = availableRecitationSurahs.has(s.number);
        const active = s.number === selectedSurahNumber;
        return (
          <button
            key={s.number}
            type="button"
            onClick={() => {
              onClose();
              onSelectSurah(s.number, hasRec);
            }}
            className={`w-full min-h-[52px] px-3 py-2 rounded-sm flex items-center justify-between gap-3 text-start cursor-pointer transition-colors ${
              active
                ? 'bg-[var(--primary-tint)] text-[var(--primary)] font-semibold'
                : 'hover:bg-[var(--surface-2)] text-[var(--ink)]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-sm bg-[var(--surface-2)] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                {toArabicDigits(s.number, digitsMode)}
              </span>
              <div className="min-w-0">
                <div className="font-amiri text-base font-bold truncate">سورة {s.name}</div>
                <div className="text-xs text-[var(--ink-2)]">
                  {s.revelationType} · {toArabicDigits(s.ayahCount, digitsMode)} آية
                </div>
              </div>
            </div>
            {hasRec && (
              <span className="text-xs text-[var(--primary)] font-semibold shrink-0">
                صوت متاح
              </span>
            )}
          </button>
        );
      })}
    </div>
  </Sheet>
);
