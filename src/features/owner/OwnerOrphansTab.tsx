import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { OrphanAssetRecord } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, EmptyState, IconButton, ListGroup, ListRow } from '../../design/ui';

export interface OwnerOrphansTabProps {
  orphans: OrphanAssetRecord[];
  loading: boolean;
  digitsMode: 'arabic' | 'latin';
  onRefresh: () => void;
  onDismiss: (orphan: OrphanAssetRecord) => void;
}

export const OwnerOrphansTab: React.FC<OwnerOrphansTabProps> = ({
  orphans,
  loading,
  digitsMode,
  onRefresh,
  onDismiss,
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs text-[var(--ink-2)]">
        مسارات التخزين التي حُذفت أو استُبدلت لإزالتها لاحقًا من التخزين السحابي بأمان.
      </p>
      <IconButton label="تحديث اليتامى" variant="surface" disabled={loading} onClick={onRefresh}>
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </IconButton>
    </div>

    {orphans.length === 0 ? (
      <EmptyState title="طابور الملفات اليتيمة فارغ" />
    ) : (
      <ListGroup title="الملفات المدرجة للتنظيف">
        {orphans.map((o) => (
          <ListRow
            key={o.id}
            title={o.storagePath}
            subtitle={`سورة ${toArabicDigits(o.surahNumber, digitsMode)} · ${
              o.reason === 'replaced' ? 'استبدال' : 'حذف'
            }`}
            trailing={
              <Button variant="secondary" size="sm" onClick={() => onDismiss(o)}>
                تمت المعالجة
              </Button>
            }
          />
        ))}
      </ListGroup>
    )}
  </div>
);
