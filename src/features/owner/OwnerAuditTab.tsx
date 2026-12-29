import React from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import type { AuditLogEntry } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { EmptyState, ListGroup, ListRow, Surface } from '../../design/ui';

export interface OwnerAuditTabProps {
  logs: AuditLogEntry[];
  loading: boolean;
  totalListens: number;
  digitsMode: 'arabic' | 'latin';
}

function formatSafeAuditDate(ts: number | string | undefined): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('ar-EG');
}

export const OwnerAuditTab: React.FC<OwnerAuditTabProps> = ({
  logs,
  loading,
  totalListens,
  digitsMode,
}) => (
  <div className="space-y-4">
    <Surface
      variant="inset"
      padding="md"
      className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"
    >
      <span className="flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-[var(--gold)]" />
        <span>سجل الإجراءات الإدارية والرقابية</span>
      </span>
      <span className="text-[var(--primary)] tabular-nums">
        إجمالي الاستماع: {toArabicDigits(totalListens, digitsMode)}
      </span>
    </Surface>

    {loading ? (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>جاري جلب السجل...</span>
      </div>
    ) : logs.length === 0 ? (
      <EmptyState title="لا توجد عمليات مسجلة في السجل حتى الآن" />
    ) : (
      <ListGroup title="أحدث العمليات">
        {logs.map((log) => (
          <ListRow
            key={log.id}
            title={log.summary}
            subtitle={`${log.action} · ${log.target}`}
            trailing={
              <span className="text-xs text-[var(--ink-2)] tabular-nums">
                {formatSafeAuditDate(log.timestamp)}
              </span>
            }
          />
        ))}
      </ListGroup>
    )}
  </div>
);
