import React from 'react';
import { Sliders, Trash2 } from 'lucide-react';
import type { Recitation } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { EmptyState, IconButton, ListGroup, ListRow, Segmented, Select } from '../../design/ui';

export type OwnerRecFilter = 'all' | 'published' | 'needs_review' | 'draft';

export interface OwnerRecitationsTabProps {
  recFilter: OwnerRecFilter;
  onRecFilterChange: (next: OwnerRecFilter) => void;
  recitations: Recitation[];
  digitsMode: 'arabic' | 'latin';
  onUpdateStatus: (rec: Recitation, status: 'published' | 'needs_review' | 'draft') => void;
  onOpenSync: (recId: string) => void;
  onRequestDelete: (rec: Recitation) => void;
}

export const OwnerRecitationsTab: React.FC<OwnerRecitationsTabProps> = ({
  recFilter,
  onRecFilterChange,
  recitations,
  digitsMode,
  onUpdateStatus,
  onOpenSync,
  onRequestDelete,
}) => (
  <div className="space-y-4">
    <Segmented
      ariaLabel="تصفية التلاوات"
      value={recFilter}
      onChange={onRecFilterChange}
      options={[
        { value: 'all', label: 'الكل' },
        { value: 'published', label: 'منشورة' },
        { value: 'needs_review', label: 'مراجعة' },
        { value: 'draft', label: 'مسودة' },
      ]}
    />

    {recitations.length === 0 ? (
      <EmptyState title="لا توجد تلاوات في هذا التصنيف" />
    ) : (
      <ListGroup title={`التلاوات (${toArabicDigits(recitations.length, digitsMode)})`}>
        {recitations.map((r) => (
          <ListRow
            key={r.id}
            title={r.surahName}
            subtitle={`${toArabicDigits(r.duration || 0, digitsMode)} ث · ${toArabicDigits(
              r.listenCount || 0,
              digitsMode
            )} استماع`}
            trailing={
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <Select
                  size="sm"
                  label={`حالة ${r.surahName}`}
                  ariaLabel={`حالة ${r.surahName}`}
                  value={r.status || 'published'}
                  onChange={(val) =>
                    onUpdateStatus(r, val as 'published' | 'needs_review' | 'draft')
                  }
                  options={[
                    { value: 'published', label: 'منشورة' },
                    { value: 'needs_review', label: 'مراجعة' },
                    { value: 'draft', label: 'مسودة' },
                  ]}
                  className="w-24"
                />
                <IconButton
                  label="التزامن"
                  variant="surface"
                  onClick={() => onOpenSync(r.id)}
                >
                  <Sliders className="w-4 h-4 text-[var(--primary)]" />
                </IconButton>
                <IconButton
                  label="حذف آمن"
                  variant="ghost"
                  onClick={() => onRequestDelete(r)}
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
);
