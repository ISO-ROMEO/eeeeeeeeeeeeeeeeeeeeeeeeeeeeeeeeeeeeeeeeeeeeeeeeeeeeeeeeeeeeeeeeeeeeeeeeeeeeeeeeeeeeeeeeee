import React, { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Button, Sheet } from '../design/ui';
import { toArabicDigits } from '../utils/arabicNumbers';
import { useUiStore } from '../stores/uiStore';

export interface ConfirmDeleteRequest {
  title?: string;
  itemName: string;
  description?: string;
  freedBytes?: number;
  confirmLabel?: string;
  /** Runs immediately if no undoWindowMs, or after the 5-second undo window. */
  onConfirm: () => void | Promise<void>;
  /** Optional hook invoked if the user clicks "تراجع" within the 5-second window. */
  onUndo?: () => void;
  /** Deferred delete window in ms (default 5000ms). Set 0 for immediate execution. */
  undoWindowMs?: number;
}

interface ConfirmStoreState {
  request: ConfirmDeleteRequest | null;
  openConfirm: (req: ConfirmDeleteRequest) => void;
  closeConfirm: () => void;
}

export const useConfirmStore = create<ConfirmStoreState>((set) => ({
  request: null,
  openConfirm: (request) => set({ request }),
  closeConfirm: () => set({ request: null }),
}));

export function requestDeleteConfirmation(req: ConfirmDeleteRequest): void {
  useConfirmStore.getState().openConfirm(req);
}

export function formatFreedSpace(bytes?: number): string | null {
  if (!Number.isFinite(bytes) || !bytes || bytes <= 0) return null;
  if (bytes >= 1024 * 1024 * 1024) {
    return `${toArabicDigits((bytes / (1024 * 1024 * 1024)).toFixed(2))} جيجابايت`;
  }
  if (bytes >= 1024 * 1024) {
    return `${toArabicDigits((bytes / (1024 * 1024)).toFixed(1))} ميجابايت`;
  }
  if (bytes >= 1024) {
    return `${toArabicDigits(Math.round(bytes / 1024))} كيلوبايت`;
  }
  return `${toArabicDigits(Math.round(bytes))} بايت`;
}

export interface ConfirmSheetProps {
  open: boolean;
  title?: string;
  itemName: string;
  description?: string;
  freedBytes?: number;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  open,
  title = 'تأكيد الحذف',
  itemName,
  description,
  freedBytes,
  confirmLabel = 'حذف',
  busy = false,
  onCancel,
  onConfirm,
}) => {
  const freedLabel = formatFreedSpace(freedBytes);

  return (
    <Sheet
      open={open}
      onClose={onCancel}
      title={title}
      maxWidthClass="md:max-w-md"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'جارٍ الحذف...' : confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-start">
        <p className="text-sm font-semibold text-[var(--ink)] leading-relaxed">
          هل تريد حذف «{itemName}»؟
        </p>
        {description && (
          <p className="text-xs text-[var(--ink-2)] leading-relaxed">{description}</p>
        )}
        {freedLabel && (
          <p className="text-xs font-medium text-[var(--ink-2)]">
            المساحة التي ستُحرَّر: <span className="text-[var(--ink)] font-semibold">{freedLabel}</span>
          </p>
        )}
        <p className="text-xs text-[var(--ink-2)]">
          يمكنك التراجع عن الحذف خلال ٥ ثوانٍ من ظهوره في الإشعار.
        </p>
      </div>
    </Sheet>
  );
};

/** Global mounted host for ConfirmSheet with 5-second deferred Undo toast (B6). */
export const ConfirmSheetHost: React.FC = () => {
  const request = useConfirmStore((s) => s.request);
  const closeConfirm = useConfirmStore((s) => s.closeConfirm);
  const showToast = useUiStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!request) setBusy(false);
  }, [request]);

  if (!request) return null;

  const handleConfirm = async () => {
    const req = request;
    const undoWindow = req.undoWindowMs ?? 5000;
    closeConfirm();

    if (undoWindow <= 0) {
      setBusy(true);
      try {
        await req.onConfirm();
      } catch (err) {
        console.warn('[ConfirmSheet] delete action failed:', err);
        showToast('تعذّر إتمام الحذف. حاول مرة أخرى.', 'danger');
      } finally {
        setBusy(false);
      }
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      try {
        await req.onConfirm();
      } catch (err) {
        console.warn('[ConfirmSheet] deferred delete failed:', err);
        showToast('تعذّر إتمام الحذف. حاول مرة أخرى.', 'danger');
      }
    }, undoWindow);

    showToast(`سيُحذف «${req.itemName}»`, 'info', undoWindow, {
      label: 'تراجع',
      onClick: () => {
        cancelled = true;
        window.clearTimeout(timer);
        req.onUndo?.();
        showToast('تم التراجع عن الحذف.', 'success', 2500);
      },
    });
  };

  return (
    <ConfirmSheet
      open={Boolean(request)}
      title={request.title}
      itemName={request.itemName}
      description={request.description}
      freedBytes={request.freedBytes}
      confirmLabel={request.confirmLabel}
      busy={busy}
      onCancel={closeConfirm}
      onConfirm={() => {
        void handleConfirm();
      }}
    />
  );
};
