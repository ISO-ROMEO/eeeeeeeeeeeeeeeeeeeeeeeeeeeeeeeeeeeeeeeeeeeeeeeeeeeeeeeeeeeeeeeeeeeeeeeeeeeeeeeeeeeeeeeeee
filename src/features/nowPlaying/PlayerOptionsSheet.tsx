import React from 'react';
import {
  Activity,
  Check,
  Download,
  Heart,
  Moon,
  Repeat,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AbLoopState,
  DigitsMode,
  Recitation,
  SleepTimerState,
  UserRole,
} from '../../types';
import { audioEngine } from '../../engines';
import { triggerHaptic } from '../../platform';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import {
  Button,
  ListGroup,
  ListRow,
  Sheet,
  Slider,
  Surface,
  Switch,
} from '../../design/ui';

export interface PlayerOptionsSheetProps {
  open: boolean;
  onClose: () => void;
  surahNumber: number;
  currentRecitation: Recitation | null;
  isFavorite: boolean;
  isCached: boolean;
  downloadPct: number | null;
  sleepTimer: SleepTimerState;
  abLoop: AbLoopState;
  totalSec: number;
  playbackRate: number;
  volume: number;
  showArcScrubber: boolean;
  repeatOne: boolean;
  autoPlayNextSurah: boolean;
  syncOffsetMs: number;
  digitsMode: DigitsMode;
  hapticsEnabled: boolean;
  userRole: UserRole;
  formatSleepLabel: (timer: SleepTimerState) => string;
  onToggleFavorite: () => void;
  onToggleDownload: () => void;
  onOpenSleepSheet: () => void;
  onShareCurrent: () => void;
  onSeekSec: (sec: number) => void;
  onChangePlaybackRate: (rate: number) => void;
  onChangeVolume: (vol: number) => void;
  onSetAbLoop: (patch: Partial<AbLoopState>) => void;
  onClearAbLoop: () => void;
  onChangeShowArcScrubber: (next: boolean) => void;
  onChangeRepeatOne: (next: boolean) => void;
  onChangeAutoPlayNext: (next: boolean) => void;
  onOpenCalibration: () => void;
  onOpenSyncStudio: (recitation: Recitation) => void;
  onNotify: (msg: string, tone: 'success' | 'warning' | 'info') => void;
}

