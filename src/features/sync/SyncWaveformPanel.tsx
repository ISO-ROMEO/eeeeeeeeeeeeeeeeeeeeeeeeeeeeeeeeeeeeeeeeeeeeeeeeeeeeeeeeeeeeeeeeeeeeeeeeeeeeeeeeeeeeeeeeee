import React from 'react';
import {
  Download,
  FileAudio,
  Mic,
  MicOff,
  Pause,
  Play,
  Sparkles,
  Upload,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DigitsMode } from '../../types';
import { formatPreciseClockMs, toArabicDigits } from '../../utils/arabicNumbers';
import { Button, IconButton, Surface, Switch } from '../../design/ui';

export interface SyncLivePreviewData {
  label: string;
  text: string;
  words: string[];
  activeWordIdx: number;
  wordProgressPct: number;
}

export interface SyncWaveformPanelProps {
  digitsMode: DigitsMode;
  ayahCount: number;
  livePreview: SyncLivePreviewData | null;
  isPlaying: boolean;
  currentMs: number;
  durationMs: number;
  progressRatio: number;
  playbackSpeed: number;
  voiceListening: boolean;
  analyzingLocal: boolean;
  aligning: boolean;
  waveformPeaks: number[];
  valleysMs: number[];
  segmentsCount: number;
  zoomLevel: 1 | 2 | 4;
  liveTranscript: string;
  matchedAyahPreview: number | null;
  tapActiveStartMs: number | null;
  nextAyahToTap: number;
  snapToValleys: boolean;
  onTogglePlay: () => void;
  onSetPlaybackSpeed: (speed: number) => void;
  onToggleVoiceTracking: () => void;
  onOpenLocalAudio: () => void;
  onSnapAllToValleys: () => void;
  onRunServerAlignment: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onSeekToMs: (ms: number) => void;
  onLiveTapMark: () => void;
  onChangeNextAyahToTap: (ayah: number) => void;
  onChangeSnapToValleys: (checked: boolean) => void;
  onRepeatAyah: () => void;
  onSkipAyah: () => void;
  onDeleteLastSegment: () => void;
  onAutoHeal: () => void;
  onOpenImportFile: () => void;
  onExportJson: () => void;
  onExportVtt: () => void;
}

