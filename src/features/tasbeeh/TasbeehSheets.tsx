import React from 'react';
import { Check, Edit3, Plus, Trash2 } from 'lucide-react';
import type { DigitsMode, TasbeehCategory, TasbeehPhrase } from '../../types';
import { TASBEEH_CATEGORY_META } from '../../services/communityContent';
import { toArabicDigits } from '../../utils/arabicNumbers';
import {
  Button,
  IconButton,
  ListGroup,
  ListRow,
  Select,
  Sheet,
  Surface,
} from '../../design/ui';

interface TasbeehPickerSheetProps {
  open: boolean;
  onClose: () => void;
  canManage: boolean;
  digitsMode: DigitsMode;
  phraseCategoryFilter: 'all' | TasbeehCategory;
  onFilterChange: (cat: 'all' | TasbeehCategory) => void;
  phrases: TasbeehPhrase[];
  selectedPhraseId: string;
  onSelectPhrase: (phrase: TasbeehPhrase) => void;
  onOpenManage: () => void;
}

export const TasbeehPickerSheet: React.FC<TasbeehPickerSheetProps> = ({
  open,
  onClose,
  canManage,
  digitsMode,
  phraseCategoryFilter,
  onFilterChange,
  phrases,
  selectedPhraseId,
  onSelectPhrase,
  onOpenManage,
}) => (
  <Sheet
    open={open}
    onClose={onClose}
    title="اختيار صيغة التسبيح"
    footer={
      canManage ? (
        <Button
          variant="secondary"
          fullWidth
          icon={<Plus className="w-4 h-4" />}
          onClick={onOpenManage}
        >
          إضافة أو تعديل أذكار المسبحة
        </Button>
      ) : undefined
    }
  >
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [{ id: 'all', label: 'الكل' }, ...TASBEEH_CATEGORY_META] as Array<{
            id: 'all' | TasbeehCategory;
            label: string;
          }>
        ).map((cat) => {
          const active = phraseCategoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(cat.id)}
              className={`min-h-[44px] px-3 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'btn-3d-primary' : 'btn-3d-secondary'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <ListGroup>
        {phrases.map((p) => {
          const selected = p.id === selectedPhraseId;
          return (
            <ListRow
              key={p.id}
              title={p.text}
              subtitle={`${p.fadl || 'ذكر مضاف'}${!p.isBuiltIn ? ' · إضافة خاصة' : ''}`}
              trailing={
                <span className="text-xs font-semibold text-[var(--primary)] tabular-nums">
                  {selected ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    toArabicDigits(p.defaultTarget, digitsMode)
                  )}
                </span>
              }
              onClick={() => onSelectPhrase(p)}
            />
          );
        })}
      </ListGroup>
    </div>
  </Sheet>
);

interface TasbeehCustomTargetSheetProps {
  open: boolean;
  onClose: () => void;
  draft: string;
  onDraftChange: (val: string) => void;
  digitsMode: DigitsMode;
  onApply: () => void;
}

export const TasbeehCustomTargetSheet: React.FC<TasbeehCustomTargetSheetProps> = ({
  open,
  onClose,
  draft,
  onDraftChange,
  digitsMode,
  onApply,
}) => (
  <Sheet
    open={open}
    onClose={onClose}
    title="تحديد عدد مخصص للتسبيح"
    footer={
      <Button variant="primary" fullWidth onClick={onApply}>
        اعتماد العدد
      </Button>
    }
  >
    <div className="space-y-4">
      <p className="text-xs text-[var(--ink-2)] leading-relaxed">
        أدخل أي عدد تريد إتمامه في الدورة الواحدة (من ١ إلى ١٠٠٬٠٠٠).
      </p>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={100000}
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        aria-label="العدد المخصص للتسبيح"
        className="w-full min-h-[52px] px-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-center font-amiri text-2xl font-bold text-[var(--primary)] tabular-nums"
      />
      <div className="flex flex-wrap justify-center gap-2">
        {[7, 10, 33, 40, 50, 70, 99, 100, 300, 500, 1000].map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => onDraftChange(String(val))}
            className="min-w-[44px] min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--primary)] cursor-pointer tabular-nums"
          >
            {toArabicDigits(val, digitsMode)}
          </button>
        ))}
      </div>
    </div>
  </Sheet>
);

interface TasbeehManageSheetProps {
  open: boolean;
  onClose: () => void;
  editingId: string | null;
  formText: string;
  onFormTextChange: (v: string) => void;
  formFadl: string;
  onFormFadlChange: (v: string) => void;
  formTarget: string;
  onFormTargetChange: (v: string) => void;
  formCategory: TasbeehCategory;
  onFormCategoryChange: (v: TasbeehCategory) => void;
  savingPhrase: boolean;
  onSave: () => void;
  onCancelEdit: () => void;
  cloudPhrases: TasbeehPhrase[];
  digitsMode: DigitsMode;
  onEditPhrase: (phrase: TasbeehPhrase) => void;
  onDeletePhrase: (phrase: TasbeehPhrase) => void;
}

export const TasbeehManageSheet: React.FC<TasbeehManageSheetProps> = ({
  open,
  onClose,
  editingId,
  formText,
  onFormTextChange,
  formFadl,
  onFormFadlChange,
  formTarget,
  onFormTargetChange,
  formCategory,
  onFormCategoryChange,
  savingPhrase,
  onSave,
  onCancelEdit,
  cloudPhrases,
  digitsMode,
  onEditPhrase,
  onDeletePhrase,
}) => (
  <Sheet
    open={open}
    onClose={() => !savingPhrase && onClose()}
    title={editingId ? 'تعديل ذكر في المسبحة' : 'إدارة أذكار المسبحة السحابية'}
  >
    <div className="space-y-4">
      <Surface variant="inset" padding="md" className="space-y-3">
        <div>
          <label htmlFor="tasbeeh-form-text" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            نص الذكر *
          </label>
          <input
            id="tasbeeh-form-text"
            type="text"
            value={formText}
            onChange={(e) => onFormTextChange(e.target.value)}
            placeholder="مثال: رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ"
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm"
          />
        </div>

        <div>
          <label htmlFor="tasbeeh-form-fadl" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            الفضل أو التوضيح (اختياري)
          </label>
          <input
            id="tasbeeh-form-fadl"
            type="text"
            value={formFadl}
            onChange={(e) => onFormFadlChange(e.target.value)}
            placeholder="فضل الذكر أو ملاحظة مقتضبة..."
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="tasbeeh-form-target" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              العدد الافتراضي
            </label>
            <input
              id="tasbeeh-form-target"
              type="number"
              min={1}
              max={100000}
              value={formTarget}
              onChange={(e) => onFormTargetChange(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              التصنيف
            </label>
            <Select
              label="التصنيف"
              ariaLabel="تصنيف التسبيح"
              value={formCategory}
              onChange={(v) => onFormCategoryChange(v as TasbeehCategory)}
              options={TASBEEH_CATEGORY_META.map((c) => ({ value: c.id, label: c.label }))}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            loading={savingPhrase}
            onClick={onSave}
          >
            {editingId ? 'حفظ التعديل' : 'إضافة للمسبحة للجميع'}
          </Button>
          {editingId && (
            <Button variant="secondary" onClick={onCancelEdit}>
              إلغاء
            </Button>
          )}
        </div>
      </Surface>

      {cloudPhrases.length > 0 && (
        <ListGroup title={`الأذكار المضافة (${toArabicDigits(cloudPhrases.length, digitsMode)})`}>
          {cloudPhrases.map((p) => (
            <ListRow
              key={p.id}
              title={p.text}
              subtitle={`العدد الافتراضي: ${toArabicDigits(p.defaultTarget, digitsMode)}`}
              trailing={
                <div className="flex items-center gap-1">
                  <IconButton
                    label="تعديل"
                    variant="ghost"
                    onClick={() => onEditPhrase(p)}
                  >
                    <Edit3 className="w-4 h-4" />
                  </IconButton>
                  <IconButton
                    label="حذف"
                    variant="ghost"
                    onClick={() => onDeletePhrase(p)}
                    className="text-[var(--danger)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                </div>
              }
            />
          ))}
        </ListGroup>
      )}
    </div>
  </Sheet>
);
