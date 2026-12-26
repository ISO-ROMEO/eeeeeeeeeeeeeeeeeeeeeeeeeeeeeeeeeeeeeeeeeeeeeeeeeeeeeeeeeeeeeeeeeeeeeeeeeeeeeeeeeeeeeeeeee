import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { useBodyScrollLock } from '../../utils/scrollLock';
import { useBottomSheetDrag } from '../../utils/useBottomSheetDrag';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  fullScreen?: boolean;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidthClass = 'md:max-w-xl',
  fullScreen = false,
}) => {
  useBodyScrollLock(open);

  const { scrollBodyRef, triggerAnimatedClose, backdropStyle, sheetStyle, dragHandleProps } =
    useBottomSheetDrag({
      isOpen: open,
      onClose,
    });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerAnimatedClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, triggerAnimatedClose]);

  if (!open || typeof document === 'undefined') return null;

  if (fullScreen) {
    return createPortal(
      <div
        className="fixed inset-0 z-layer-fullscreen-sheet flex flex-col bg-[var(--canvas)] text-[var(--ink)] overscroll-none"
        role="dialog"
        aria-modal="true"
        aria-label={title || 'عرض بملء الشاشة'}
      >
        <header className="shrink-0 pt-safe pb-3 px-4 sm:px-6 bg-[var(--surface)] border-b border-[var(--line-strong)] shadow-[0_6px_18px_-10px_rgba(6,28,22,0.22)] flex items-center justify-between gap-3">
          <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)] truncate">
            {title || ''}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[42px] px-4 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-2)] hover:border-[var(--primary)] hover:text-[var(--primary)] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto sheet-scroll-area px-4 sm:px-6 py-5 pb-safe-page">
          <div className="max-w-3xl mx-auto w-full">{children}</div>
        </div>

        {footer && (
          <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-[var(--line)] bg-[var(--surface)] pb-safe">
            <div className="max-w-3xl mx-auto w-full">{footer}</div>
          </div>
        )}
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-layer-sheet flex items-end justify-center p-0 sm:px-3 touch-none overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'نافذة خيارات'}
      onWheel={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
      onTouchMove={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div
        className="fixed inset-0 bg-[#051410]/58 backdrop-blur-[4px] touch-none"
        style={backdropStyle}
        onClick={triggerAnimatedClose}
        onTouchMove={(e) => e.preventDefault()}
        aria-hidden="true"
      />
      <div
        style={sheetStyle}
        className={`relative z-10 w-full ${maxWidthClass} max-h-[86dvh] flex flex-col text-[var(--ink)] rounded-t-[26px] sheet-3d-frame sheet-3d-inner-rim overflow-hidden`}
      >
        <div
          {...dragHandleProps}
          className="pt-3 pb-1.5 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none shrink-0"
          aria-hidden="true"
        >
          <span className="w-12 h-1.5 rounded-full bg-[var(--gold)]/65 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]" />
        </div>

        <div className="px-5 py-2.5 flex items-center justify-between gap-3 border-b border-[var(--line)]/85 shrink-0">
          <h2 className="font-amiri text-lg sm:text-xl font-bold text-[var(--ink)] truncate">
            {title || ''}
          </h2>
          <IconButton label="إغلاق" variant="surface" onClick={triggerAnimatedClose}>
            <X className="w-4.5 h-4.5" />
          </IconButton>
        </div>

        <div
          ref={scrollBodyRef}
          className="flex-1 overflow-y-auto sheet-scroll-area px-5 py-4 space-y-4"
        >
          {children}
        </div>

        {footer ? (
          <div className="px-5 py-3 border-t border-[var(--line)] bg-[var(--surface)]/90 backdrop-blur-sm pb-safe shrink-0">
            {footer}
          </div>
        ) : (
          <div className="pb-[max(0.75rem,var(--nav-pad-bottom))] shrink-0" aria-hidden="true" />
        )}
      </div>
    </div>,
    document.body
  );
};
