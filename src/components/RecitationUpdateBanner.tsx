import React, { useMemo } from 'react';
import { AppIcon, RefreshIcon } from '../icons';
import type { Recitation } from '../types';
import type { DownloadTask } from '../services/downloadManager';
import { formatPendingSurahSummary } from '../services/recitationUpdates';
import { toArabicDigits } from '../utils/arabicNumbers';
import { useUserDataStore } from '../stores';

interface RecitationUpdateBannerProps {
  pendingRecitations: Recitation[];
  tasks: Record<string, DownloadTask>;
  updating: boolean;
  onUpdateAll: () => void;
  onDismiss: () => void;
}

/**
 * Compact, non-blocking update strip docked near the top edge so it never covers
 * the hero action buttons on mobile or the gallery cards on desktop.
 */
export const RecitationUpdateBanner: React.FC<RecitationUpdateBannerProps> = ({
  pendingRecitations,
  tasks,
  updating,
  onUpdateAll,
  onDismiss,
}) => {
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);

  const progressStats = useMemo(() => {
    if (pendingRecitations.length === 0) {
      return { avgPct: 0, completed: 0, failed: 0, active: false, firstError: '' };
    }
    let sum = 0;
    let completed = 0;
    let failed = 0;
    let active = false;
    let firstError = '';
    for (const rec of pendingRecitations) {
      const t = tasks[rec.id];
      if (!t) continue;
      if (t.status === 'completed') {
        sum += 100;
        completed += 1;
      } else if (t.status === 'downloading' || t.status === 'queued') {
        sum += t.progressPct;
        active = true;
      } else if (t.status === 'failed') {
        failed += 1;
        if (!firstError && t.error) firstError = t.error;
      }
    }
    return {
      avgPct: Math.round(sum / pendingRecitations.length),
      completed,
      failed,
      active,
      firstError,
    };
  }, [pendingRecitations, tasks]);

  if (pendingRecitations.length === 0) return null;

  const isBusy = updating || progressStats.active;
  const allDone =
    progressStats.completed === pendingRecitations.length && pendingRecitations.length > 0;
  const hasFailure = !isBusy && !allDone && progressStats.failed > 0;
  const countLabel = toArabicDigits(pendingRecitations.length, digitsMode);
  const summary = formatPendingSurahSummary(pendingRecitations);

  return (
    <div
      className="hide-when-keyboard w-full bg-[var(--surface)] border-b border-[var(--line-strong)] px-3 sm:px-5 py-2 transition-all"
      role="region"
      aria-live="polite"
      aria-label="تحديثات تلاوات جديدة"
    >
      <div className="max-w-5xl mx-auto flex items-center gap-3">
        <div
          className={`w-8 h-8 shrink-0 rounded-md flex items-center justify-center ${
            allDone
              ? 'bg-[var(--primary)] text-[var(--on-primary)]'
              : hasFailure
                ? 'bg-[var(--danger)] text-[var(--on-primary)]'
                : 'bg-[var(--primary-tint)] text-[var(--primary)]'
          }`}
        >
          {allDone ? (
            <AppIcon name="check" size={16} />
          ) : isBusy ? (
            <RefreshIcon size={16} className="animate-spin" />
          ) : (
            <AppIcon name="download" size={16} active />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[var(--ink)] truncate">
            {allDone
              ? 'اكتمل تنزيل التلاوات الجديدة'
              : isBusy
                ? `جاري التحديث (${toArabicDigits(progressStats.avgPct, digitsMode)}٪)`
                : hasFailure
                  ? 'تعذّر إكمال تنزيل التلاوة'
                  : pendingRecitations.length === 1
                    ? `تلاوة جديدة: ${summary}`
                    : `${countLabel} تلاوات جديدة متاحة`}
          </p>
          {hasFailure && progressStats.firstError ? (
            <p className="text-xs text-[var(--danger)] truncate">{progressStats.firstError}</p>
          ) : isBusy ? (
            <div className="mt-1 h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-200"
                style={{ width: `${Math.max(8, progressStats.avgPct)}%` }}
              />
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isBusy && !allDone && (
            <button
              type="button"
              onClick={onUpdateAll}
              className="min-h-[36px] px-3 rounded-md bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold cursor-pointer hover:opacity-95 active:scale-[0.98]"
            >
              {hasFailure ? 'إعادة' : 'تحديث'}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="إغلاق إشعار التحديث"
            className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-md flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <AppIcon name="close" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
