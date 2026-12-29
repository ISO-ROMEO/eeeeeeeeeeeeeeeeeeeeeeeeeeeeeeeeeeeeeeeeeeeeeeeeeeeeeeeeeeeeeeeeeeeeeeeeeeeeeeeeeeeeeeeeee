import React from 'react';
import { Moon } from 'lucide-react';
import type { DigitsMode, SleepTimerState } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, Sheet } from '../../design/ui';

export interface PlayerSleepTimerSheetProps {
  open: boolean;
  onClose: () => void;
  sleepTimer: SleepTimerState;
  customSleepMin: string;
  digitsMode: DigitsMode;
  onChangeCustomSleepMin: (val: string) => void;
  onSelectSleepTimer: (minutes: number | null) => void;
  onOpenDarkSleepMode: () => void;
}

export const PlayerSleepTimerSheet: React.FC<PlayerSleepTimerSheetProps> = ({
  open,
  onClose,
  sleepTimer,
  customSleepMin,
  digitsMode,
  onChangeCustomSleepMin,
  onSelectSleepTimer,
  onOpenDarkSleepMode,
}) => (
  <Sheet open={open} onClose={onClose} title="مؤقت النوم">
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'إيقاف المؤقت', val: null },
          { label: `بعد ${toArabicDigits(15, digitsMode)} دقيقة`, val: 15 },
          { label: `بعد ${toArabicDigits(30, digitsMode)} دقيقة`, val: 30 },
          { label: `بعد ${toArabicDigits(45, digitsMode)} دقيقة`, val: 45 },
          { label: `بعد ${toArabicDigits(60, digitsMode)} دقيقة`, val: 60 },
          { label: 'نهاية السورة', val: -1 },
        ].map((opt) => (
          <Button
            key={String(opt.val)}
            variant={sleepTimer.minutes === opt.val ? 'primary' : 'secondary'}
            onClick={() => {
              onSelectSleepTimer(opt.val);
              onClose();
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <div className="pt-3 border-t border-[var(--line)] space-y-2">
        <label htmlFor="custom-sleep-min" className="block text-xs text-[var(--ink-2)]">
          مدة مخصصة (بالدقائق)
        </label>
        <div className="flex items-center gap-2">
          <input
            id="custom-sleep-min"
            type="number"
            min={1}
            max={240}
            value={customSleepMin}
            onChange={(e) => onChangeCustomSleepMin(e.target.value)}
            className="flex-1 min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)] tabular-nums"
          />
          <Button
            variant="primary"
            disabled={
              !customSleepMin.trim() ||
              !Number.isFinite(Number(customSleepMin)) ||
              Number(customSleepMin) < 1 ||
              Number(customSleepMin) > 240
            }
            onClick={() => {
              const n = Number(customSleepMin);
              if (Number.isFinite(n) && n >= 1 && n <= 240) {
                onSelectSleepTimer(Math.round(n));
                onClose();
              }
            }}
          >
            تعيين
          </Button>
        </div>
      </div>

      <div className="pt-2 border-t border-[var(--line)]">
        <Button
          variant="secondary"
          fullWidth
          icon={<Moon className="w-4 h-4" />}
          onClick={() => {
            onClose();
            onOpenDarkSleepMode();
          }}
        >
          تشغيل وضع النوم الداكن
        </Button>
      </div>
    </div>
  </Sheet>
);
