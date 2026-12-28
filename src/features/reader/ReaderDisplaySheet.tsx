import React from 'react';
import type { DigitsMode } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Segmented, Sheet, Slider, Switch } from '../../design/ui';
import type { LineSpacing, PaperTone } from './readerPrefs';

export interface ReaderDisplaySheetProps {
  open: boolean;
  onClose: () => void;
  paperClass: string;
  readingFontCss: string;
  fontSizeScale: number;
  lineHeightValue: number;
  paperTone: PaperTone;
  lineSpacing: LineSpacing;
  digitsMode: DigitsMode;
  syncOffsetMs: number;
  wordTrackingEnabled: boolean;
  autoScrollToAyah: boolean;
  onChangeFontSizeScale: (val: number) => void;
  onChangePaperTone: (tone: PaperTone) => void;
  onChangeLineSpacing: (spacing: LineSpacing) => void;
  onChangeDigitsMode: (mode: DigitsMode) => void;
  onChangeSyncOffsetMs: (val: number) => void;
  onChangeWordTracking: (enabled: boolean) => void;
  onChangeAutoScroll: (enabled: boolean) => void;
}

export const ReaderDisplaySheet: React.FC<ReaderDisplaySheetProps> = ({
  open,
  onClose,
  paperClass,
  readingFontCss,
  fontSizeScale,
  lineHeightValue,
  paperTone,
  lineSpacing,
  digitsMode,
  syncOffsetMs,
  wordTrackingEnabled,
  autoScrollToAyah,
  onChangeFontSizeScale,
  onChangePaperTone,
  onChangeLineSpacing,
  onChangeDigitsMode,
  onChangeSyncOffsetMs,
  onChangeWordTracking,
  onChangeAutoScroll,
}) => (
  <Sheet open={open} onClose={onClose} title="إعدادات قراءة المصحف">
    <div className="space-y-5">
      {/* Live Highlight Preview */}
      <div className={`rounded-lg border p-4 text-center ${paperClass}`}>
        <p
          className="font-quran"
          style={{
            fontFamily: readingFontCss,
            fontSize: `calc(1.3rem * ${fontSizeScale})`,
            lineHeight: lineHeightValue,
          }}
        >
          <span data-ayah-el="preview" data-active="true" className="px-1">
            بِسۡمِ{' '}
            <span data-word-el="preview-1" data-active="true">
              ٱللَّهِ
            </span>{' '}
            ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
          </span>
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--ink-2)]">
          <span>حجم الخط القرآني</span>
          <span className="tabular-nums font-semibold text-[var(--primary)]">
            {toArabicDigits(Math.round(fontSizeScale * 100), digitsMode)}%
          </span>
        </div>
        <Slider
          min={0.85}
          max={1.8}
          step={0.05}
          value={fontSizeScale}
          showSteppers
          ariaLabel="حجم الخط القرآني"
          onChange={onChangeFontSizeScale}
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs text-[var(--ink-2)]">لون ورق المصحف</span>
        <Segmented
          value={paperTone}
          onChange={onChangePaperTone}
          ariaLabel="لون ورق المصحف"
          className="w-full"
          options={[
            { value: 'default', label: 'السمة' },
            { value: 'parchment', label: 'ورق عاجي' },
            { value: 'sepia', label: 'دافئ' },
            { value: 'night', label: 'ليلي' },
          ]}
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs text-[var(--ink-2)]">تباعد الأسطر</span>
        <Segmented
          value={lineSpacing}
          onChange={onChangeLineSpacing}
          ariaLabel="تباعد الأسطر"
          className="w-full"
          options={[
            { value: 'normal', label: 'مضغوط' },
            { value: 'relaxed', label: 'متوازن' },
            { value: 'airy', label: 'واسع' },
          ]}
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs text-[var(--ink-2)]">شكل الأرقام</span>
        <Segmented
          value={digitsMode}
          onChange={onChangeDigitsMode}
          ariaLabel="شكل الأرقام"
          className="w-full"
          options={[
            { value: 'arabic', label: 'أرقام عربية (١٢٣)' },
            { value: 'latin', label: 'أرقام لاتينية (123)' },
          ]}
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-[var(--line)]">
        <div className="flex items-center justify-between text-xs text-[var(--ink-2)]">
          <span>معايرة توقيت تمييز الآية</span>
          <span className="tabular-nums font-semibold text-[var(--primary)]">
            {syncOffsetMs > 0 ? '+' : ''}
            {toArabicDigits((syncOffsetMs / 1000).toFixed(1), digitsMode)} ث
          </span>
        </div>
        <Slider
          min={-4000}
          max={4000}
          step={250}
          value={syncOffsetMs}
          showSteppers
          ariaLabel="معايرة توقيت تمييز الآية"
          onChange={onChangeSyncOffsetMs}
        />
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
        <div className="min-w-0">
          <div className="text-sm font-medium text-[var(--ink)]">
            تمييز الكلمات مع القارئ
          </div>
          <div className="text-xs text-[var(--ink-2)]">
            إضاءة كل كلمة أثناء التلاوة داخل الآية النشطة
          </div>
        </div>
        <Switch
          checked={wordTrackingEnabled}
          onChange={onChangeWordTracking}
          ariaLabel="تمييز الكلمات مع القارئ"
        />
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
        <div className="min-w-0">
          <div className="text-sm font-medium text-[var(--ink)]">
            التمرير التلقائي للآية الجارية
          </div>
          <div className="text-xs text-[var(--ink-2)]">
            ينتقل العرض تلقائيًا مع تقدم التلاوة الصوتية
          </div>
        </div>
        <Switch
          checked={autoScrollToAyah}
          onChange={onChangeAutoScroll}
          ariaLabel="التمرير التلقائي للآية الجارية"
        />
      </div>
    </div>
  </Sheet>
);
