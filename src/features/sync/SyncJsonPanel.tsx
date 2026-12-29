import React from 'react';
import { Check, CheckCircle2, Copy, FileJson, Upload } from 'lucide-react';
import { Button, Surface } from '../../design/ui';

export interface SyncJsonPanelProps {
  surahNumber: number;
  promptContext: 'surah' | 'mishkah';
  promptCopied: boolean;
  jsonPasteText: string;
  saving: boolean;
  onChangePromptContext: (ctx: 'surah' | 'mishkah') => void;
  onCopyPrompt: () => void;
  onOpenImportFile: () => void;
  onChangeJsonPasteText: (value: string) => void;
  onApplyPastedJson: (saveImmediately: boolean) => void;
}

export const SyncJsonPanel: React.FC<SyncJsonPanelProps> = ({
  surahNumber,
  promptContext,
  promptCopied,
  jsonPasteText,
  saving,
  onChangePromptContext,
  onCopyPrompt,
  onOpenImportFile,
  onChangeJsonPasteText,
  onApplyPastedJson,
}) => (
  <Surface variant="elevated" padding="md" className="space-y-4 border-[var(--gold)]/45">
    <div className="space-y-1.5">
      <h2 className="font-amiri text-lg font-bold text-[var(--ink)] flex items-center gap-2">
        <FileJson className="w-5 h-5 text-[var(--primary)]" />
        <span>استيراد وتصدير توقيت JSON (حرف بحرف)</span>
      </h2>
      <p className="text-xs text-[var(--ink-2)] leading-relaxed">
        ١) انسخ قالب JSON المخصص للسورة، ٢) جهّز ملف التوقيت المطابق للتلاوة، ٣) ارفع أو الصق ملف JSON هنا لتُزامَن السورة تلقائيًا كلمة بكلمة.
      </p>
    </div>

    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)]">
      <div className="flex items-center gap-1.5 bg-[var(--surface)] p-1 rounded-lg border border-[var(--line)]">
        <button
          type="button"
          aria-pressed={promptContext === 'surah'}
          onClick={() => onChangePromptContext('surah')}
          className={`min-h-[44px] px-3 rounded-md text-xs font-semibold transition cursor-pointer ${
            promptContext === 'surah'
              ? 'bg-[var(--primary)] text-[var(--on-primary)]'
              : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
          }`}
        >
          تلاوة سورة
        </button>
        <button
          type="button"
          aria-pressed={promptContext === 'mishkah'}
          onClick={() => onChangePromptContext('mishkah')}
          className={`min-h-[44px] px-3 rounded-md text-xs font-semibold transition cursor-pointer ${
            promptContext === 'mishkah'
              ? 'bg-[var(--primary)] text-[var(--on-primary)]'
              : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
          }`}
        >
          فيديو مشكاة / ريلز
        </button>
      </div>

      <button
        type="button"
        onClick={onCopyPrompt}
        className="btn-3d-emerald min-h-[44px] px-4 rounded-md text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
      >
        {promptCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        <span>{promptCopied ? 'تم نسخ القالب!' : 'نسخ قالب JSON'}</span>
      </button>
    </div>

    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="sync-json-paste" className="text-xs font-semibold text-[var(--ink)]">
          مكان رفع أو لصق ملف JSON:
        </label>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="w-4 h-4" />}
            onClick={onOpenImportFile}
          >
            رفع ملف JSON / VTT
          </Button>
        </div>
      </div>

      <textarea
        id="sync-json-paste"
        value={jsonPasteText}
        onChange={(e) => onChangeJsonPasteText(e.target.value)}
        dir="ltr"
        rows={7}
        placeholder={'{\n  "surahNumber": ' + surahNumber + ',\n  "timingMode": "word",\n  "segments": [ ... ]\n}'}
        className="w-full p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line-strong)] focus-visible:outline-none focus-visible:border-[var(--primary)] text-xs font-mono text-[var(--ink)] leading-relaxed"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--ink-2)]">
          يدعم إزالة علامات ```json تلقائيًا وتحويل الثواني إلى مللي ثانية وملء أوقات الكلمات إن لم توجد.
        </span>
        <div className="flex items-center gap-2">
          {jsonPasteText.trim() && (
            <Button variant="ghost" size="sm" onClick={() => onChangeJsonPasteText('')}>
              مسح
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={!jsonPasteText.trim() || saving}
            onClick={() => onApplyPastedJson(false)}
          >
            تطبيق ومعاينة
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!jsonPasteText.trim() || saving}
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={() => onApplyPastedJson(true)}
          >
            {saving ? 'جاري الحفظ…' : 'تطبيق وحفظ التزامن'}
          </Button>
        </div>
      </div>
    </div>
  </Surface>
);
