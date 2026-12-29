import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore, type ToastTone } from '../../stores/uiStore';

const TONE_META: Record<
  ToastTone,
  {
    borderClass: string;
    stripClass: string;
    iconBgClass: string;
    btnClass: string;
    actionBtnClass: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  info: {
    borderClass: 'border-[var(--primary)]/45',
    stripClass: 'bg-gradient-to-l from-[#188B72] via-[#D9B45B] to-[#0E6653]',
    iconBgClass: 'btn-3d-primary text-[var(--on-primary)]',
    btnClass: 'btn-3d-tinted text-[var(--primary)]',
    actionBtnClass: 'btn-3d-primary text-[var(--on-primary)]',
    Icon: Info,
  },
  success: {
    borderClass: 'border-[var(--success)]/50',
    stripClass: 'bg-gradient-to-l from-[#10B981] via-[#34D399] to-[#059669]',
    iconBgClass: 'btn-3d-primary text-[var(--on-primary)]',
    btnClass: 'btn-3d-tinted text-[var(--success)]',
    actionBtnClass: 'btn-3d-primary text-[var(--on-primary)]',
    Icon: CheckCircle2,
  },
  warning: {
    borderClass: 'border-[var(--warning)]/55',
    stripClass: 'bg-gradient-to-l from-[#F59E0B] via-[#FCD34D] to-[#B45309]',
    iconBgClass: 'btn-3d-amber text-[#FFFBEB]',
    btnClass: 'btn-3d-gold text-[#1F1503]',
    actionBtnClass: 'btn-3d-amber text-[#FFFBEB]',
    Icon: AlertTriangle,
  },
  danger: {
    borderClass: 'border-[var(--danger)]/55',
    stripClass: 'bg-gradient-to-l from-[#EF4444] via-[#F87171] to-[#991B1B]',
    iconBgClass: 'btn-3d-danger text-[#FFFDFB]',
    btnClass: 'btn-3d-danger text-[#FFFDFB]',
    actionBtnClass: 'btn-3d-danger text-[#FFFDFB]',
    Icon: XCircle,
  },
};

export const ToastContainer: React.FC = () => {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      dir="rtl"
      aria-live="polite"
      className="fixed top-[max(1rem,calc(var(--safe-top)+0.5rem))] inset-x-0 z-layer-toast flex flex-col items-center gap-2.5 px-4 pointer-events-none"
    >
      {toasts.map((toast) => {
        const meta = TONE_META[toast.tone];
        const Icon = meta.Icon;
        return (
          <div
            key={toast.id}
            role="status"
            style={{ ['--toast-duration' as string]: `${toast.durationMs > 0 ? toast.durationMs : 3800}ms` }}
            className={`toast-3d-card pointer-events-auto relative max-w-md w-full rounded-lg border-2 px-3.5 py-3 overflow-hidden flex items-center gap-3 ${meta.borderClass}`}
          >
            {/* Semantic 3D Icon Medallion */}
            <div
              className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 pointer-events-none ${meta.iconBgClass}`}
              aria-hidden="true"
            >
              <Icon className="w-4.5 h-4.5" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-[13px] font-semibold text-[var(--ink)] text-start leading-snug">
                {toast.text}
              </p>
            </div>

            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  dismissToast(toast.id);
                }}
                className={`min-h-[44px] px-3.5 rounded-md text-xs font-semibold shrink-0 cursor-pointer select-none inline-flex items-center justify-center ${meta.actionBtnClass}`}
              >
                {toast.action.label}
              </button>
            )}

            <button
              type="button"
              aria-label="إغلاق التنبيه"
              onClick={() => dismissToast(toast.id)}
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-md flex items-center justify-center cursor-pointer shrink-0 select-none ${meta.btnClass}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Bottom animated countdown progress bar */}
            {toast.durationMs > 0 && (
              <div className="absolute bottom-0 inset-x-0 h-[3px] bg-[var(--surface-2)]/50 overflow-hidden" aria-hidden="true">
                <div className={`h-full w-full animate-toast-progress ${meta.stripClass}`} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

