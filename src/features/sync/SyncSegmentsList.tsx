import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  Plus,
  Sliders,
  Trash2,
} from 'lucide-react';
import type { DigitsMode, QuranVerse, TimingSegment } from '../../types';
import { formatPreciseClockMs, toArabicDigits } from '../../utils/arabicNumbers';
import type { validateRecitationTiming } from '../../utils/quranSync';
import { Button, IconButton, Surface } from '../../design/ui';

export interface SyncSegmentsListProps {
  digitsMode: DigitsMode;
  validation: ReturnType<typeof validateRecitationTiming>;
  segments: TimingSegment[];
  verses: QuranVerse[];
  selectedSegIdx: number;
  expandedWordsIdx: number | null;
  onAddSegment: () => void;
  onSelectSegment: (idx: number) => void;
  onPlaySegment: (startMs: number) => void;
  onToggleWords: (idx: number, isExpanded: boolean) => void;
  onDeleteSegment: (idx: number) => void;
  onNudgeSegment: (idx: number, field: 'startMs' | 'endMs', deltaMs: number) => void;
}

export const SyncSegmentsList: React.FC<SyncSegmentsListProps> = ({
  digitsMode,
  validation,
  segments,
  verses,
  selectedSegIdx,
  expandedWordsIdx,
  onAddSegment,
  onSelectSegment,
  onPlaySegment,
  onToggleWords,
  onDeleteSegment,
  onNudgeSegment,
}) => (
  <>
    {/* Validation Banner */}
    <Surface variant="default" padding="md" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="flex items-center gap-2">
          {validation.valid ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[var(--danger)]" />
          )}
          <span>
            {validation.valid
              ? 'صحة التسلسل الزمني محققة وجاهزة للنشر'
              : `توجد ${toArabicDigits(validation.errors.length, digitsMode)} أخطاء يجب إصلاحها`}
          </span>
        </span>

        <Button
          variant="secondary"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={onAddSegment}
        >
          إضافة مقطع آية
        </Button>
      </div>

      {validation.errors.slice(0, 3).map((err, i) => (
        <p key={i} className="text-xs font-semibold text-[var(--danger)]">
          • {err.message}
        </p>
      ))}
      {validation.warnings.slice(0, 2).map((w, i) => (
        <p key={i} className="text-xs text-[var(--warning)]">
          • {w.message}
        </p>
      ))}
    </Surface>

    {/* Segments List */}
    <section className="space-y-2.5">
      {segments.length === 0 ? (
        <Surface variant="default" padding="lg" className="text-center space-y-2">
          <Sliders className="w-7 h-7 text-[var(--gold)] mx-auto" />
          <p className="text-sm font-semibold text-[var(--ink)]">لا توجد مقاطع زمنية بعد</p>
          <p className="text-xs text-[var(--ink-2)]">
            شغّل التلاوة واضغط «مسافة» مع بداية ونهاية كل آية، أو استورد ملف JSON / VTT.
          </p>
        </Surface>
      ) : (
        segments.map((seg, idx) => {
          const isSelected = selectedSegIdx === idx;
          const isExpanded = expandedWordsIdx === idx;
          const verse = seg.ayahNumber ? verses.find((v) => v.id === seg.ayahNumber) : undefined;

          return (
            <Surface
              key={seg.id}
              variant="default"
              padding="md"
              className={`space-y-2.5 ${
                isSelected ? 'bg-[var(--primary-tint)] border-[var(--primary)]' : ''
              }`}
            >
              <div
                onClick={() => onSelectSegment(idx)}
                className="flex flex-wrap items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <IconButton
                    label="تشغيل هذا المقطع"
                    variant="primary"
                    onClick={() => onPlaySegment(seg.startMs)}
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </IconButton>

                  <span className="font-amiri text-sm font-bold text-[var(--primary)]">
                    {seg.kind === 'ayah' && seg.ayahNumber
                      ? `الآية ${toArabicDigits(seg.ayahNumber, digitsMode)}`
                      : seg.kind === 'basmalah'
                        ? 'البسملة'
                        : seg.kind === 'istiazah'
                          ? 'الاستعاذة'
                          : 'وقفة'}
                  </span>

                  <span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)]">
                    ثقة {toArabicDigits(Math.round(seg.confidence * 100), digitsMode)}٪
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {seg.kind === 'ayah' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onToggleWords(idx, isExpanded)}
                    >
                      {seg.words?.length
                        ? isExpanded
                          ? 'إخفاء الكلمات'
                          : `الكلمات (${toArabicDigits(seg.words.length, digitsMode)})`
                        : 'توقيت الكلمات'}
                    </Button>
                  )}

                  <IconButton
                    label="حذف المقطع"
                    variant="ghost"
                    onClick={() => onDeleteSegment(idx)}
                    className="text-[var(--danger)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                </div>
              </div>

              {verse && (
                <p className="text-xs font-quran text-[var(--ink-2)] truncate">
                  {verse.text}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs" dir="ltr">
                <div className="p-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-semibold tabular-nums">
                    Start: {formatPreciseClockMs(seg.startMs, 'latin')}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {[-100, -10, 10, 100].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onNudgeSegment(idx, 'startMs', d)}
                        className="min-w-[44px] min-h-[44px] px-2 rounded-sm bg-[var(--surface)] border border-[var(--line)] font-semibold cursor-pointer hover:border-[var(--primary)] tabular-nums"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-semibold tabular-nums">
                    End: {formatPreciseClockMs(seg.endMs, 'latin')}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {[-100, -10, 10, 100].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onNudgeSegment(idx, 'endMs', d)}
                        className="min-w-[44px] min-h-[44px] px-2 rounded-sm bg-[var(--surface)] border border-[var(--line)] font-semibold cursor-pointer hover:border-[var(--primary)] tabular-nums"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {isExpanded && seg.words && verse && (
                <div className="p-2.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] flex flex-wrap gap-1.5">
                  {seg.words.map((w, wIdx) => (
                    <div
                      key={w.wordIndex}
                      className="px-2.5 py-1 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs flex items-center gap-1.5"
                    >
                      <span className="font-quran">{verse.words[wIdx] || ''}</span>
                      <span className="text-xs text-[var(--ink-2)]" dir="ltr">
                        {formatPreciseClockMs(w.startMs, 'latin')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Surface>
          );
        })
      )}
    </section>
  </>
);