export const PlayerOptionsSheet: React.FC<PlayerOptionsSheetProps> = ({
  open,
  onClose,
  currentRecitation,
  isFavorite,
  isCached,
  downloadPct,
  sleepTimer,
  abLoop,
  totalSec,
  playbackRate,
  volume,
  showArcScrubber,
  repeatOne,
  autoPlayNextSurah,
  syncOffsetMs,
  digitsMode,
  hapticsEnabled,
  userRole,
  formatSleepLabel,
  onToggleFavorite,
  onToggleDownload,
  onOpenSleepSheet,
  onShareCurrent,
  onSeekSec,
  onChangePlaybackRate,
  onChangeVolume,
  onSetAbLoop,
  onClearAbLoop,
  onChangeShowArcScrubber,
  onChangeRepeatOne,
  onChangeAutoPlayNext,
  onOpenCalibration,
  onOpenSyncStudio,
  onNotify,
}) => (
  <Sheet open={open} onClose={onClose} title="خيارات التلاوة والمشغّل">
    <div className="space-y-4">
      <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
        <button
          type="button"
          aria-pressed={isFavorite}
          onClick={() => {
            onToggleFavorite();
            triggerHaptic('light', hapticsEnabled);
          }}
          className={`min-h-[60px] p-2 rounded-md border flex flex-col items-center justify-center gap-1 text-xs cursor-pointer transition-colors ${
            isFavorite
              ? 'bg-[var(--primary-tint)] border-[var(--primary)] text-[var(--primary)] font-semibold'
              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>{isFavorite ? 'مفضلة' : 'تفضيل'}</span>
        </button>

        <button
          type="button"
          disabled={!currentRecitation?.audioUrl}
          onClick={onToggleDownload}
          className={`min-h-[60px] p-2 rounded-md border flex flex-col items-center justify-center gap-1 text-xs cursor-pointer transition-colors disabled:opacity-45 ${
            isCached
              ? 'bg-[var(--success-tint)] border-[var(--success)] text-[var(--success)] font-semibold'
              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]'
          }`}
        >
          {isCached ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>
            {downloadPct !== null
              ? `${toArabicDigits(downloadPct, digitsMode)}%`
              : isCached
                ? 'محفوظة'
                : 'تنزيل'}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={Boolean(sleepTimer.mode)}
          onClick={() => {
            onClose();
            onOpenSleepSheet();
          }}
          className={`min-h-[60px] p-2 rounded-md border flex flex-col items-center justify-center gap-1 text-xs cursor-pointer transition-colors ${
            sleepTimer.mode
              ? 'bg-[var(--primary-tint)] border-[var(--primary)] text-[var(--primary)] font-semibold'
              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]'
          }`}
        >
          <Moon className="w-4 h-4" />
          <span>{sleepTimer.mode ? formatSleepLabel(sleepTimer) : 'مؤقت نوم'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onShareCurrent();
          }}
          className="min-h-[60px] p-2 rounded-md border bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)] flex flex-col items-center justify-center gap-1 text-xs cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>مشاركة</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!currentRecitation?.audioUrl}
          icon={<RotateCw className="w-4 h-4" />}
          onClick={() => onSeekSec(Math.max(0, audioEngine.getCurrentTimeSec() - 10))}
        >
          تأخير {toArabicDigits(10, digitsMode)} ثوانٍ
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!currentRecitation?.audioUrl}
          icon={<RotateCcw className="w-4 h-4" />}
          onClick={() =>
            onSeekSec(Math.min(totalSec || 99999, audioEngine.getCurrentTimeSec() + 10))
          }
        >
          تقديم {toArabicDigits(10, digitsMode)} ثوانٍ
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--ink-2)]">
          <span>سرعة التلاوة</span>
          <span className="tabular-nums font-semibold text-[var(--primary)]">
            {toArabicDigits(playbackRate, digitsMode)}×
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[0.75, 1, 1.25, 1.5].map((rate) => (
            <Button
              key={rate}
              variant={playbackRate === rate ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => onChangePlaybackRate(rate)}
            >
              {toArabicDigits(rate, digitsMode)}×
            </Button>
          ))}
        </div>
        <Slider
          min={0.5}
          max={2}
          step={0.05}
          value={playbackRate}
          showSteppers
          ariaLabel="سرعة التلاوة الدقيقة"
          onChange={onChangePlaybackRate}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[var(--ink-2)]">
          <span>مستوى الصوت</span>
          <span className="tabular-nums font-semibold text-[var(--ink)]">
            {toArabicDigits(Math.round(volume * 100), digitsMode)}%
          </span>
        </div>
        <Slider
          min={0}
          max={1}
          step={0.05}
          value={volume}
          showSteppers
          ariaLabel="مستوى الصوت"
          onChange={onChangeVolume}
        />
      </div>

      <Surface variant="elevated" padding="sm" className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--ink)] flex items-center gap-1.5">
            <Repeat className="w-4 h-4 text-[var(--primary)]" />
            تكرار المقطع للحفظ (أ – ب)
          </span>
          {abLoop.enabled && (
            <button
              type="button"
              onClick={onClearAbLoop}
              className="min-h-[44px] px-2 text-xs text-[var(--danger)] flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              إلغاء
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={abLoop.startSec !== null ? 'primary' : 'secondary'}
            size="sm"
            disabled={!currentRecitation?.audioUrl}
            onClick={() => {
              const t = audioEngine.getCurrentTimeSec();
              onSetAbLoop({ startSec: t, enabled: Boolean(abLoop.endSec && abLoop.endSec > t) });
            }}
          >
            {abLoop.startSec !== null
              ? `أ: ${formatArabicClock(abLoop.startSec, digitsMode)}`
              : 'تعيين نقطة أ'}
          </Button>
          <Button
            variant={abLoop.endSec !== null ? 'primary' : 'secondary'}
            size="sm"
            disabled={!currentRecitation?.audioUrl || abLoop.startSec === null}
            onClick={() => {
              const t = audioEngine.getCurrentTimeSec();
              if (abLoop.startSec !== null && t > abLoop.startSec + 0.5) {
                onSetAbLoop({ endSec: t, enabled: true });
                onNotify('تم تفعيل تكرار المقطع للحفظ', 'success');
              } else {
                onNotify('اختر نقطة ب بعد نقطة أ', 'warning');
              }
            }}
          >
            {abLoop.endSec !== null
              ? `ب: ${formatArabicClock(abLoop.endSec, digitsMode)}`
              : 'تعيين نقطة ب'}
          </Button>
        </div>
      </Surface>

      <ListGroup>
        <ListRow
          title="قرص المسح الدقيق"
          subtitle="شريط تمرير منحني للانتقال بالثانية"
          trailing={
            <Switch
              checked={showArcScrubber}
              onChange={onChangeShowArcScrubber}
              ariaLabel="تفعيل قرص المسح الدقيق"
            />
          }
        />
        <ListRow
          title="تكرار السورة الحالية"
          trailing={
            <Switch
              checked={repeatOne}
              onChange={onChangeRepeatOne}
              ariaLabel="تكرار السورة الحالية"
            />
          }
        />
        <ListRow
          title="تشغيل السورة التالية تلقائيًا"
          trailing={
            <Switch
              checked={autoPlayNextSurah}
              onChange={onChangeAutoPlayNext}
              ariaLabel="تشغيل السورة التالية تلقائيًا"
            />
          }
        />
        <ListRow
          title="معايرة تزامن البلوتوث"
          subtitle={`${toArabicDigits(syncOffsetMs, digitsMode)} مللي ثانية`}
          leading={<Activity className="w-5 h-5 text-[var(--primary)]" />}
          onClick={() => {
            onClose();
            onOpenCalibration();
          }}
        />
        {(userRole === 'owner' || userRole === 'reader') && currentRecitation && (
          <ListRow
            title="ضبط توقيت الآيات في الاستوديو"
            subtitle="متاح في استوديو القارئ"
            leading={<Sparkles className="w-5 h-5 text-[var(--gold)]" />}
            onClick={() => {
              onClose();
              onOpenSyncStudio(currentRecitation);
            }}
          />
        )}
      </ListGroup>
    </div>
  </Sheet>
);
