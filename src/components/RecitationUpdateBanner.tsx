import React, { useMemo } from 'react';
import { CheckCircle2, Download, RefreshCw, Sparkles, X } from 'lucide-react';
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
 * Tactile 3D floating update card triggered automatically when new or updated
 * recitations are detected online.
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
      className="hide-when-keyboard fixed inset-x-3 sm:inset-x-auto sm:start-4 lg:start-[calc(var(--rail-width)+1rem)] sm:w-[390px] bottom-[calc(var(--bottom-chrome)+var(--miniplayer-height)+var(--nav-pad-bottom)+0.75rem)] lg:bottom-[calc(var(--miniplayer-height)+1rem)] z-40 rounded-lg overflow-hidden toast-3d-card border-2 border-[var(--gold)]/45 p-4 transition-all"
      role="region"
      aria-live="polite"
      aria-label="تحديثات تلاوات جديدة"
    >
      {/* Top 3D metallic sheen strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-80"
      />

      <div className="flex items-start gap-3.5">
        {/* Sculpted 3D Medallion Icon */}
        <div
          className={`w-12 h-12 shrink-0 rounded-lg flex items-center justify-center border border-[var(--gold-soft)]/65 shadow-[var(--shadow-sm)] ${
            allDone
              ? 'bg-[var(--success)] text-[var(--on-primary)]'
              : hasFailure
                ? 'bg-[var(--danger)] text-[var(--nav-active-ink)]'
                : 'bg-[var(--nav-active-bg-mid)] text-[var(--gold-soft)]'
          }`}
        >
          {allDone ? (
            <CheckCircle2 className="w-6 h-6" strokeWidth={2.3} />
          ) : isBusy ? (
            <RefreshCw className="w-6 h-6 animate-spin" strokeWidth={2.3} />
          ) : (
            <Sparkles className="w-6 h-6" strokeWidth={2.2} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className={`inline-block text-xs font-semibold tracking-wide rounded-full px-2 py-0.5 mb-1 border ${
                hasFailure
                  ? 'text-[var(--danger)] bg-[var(--danger)]/10 border-[var(--danger)]/30'
                  : 'text-[var(--gold)] bg-[var(--gold)]/12 border-[var(--gold)]/30'
              }`}>
                {allDone
                  ? 'مكتمل'
                  : isBusy
                    ? 'جاري التنزيل'
                    : hasFailure
                      ? 'تعذّر التحديث'
                      : 'تحديث جديد متاح'}
              </span>
              <h3 className="text-sm font-semibold text-[var(--ink)] leading-snug">
                {allDone
                  ? 'تم تنزيل التلاوات الجديدة بنجاح'
                  : isBusy
                    ? 'جاري تحديث التلاوات الآن…'
                    : hasFailure
                      ? 'لم يكتمل تنزيل التلاوة'
                      : pendingRecitations.length === 1
                        ? 'تتوفر تلاوة جديدة جاهزة للتحديث'
                        : `تتوفر ${countLabel} تلاوات جديدة`}
              </h3>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="إغلاق إشعار التحديث"
              title="إغلاق"
              className="btn-3d-secondary w-11 h-11 min-w-[44px] min-h-[44px] -mt-1.5 -me-1.5 shrink-0 rounded-full flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--danger)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[var(--ink-2)] leading-relaxed">
            {hasFailure
              ? progressStats.firstError || `تعذّر تنزيل ${summary}. تحقق من الاتصال أو صلاحية مشاركة الملف ثم أعد المحاولة.`
              : `${summary} — تُحفظ على جهازك للاستماع بلا إنترنت.`}
          </p>

          {isBusy && (
            <div className="pt-1.5 space-y-1.5">
              <div className="sakina-slider-track w-full">
                <div
                  className="sakina-slider-fill"
                  style={{ width: `${Math.max(6, progressStats.avgPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--primary)] tabular-nums">
                <span>
                  {toArabicDigits(progressStats.completed, digitsMode)} / {countLabel}
                </span>
                <span>{toArabicDigits(progressStats.avgPct, digitsMode)}٪</span>
              </div>
            </div>
          )}

          {!isBusy && !allDone && (
            <div className="pt-2.5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onUpdateAll}
                className="btn-3d-primary min-h-[44px] flex-1 px-4 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" strokeWidth={2.4} />
                <span>{hasFailure ? 'إعادة المحاولة' : 'تحديث الآن'}</span>
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="btn-3d-secondary min-h-[44px] px-4 rounded-md text-xs font-semibold text-[var(--ink)] cursor-pointer"
              >
                لاحقًا
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
