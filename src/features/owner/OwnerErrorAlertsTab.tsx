import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { DigitsMode, ErrorReportRecord, ErrorReportSource } from '../../types';
import { formatErrorReportForCopy } from '../../services/errorReporter';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, EmptyState, Segmented, Surface } from '../../design/ui';

const SOURCE_LABELS: Record<ErrorReportSource, string> = {
  react_boundary: 'تعطل واجهة',
  window_error: 'خطأ تشغيل عام',
  unhandled_rejection: 'عملية غير مكتملة',
  audio_engine: 'مشغّل التلاوات',
  video_player: 'مشغّل مِشكاة',
  storage_sync: 'مزامنة وتخزين',
  api: 'اتصال الخادم',
  manual: 'فحص تجريبي',
};

const ROLE_LABELS: Record<string, string> = {
  guest: 'زائر',
  listener: 'مستمع',
  reader: 'قارئ',
  owner: 'مالك',
};

const PLATFORM_LABELS: Record<string, string> = {
  web: 'ويب',
  'capacitor-android': 'أندرويد',
  'capacitor-ios': 'آيفون',
  tauri: 'سطح المكتب',
};

interface OwnerErrorAlertsTabProps {
  reports: ErrorReportRecord[];
  localCount: number;
  loading: boolean;
  digitsMode: DigitsMode;
  busyId: string | null;
  sendingTest: boolean;
  onRefresh: () => void;
  onSendTestAlert: () => void;
  onToggleResolved: (report: ErrorReportRecord) => void;
  onDeleteReport: (report: ErrorReportRecord) => void;
  onClearResolved: () => void;
  onCopyReport: (text: string) => void;
}