export const SyncWaveformPanel: React.FC<SyncWaveformPanelProps> = ({
  digitsMode,
  ayahCount,
  livePreview,
  isPlaying,
  currentMs,
  durationMs,
  progressRatio,
  playbackSpeed,
  voiceListening,
  analyzingLocal,
  aligning,
  waveformPeaks,
  valleysMs,
  segmentsCount,
  zoomLevel,
  liveTranscript,
  matchedAyahPreview,
  tapActiveStartMs,
  nextAyahToTap,
  snapToValleys,
  onTogglePlay,
  onSetPlaybackSpeed,
  onToggleVoiceTracking,
  onOpenLocalAudio,
  onSnapAllToValleys,
  onRunServerAlignment,
  onZoomOut,
  onZoomIn,
  onSeekToMs,
  onLiveTapMark,
  onChangeNextAyahToTap,
  onChangeSnapToValleys,
  onRepeatAyah,
  onSkipAyah,
  onDeleteLastSegment,
  onAutoHeal,
  onOpenImportFile,
  onExportJson,
  onExportVtt,
}) => (
  <Surface variant="elevated" padding="md" className="space-y-3">
    {livePreview && (
      <div className="p-3.5 rounded-md bg-[var(--surface-2)] border border-[var(--gold)]/35 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--gold)]">
          <span>معاينة العرض الحي أمام المستمع (حرف بحرف)</span>
          <span>{livePreview.label}</span>
        </div>
        <p className="font-quran text-xl sm:text-2xl leading-[2.2] text-[var(--ink)] text-center">
          {livePreview.words.length > 0
            ? livePreview.words.map((word, wIdx) => (
                <React.Fragment key={wIdx}>
                  <span
                    data-word-el={`preview-${wIdx}`}
                    data-active={wIdx === livePreview.activeWordIdx ? 'true' : undefined}
                    style={
                      wIdx === livePreview.activeWordIdx
                        ? ({ '--word-progress': `${livePreview.wordProgressPct}%` } as React.CSSProperties)
                        : undefined
                    }
                    className="inline px-1"
                  >
                    {word}
                  </span>{' '}
                </React.Fragment>
              ))
            : livePreview.text}
        </p>
      </div>
    )}

    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          icon={
            isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )
          }
          onClick={onTogglePlay}
        >
          {isPlaying ? 'إيقاف (P)' : 'تشغيل (P)'}
        </Button>
        <span className="text-xs font-semibold tabular-nums text-[var(--ink)]" dir="ltr">
          {formatPreciseClockMs(currentMs, digitsMode)} /{' '}
          {formatPreciseClockMs(durationMs, digitsMode)}
        </span>
        <div className="flex flex-wrap items-center gap-0.5 bg-[var(--surface-2)] border border-[var(--line)] rounded-sm p-0.5" dir="ltr">
          {[0.75, 1, 1.25, 1.5, 2].map((sp) => (
            <button
              key={sp}
              type="button"
              aria-pressed={playbackSpeed === sp}
              onClick={() => onSetPlaybackSpeed(sp)}
              className={`min-w-[44px] min-h-[44px] px-2 rounded-sm text-xs font-semibold cursor-pointer tabular-nums ${
                playbackSpeed === sp
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={voiceListening ? 'primary' : 'secondary'}
          size="sm"
          icon={
            voiceListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4 text-[var(--primary)]" />
            )
          }
          onClick={onToggleVoiceTracking}
        >
          {voiceListening ? 'إيقاف الاستماع' : 'تتبّع صوتي حيّ'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          loading={analyzingLocal}
          icon={<FileAudio className="w-4 h-4 text-[var(--primary)]" />}
          onClick={onOpenLocalAudio}
        >
          تحليل موجة
        </Button>
        {valleysMs.length > 0 && segmentsCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onSnapAllToValleys}
          >
            ضبط بالسكتات
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          loading={aligning}
          icon={<Wand2 className="w-4 h-4 text-[var(--gold)]" />}
          onClick={onRunServerAlignment}
        >
          محاذاة الخادم
        </Button>
        <div className="flex items-center gap-1 bg-[var(--surface-2)] border border-[var(--line)] rounded-sm p-0.5">
          <IconButton label="تصغير الموجة" variant="ghost" onClick={onZoomOut}>
            <ZoomOut className="w-4 h-4" />
          </IconButton>
          <span className="text-xs font-semibold px-1">{zoomLevel}x</span>
          <IconButton label="تكبير الموجة" variant="ghost" onClick={onZoomIn}>
            <ZoomIn className="w-4 h-4" />
          </IconButton>
        </div>
      </div>
    </div>

    <div className="overflow-x-auto rounded-md bg-[var(--surface-2)] border border-[var(--line)] p-2">
      <div
        role="slider"
        tabIndex={0}
        aria-label="شريط الموجة الصوتية"
        aria-valuemin={0}
        aria-valuemax={Math.max(1, Math.round(durationMs))}
        aria-valuenow={Math.round(currentMs)}
        style={{ width: `${zoomLevel * 100}%` }}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.min(
            1,
            Math.max(0, (rect.right - e.clientX) / Math.max(1, rect.width))
          );
          onSeekToMs(ratio * durationMs);
        }}
        onKeyDown={(e) => {
          if (durationMs <= 0) return;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onSeekToMs(Math.min(durationMs, currentMs + 2000));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onSeekToMs(Math.max(0, currentMs - 2000));
          } else if (e.key === 'Home') {
            e.preventDefault();
            onSeekToMs(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            onSeekToMs(durationMs);
          }
        }}
        className="relative h-24 flex items-center gap-[2px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-sm"
      >
        {(waveformPeaks.length > 0
          ? waveformPeaks
          : Array.from({ length: 120 }, () => 0.28)
        ).map((p, i, arr) => {
          const ratio = i / arr.length;
          const passed = ratio <= progressRatio;
          return (
            <span
              key={i}
              style={{ height: `${Math.max(14, Math.round(p * 88))}%` }}
              className={`flex-1 rounded-full ${
                passed ? 'bg-[var(--primary)]' : 'bg-[var(--gold)]/45'
              }`}
            />
          );
        })}

        {valleysMs.map((vMs, idx) => (
          <span
            key={idx}
            style={{ insetInlineStart: `${(vMs / Math.max(1, durationMs)) * 100}%` }}
            title="موضع سكتة صوتية"
            className="pointer-events-none absolute inset-y-0 w-px bg-[var(--success)]"
          />
        ))}

        <span
          style={{ insetInlineStart: `${progressRatio * 100}%` }}
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[var(--primary)]"
        />
      </div>
    </div>

    {(voiceListening || liveTranscript) && (
      <div className="p-3 rounded-md bg-[var(--primary-tint)] border border-[var(--primary)]/40 space-y-1">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--primary-deep)]">
          <span className="flex items-center gap-1.5">
            <Mic className={`w-3.5 h-3.5 ${voiceListening ? 'animate-pulse text-[var(--danger)]' : ''}`} />
            {voiceListening ? 'يتم الآن التعرّف الصوتي المباشر...' : 'آخر نص تم التعرّف عليه'}
          </span>
          {matchedAyahPreview && (
            <span className="tabular-nums">
              المطابقة: آية {toArabicDigits(matchedAyahPreview, digitsMode)}
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-[var(--ink)] font-quran">
          {liveTranscript || 'بانتظار سماع التلاوة...'}
        </p>
      </div>
    )}

    <div className="p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="md"
            icon={<Sparkles className="w-4 h-4" />}
            onClick={onLiveTapMark}
          >
            {tapActiveStartMs === null
              ? `وسم الآية ${toArabicDigits(nextAyahToTap, digitsMode)} (مسافة)`
              : `إغلاق الآية ${toArabicDigits(nextAyahToTap, digitsMode)} وبدء التالية`}
          </Button>
          <div className="flex items-center gap-1.5">
            <label className="text-xs text-[var(--ink-2)]" htmlFor="sync-jump-ayah">
              آية:
            </label>
            <select
              id="sync-jump-ayah"
              value={nextAyahToTap}
              onChange={(e) => onChangeNextAyahToTap(Number(e.target.value) || 1)}
              className="h-11 min-h-[44px] px-2 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
            >
              {Array.from({ length: ayahCount }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {toArabicDigits(n, digitsMode)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={snapToValleys}
            onChange={onChangeSnapToValleys}
            ariaLabel="التقاط السكتات تلقائيًا"
          />
          <span className="text-xs font-semibold text-[var(--ink)]">
            التقاط السكتات
          </span>
        </div>
      </div>

      {/* Fast mistake-recovery row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={onRepeatAyah}>
            إعادة آية (R)
          </Button>
          <Button variant="secondary" size="sm" onClick={onSkipAyah}>
            تخطّي آية (S)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={segmentsCount === 0}
            onClick={onDeleteLastSegment}
          >
            حذف آخر وسم
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={segmentsCount === 0}
            onClick={onAutoHeal}
          >
            إصلاح التداخلات
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="w-4 h-4" />}
            onClick={onOpenImportFile}
          >
            استيراد JSON/VTT
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={onExportJson}
          >
            JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={onExportVtt}
          >
            VTT
          </Button>
        </div>
      </div>
    </div>
  </Surface>
);
