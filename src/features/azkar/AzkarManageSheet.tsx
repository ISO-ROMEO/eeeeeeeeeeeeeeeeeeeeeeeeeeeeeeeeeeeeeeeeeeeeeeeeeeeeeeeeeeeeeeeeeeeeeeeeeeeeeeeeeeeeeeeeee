import React from 'react';
import { AZKAR_CATEGORIES_LIST } from '../../data/azkarDatabase';
import { Button, Select, Sheet } from '../../design/ui';

interface AzkarManageSheetProps {
  open: boolean;
  onClose: () => void;
  editingId: string | null;
  savingDhikr: boolean;
  formCategoryId: string;
  onCategoryChange: (v: string) => void;
  formTitle: string;
  onTitleChange: (v: string) => void;
  formCount: string;
  onCountChange: (v: string) => void;
  formText: string;
  onTextChange: (v: string) => void;
  formFadl: string;
  onFadlChange: (v: string) => void;
  formSource: string;
  onSourceChange: (v: string) => void;
  onSave: () => void;
}

export const AzkarManageSheet: React.FC<AzkarManageSheetProps> = ({
  open,
  onClose,
  editingId,
  savingDhikr,
  formCategoryId,
  onCategoryChange,
  formTitle,
  onTitleChange,
  formCount,
  onCountChange,
  formText,
  onTextChange,
  formFadl,
  onFadlChange,
  formSource,
  onSourceChange,
  onSave,
}) => (
  <Sheet
    open={open}
    onClose={() => {
      if (!savingDhikr) onClose();
    }}
    title={editingId ? 'تعديل ذكر مضاف' : 'إضافة ذكر جديد للأذكار'}
    footer={
      <Button
        variant="primary"
        fullWidth
        loading={savingDhikr}
        onClick={onSave}
      >
        {editingId ? 'حفظ التعديل' : 'نشر الذكر في الباب'}
      </Button>
    }
  >
    <div className="space-y-3">
      <div>
        <label htmlFor="azkar-manage-category" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          الباب
        </label>
        <Select
          id="azkar-manage-category"
          label="الباب"
          ariaLabel="اختيار باب الأذكار"
          searchable
          searchPlaceholder="ابحث في أبواب الأذكار..."
          value={formCategoryId}
          onChange={onCategoryChange}
          options={AZKAR_CATEGORIES_LIST.map((cat) => ({ value: cat.id, label: cat.name }))}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label htmlFor="azkar-manage-title" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            العنوان *
          </label>
          <input
            id="azkar-manage-title"
            type="text"
            value={formTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="مثال: دعاء السكينة"
            className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm"
          />
        </div>
        <div>
          <label htmlFor="azkar-manage-count" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            التكرار
          </label>
          <input
            id="azkar-manage-count"
            type="number"
            min={1}
            max={1000}
            value={formCount}
            onChange={(e) => onCountChange(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <label htmlFor="azkar-manage-text" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          نص الذكر أو الدعاء *
        </label>
        <textarea
          id="azkar-manage-text"
          rows={4}
          value={formText}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="اكتب نص الذكر مشكولًا أو واضحًا..."
          className="w-full p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm leading-relaxed"
        />
      </div>

      <div>
        <label htmlFor="azkar-manage-fadl" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          الفضل (اختياري)
        </label>
        <input
          id="azkar-manage-fadl"
          type="text"
          value={formFadl}
          onChange={(e) => onFadlChange(e.target.value)}
          placeholder="فضل قراءة هذا الذكر..."
          className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
      </div>

      <div>
        <label htmlFor="azkar-manage-source" className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          المصدر أو التخريج (اختياري)
        </label>
        <input
          id="azkar-manage-source"
          type="text"
          value={formSource}
          onChange={(e) => onSourceChange(e.target.value)}
          placeholder="مثال: رواه مسلم، أو دعاء مأثور"
          className="w-full min-h-[44px] px-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-sm"
        />
      </div>
    </div>
  </Sheet>
);