export const OwnerErrorAlertsTab: React.FC<OwnerErrorAlertsTabProps> = ({
  reports,
  localCount,
  loading,
  digitsMode,
  busyId,
  sendingTest,
  onRefresh,
  onSendTestAlert,
  onToggleResolved,
  onDeleteReport,
  onClearResolved,
  onCopyReport,
}) => {
  const [filter, setFilter] = useState<'all' | 'open' | 'critical' | 'resolved'>('open');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fmt = (n: number) => (digitsMode === 'arabic' ? toArabicDigits(String(n)) : String(n));

  const counts = useMemo(() => {
    const open = reports.filter((r) => r.status !== 'resolved').length;
    const critical = reports.filter(
      (r) => r.status !== 'resolved' && r.severity === 'critical'
    ).length;
    const resolved = reports.filter((r) => r.status === 'resolved').length;
    return { open, critical, resolved };
  }, [reports]);

  const filtered = useMemo(() => {
    if (filter === 'open') return reports.filter((r) => r.status !== 'resolved');
    if (filter === 'critical') {
      return reports.filter((r) => r.status !== 'resolved' && r.severity === 'critical');
    }
    if (filter === 'resolved') return reports.filter((r) => r.status === 'resolved');
    return reports;
  }, [reports, filter]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        <Surface variant="elevated" padding="md" className="text-center space-y-1">
          <p className="text-xs font-medium text-[var(--ink-2)]">أعطال مفتوحة</p>
          <p className="text-2xl font-semibold tabular text-[var(--primary)]">
            {fmt(counts.open)}
          </p>
        </Surface>
        <Surface variant="elevated" padding="md" className="text-center space-y-1">
          <p className="text-xs font-medium text-[var(--ink-2)]">حرجة وعاجلة</p>
          <p className="text-2xl font-semibold tabular text-[var(--danger)]">
            {fmt(counts.critical)}
          </p>
        </Surface>
        <Surface variant="elevated" padding="md" className="text-center space-y-1">
          <p className="text-xs font-medium text-[var(--ink-2)]">تم إصلاحها</p>
          <p className="text-2xl font-semibold tabular text-[var(--ink)]">
            {fmt(counts.resolved)}
          </p>
        </Surface>
      </div>

      <Surface variant="elevated" padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <h2 className="font-amiri text-lg font-semibold text-[var(--primary)]">
              مركز تنبيهات الأعطال الهامة
            </h2>
            <p className="text-xs text-[var(--ink-2)]">
              يُرسَل أي خطأ تشغيل تلقائيًا بعد تنقيحه من البيانات الحساسة، ولا يطّلع عليه غير المالك.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={sendingTest}
              icon={<ShieldAlert className="w-4 h-4" />}
              onClick={onSendTestAlert}
            >
              تنبيه تجريبي
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={onRefresh}
            >
              تحديث
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="max-w-full overflow-x-auto no-scrollbar">
            <Segmented
              ariaLabel="تصفية تنبيهات الأعطال"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'open', label: `مفتوحة (${fmt(counts.open)})` },
                { value: 'critical', label: `حرجة (${fmt(counts.critical)})` },
                { value: 'resolved', label: `محلولة (${fmt(counts.resolved)})` },
                { value: 'all', label: `الكل (${fmt(reports.length)})` },
              ]}
            />
          </div>
          {counts.resolved > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="w-4 h-4" />}
              onClick={onClearResolved}
            >
              مسح المحلولة
            </Button>
          )}
        </div>

        {localCount > 0 && (
          <p className="text-xs text-[var(--muted)]">
            المحفوظ محليًا على هذا الجهاز: {fmt(localCount)} سجل
          </p>
        )}
      </Surface>

      {filtered.length === 0 ? (
        <Surface variant="inset" padding="lg">
          <EmptyState
            icon={<CheckCircle2 className="w-7 h-7" />}
            title={filter === 'open' || filter === 'critical' ? 'لا توجد أعطال مفتوحة حاليًا' : 'لا توجد سجلات في هذا التصنيف'}
            description="النظام يراقب التشغيل لحظيًا وسيصلك تنبيه فوري داخل الديوان عند حدوث أي خطأ."
          />
        </Surface>
      ) : (
        <div className="space-y-3">
          {filtered.map((report) => {
            const isResolved = report.status === 'resolved';
            const isCritical = report.severity === 'critical' && !isResolved;
            const isExpanded = expandedId === report.id;
            const isBusy = busyId === report.id;
            const sevLabel =
              report.severity === 'critical'
                ? 'حرج'
                : report.severity === 'high'
                  ? 'عالي'
                  : 'متوسط';
            const createdDate = new Date(report.createdAt);
            const formattedDate = Number.isNaN(createdDate.getTime())
              ? '—'
              : createdDate.toLocaleString('ar-EG', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

            return (
              <Surface
                key={report.id}
                variant="elevated"
                padding="md"
                className={`space-y-2.5 border ${
                  isCritical
                    ? 'border-[var(--danger)]/45'
                    : isResolved
                      ? 'border-[var(--line)] opacity-85'
                      : 'border-[var(--gold)]/35'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${
                        isResolved
                          ? 'bg-[var(--primary-tint)] text-[var(--primary)]'
                          : isCritical
                            ? 'bg-[var(--danger-tint)] text-[var(--danger)]'
                            : 'bg-[var(--surface-2)] text-[var(--ink)]'
                      }`}
                    >
                      {isResolved ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span
                          className={`font-semibold ${
                            isResolved
                              ? 'text-[var(--primary)]'
                              : isCritical
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--ink)]'
                          }`}
                        >
                          {isResolved ? 'تم إصلاحه' : sevLabel}
                        </span>
                        <span className="text-[var(--muted)]">•</span>
                        <span className="text-[var(--ink-2)] font-medium">
                          {SOURCE_LABELS[report.source] || report.source}
                        </span>
                        <span className="text-[var(--muted)]">•</span>
                        <span className="text-[var(--ink-2)]">
                          {ROLE_LABELS[report.userRole] || report.userRole}
                        </span>
                        <span className="text-[var(--muted)]">•</span>
                        <span className="text-[var(--ink-2)]">
                          {PLATFORM_LABELS[report.platform] || report.platform}
                        </span>
                        <span className="text-[var(--muted)]">•</span>
                        <span dir="ltr" className="text-[var(--muted)] tabular">
                          v{report.appVersion}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[var(--ink)] leading-relaxed break-words">
                        {report.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)]">
                        <span dir="ltr" className="truncate max-w-full">
                          {report.route}
                        </span>
                        <span className="tabular">{formattedDate}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {report.stackSnippet && isExpanded && (
                  <pre
                    dir="ltr"
                    className="rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 text-xs text-[var(--ink-2)] overflow-x-auto whitespace-pre-wrap break-all leading-relaxed"
                  >
                    {report.stackSnippet}
                  </pre>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant={isResolved ? 'ghost' : 'primary'}
                      size="sm"
                      loading={isBusy}
                      icon={
                        isResolved ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )
                      }
                      onClick={() => onToggleResolved(report)}
                    >
                      {isResolved ? 'إعادة فتح' : 'تحديد كمُصلح'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Copy className="w-4 h-4" />}
                      onClick={() => onCopyReport(formatErrorReportForCopy(report))}
                    >
                      نسخ التقرير
                    </Button>
                    {report.stackSnippet && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={
                          isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )
                        }
                        onClick={() => setExpandedId(isExpanded ? null : report.id)}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? 'إخفاء التفاصيل' : 'التفاصيل التقنية'}
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    icon={<Trash2 className="w-4 h-4" />}
                    onClick={() => onDeleteReport(report)}
                  >
                    حذف
                  </Button>
                </div>
              </Surface>
            );
          })}
        </div>
      )}
    </div>
  );
};
