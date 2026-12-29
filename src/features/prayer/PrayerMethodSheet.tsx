import React from 'react';
import {
  CALCULATION_METHOD_OPTIONS,
  DEFAULT_PRAYER_OFFSETS,
  type StoredPrayerPrefs,
} from '../../services/prayerTimes';
import { Segmented, Select, Sheet } from '../../design/ui';
import { PRAYER_LIST } from './prayerConstants';

export interface PrayerMethodSheetProps {
  open: boolean;
  onClose: () => void;
  prefs: StoredPrayerPrefs;
  onSavePrefs: (updater: (prev: StoredPrayerPrefs) => StoredPrayerPrefs) => void;
}

export const PrayerMethodSheet: React.FC<PrayerMethodSheetProps> = ({
  open,
  onClose,
  prefs,
  onSavePrefs,
}) => (
  <Sheet open={open} onClose={onClose} title="ضبط حساب المواقيت">
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="prayer-method-select" className="block text-xs text-[var(--ink-2)]">
          طريقة الحساب المعتمدة
        </label>
        <Select
          id="prayer-method-select"
          label="طريقة الحساب المعتمدة"
          ariaLabel="طريقة الحساب المعتمدة"
          value={prefs.method}
          onChange={(val) => onSavePrefs((p) => ({ ...p, method: val }))}
          options={CALCULATION_METHOD_OPTIONS.map((opt) => ({
            value: opt.value,
            label: opt.label,
          }))}
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs text-[var(--ink-2)]">مذهب صلاة العصر</span>
        <Segmented
          value={prefs.madhab}
          onChange={(val) => onSavePrefs((p) => ({ ...p, madhab: val }))}
          ariaLabel="مذهب صلاة العصر"
          className="w-full"
          options={[
            { value: 'shafi', label: 'الجمهور (الشافعي والمالكي والحنبلي)' },
            { value: 'hanafi', label: 'الحنفي' },
          ]}
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-[var(--line)]">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--ink-2)]">التعديل اليدوي (بالدقائق)</span>
          <button
            type="button"
            onClick={() => onSavePrefs((p) => ({ ...p, offsets: { ...DEFAULT_PRAYER_OFFSETS } }))}
            className="min-h-[44px] px-2 inline-flex items-center text-xs text-[var(--primary)] font-semibold cursor-pointer"
          >
            إعادة للصفر
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {PRAYER_LIST.map((p) => (
            <div key={p.key} className="space-y-1">
              <label htmlFor={`prayer-offset-${p.key}`} className="block text-xs text-[var(--ink-2)]">
                {p.label}
              </label>
              <input
                id={`prayer-offset-${p.key}`}
                type="number"
                min={-30}
                max={30}
                value={prefs.offsets[p.key] || 0}
                onChange={(e) => {
                  const val = Math.max(-30, Math.min(30, Number(e.target.value) || 0));
                  onSavePrefs((prev) => ({
                    ...prev,
                    offsets: { ...prev.offsets, [p.key]: val },
                  }));
                }}
                className="w-full h-11 min-h-[44px] px-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-center tabular-nums"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  </Sheet>
);
