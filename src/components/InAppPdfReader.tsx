import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Maximize2,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from 'pdfjs-dist/types/src/display/api';
import { toArabicDigits } from '../utils/arabicNumbers';
import { sanitizeSafeHttpsUrl } from '../utils/universalShare';
import { useUserDataStore } from '../stores';
import { useBodyScrollLock } from '../utils/scrollLock';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const LAST_PAGE_STORAGE_PREFIX = 'fh_pdf_last_page_v1_';

export interface InAppPdfSource {
  id: string;
  title: string;
  author?: string;
  /** Raw PDF bytes loaded from offline Cache Storage */
  data?: ArrayBuffer | Uint8Array | null;
  /** Optional HTTPS URL when opening remotely without offline copy */
  remoteUrl?: string;
  /** True when opened from offline local storage */
  isOffline?: boolean;
}

interface InAppPdfReaderProps {
  source: InAppPdfSource | null;
  onClose: () => void;
}

function readLastPage(bookId: string): number {
  try {
    const raw = window.localStorage.getItem(`${LAST_PAGE_STORAGE_PREFIX}${bookId}`);
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  } catch {
    return 1;
  }
}

function saveLastPage(bookId: string, pageNum: number): void {
  try {
    window.localStorage.setItem(`${LAST_PAGE_STORAGE_PREFIX}${bookId}`, String(pageNum));
  } catch {
    // ignore storage quota errors
  }
}

export const InAppPdfReader: React.FC<InAppPdfReaderProps> = ({ source, onClose }) => {
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);

  const safeExternalUrl = sanitizeSafeHttpsUrl(source?.remoteUrl);

  useBodyScrollLock(Boolean(source));

  // Measure container width for responsive fit-to-width rendering
  useEffect(() => {
    if (!source) return;
    const el = viewerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const width = Math.max(260, el.clientWidth - 24);
      setContainerWidth(width);
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [source]);

  // Load PDF document from cached bytes or remote URL
  useEffect(() => {
    if (!source) return;
    let cancelled = false;

    const loadDoc = async () => {
      setLoading(true);
      setErrorMsg(null);
      setNumPages(0);
      setZoom(1);

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (err) {
          console.warn('[InAppPdfReader] render cancel failed:', err);
        }
        renderTaskRef.current = null;
      }

      pdfDocRef.current = null;
      if (loadingTaskRef.current) {
        try {
          await loadingTaskRef.current.destroy();
        } catch (err) {
          console.warn('[InAppPdfReader] loadingTask destroy failed:', err);
        }
        loadingTaskRef.current = null;
      }

      try {
        let taskInput: { data?: Uint8Array; url?: string; withCredentials?: boolean };
        if (source.data && source.data.byteLength > 0) {
          // Clone buffer so pdf.js worker transfer cannot detach the caller's copy
          const raw =
            source.data instanceof Uint8Array ? source.data : new Uint8Array(source.data);
          const copy = new Uint8Array(raw.byteLength);
          copy.set(raw);
          taskInput = { data: copy };
        } else if (safeExternalUrl) {
          taskInput = { url: safeExternalUrl, withCredentials: false };
        } else {
          throw new Error('لم يُعثر على ملف PDF صالح لفتحه داخل التطبيق.');
        }

        const loadingTask = pdfjsLib.getDocument(taskInput);
        loadingTaskRef.current = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        pdfDocRef.current = doc;
        const total = Math.max(1, doc.numPages);
        const savedPage = Math.min(total, readLastPage(source.id));
        setNumPages(total);
        setPageNumber(savedPage);
        setPageInput(String(savedPage));
      } catch (err) {
        if (cancelled) return;
        console.warn('[InAppPdfReader] PDF load failed:', err);
        const detail = err instanceof Error ? err.message : '';
        if (/invalid pdf/i.test(detail)) {
          setErrorMsg('الملف المحفوظ تالف أو غير مكتمل. احذف النسخة ثم أعد تنزيل الكتاب.');
        } else if (/cors|network|failed to fetch|missing/i.test(detail)) {
          setErrorMsg(
            'تعذّر عرض الكتاب مباشرة بسبب قيود خادم المصدر. يمكنك حفظه أو فتحه خارجيًا.'
          );
        } else {
          setErrorMsg('تعذّر عرض الكتاب داخل التطبيق الآن. جرّب إعادة المحاولة أو الفتح خارجيًا.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadDoc();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (err) {
          console.warn('[InAppPdfReader] cleanup render cancel failed:', err);
        }
        renderTaskRef.current = null;
      }
      pdfDocRef.current = null;
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy().catch((err) => {
          console.warn('[InAppPdfReader] cleanup destroy failed:', err);
        });
        loadingTaskRef.current = null;
      }
    };
  }, [source, safeExternalUrl]);

  // Render active page onto canvas
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!source || !doc || !canvas || numPages <= 0 || containerWidth <= 0) return;

    let cancelled = false;

    const renderPage = async () => {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (err) {
          console.warn('[InAppPdfReader] prior render cancel failed:', err);
        }
        renderTaskRef.current = null;
      }

      setRendering(true);
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.max(0.5, containerWidth / Math.max(1, baseViewport.width));
        const finalScale = Math.min(3.5, Math.max(0.5, fitScale * zoom));
        const viewport = page.getViewport({ scale: finalScale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;

        saveLastPage(source.id, pageNumber);
      } catch (err) {
        const name = (err as { name?: string })?.name || '';
        if (name !== 'RenderingCancelledException' && !cancelled) {
          console.warn('[InAppPdfReader] page render failed:', err);
          setErrorMsg('تعذّر رسم هذه الصفحة. جرّب التنقل إلى صفحة أخرى أو إعادة الفتح.');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
    };
  }, [source, numPages, pageNumber, zoom, containerWidth]);

  // Keyboard shortcuts (Escape to close, arrows to flip pages)
  useEffect(() => {
    if (!source) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && pageNumber < numPages) {
        setPageNumber((p) => {
          const next = Math.min(numPages, p + 1);
          setPageInput(String(next));
          return next;
        });
      } else if (e.key === 'ArrowRight' && pageNumber > 1) {
        setPageNumber((p) => {
          const next = Math.max(1, p - 1);
          setPageInput(String(next));
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [source, onClose, pageNumber, numPages]);

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, Math.round(target)));
      setPageNumber(clamped);
      setPageInput(String(clamped));
      if (viewerRef.current) viewerRef.current.scrollTop = 0;
    },
    [numPages]
  );

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pageInput
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 1) {
      goToPage(parsed);
    } else {
      setPageInput(String(pageNumber));
    }
  };

  if (!source) return null;

  return (
    <div
      className="fixed inset-0 z-layer-modal flex flex-col bg-[var(--bg)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-label={`قارئ الكتاب: ${source.title}`}
      dir="rtl"
    >
      {/* Top reader bar */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 pt-[max(0.625rem,var(--safe-top))] border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="min-w-0 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق قارئ الكتاب"
            className="w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] hover:border-[var(--primary)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-amiri text-lg font-semibold text-[var(--ink)] leading-tight truncate">
              {source.title}
            </h2>
            <div className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
              {source.author && <span className="truncate">{source.author}</span>}
              {source.isOffline && (
                <span className="inline-flex items-center gap-1 shrink-0 font-medium text-[var(--gold)]">
                  <WifiOff className="w-3.5 h-3.5" />
                  نسخة محلية
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {safeExternalUrl && (
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح الملف خارجيًا"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </header>

      {/* Scrollable canvas area */}
      <div
        ref={viewerRef}
        className="flex-1 overflow-auto bg-[var(--surface-2)] px-3 py-4 flex flex-col items-center justify-start"
      >
        {loading ? (
          <div className="my-auto flex flex-col items-center gap-3 text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
            <p className="text-sm font-medium text-[var(--ink-2)]">جارٍ فتح صفحات الكتاب...</p>
          </div>
        ) : errorMsg ? (
          <div className="my-auto max-w-sm w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[var(--danger)] mx-auto" />
            <p className="text-sm font-semibold text-[var(--ink)]">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {safeExternalUrl && (
                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح خارجيًا</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        ) : (
          <div className="relative rounded-md overflow-hidden border border-[var(--line)] bg-[var(--surface)] shadow-md">
            <canvas ref={canvasRef} className="block max-w-none" />
            {rendering && (
              <div className="absolute top-2 end-2 rounded-full bg-[var(--surface)] border border-[var(--line)] p-1.5 shadow-sm">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom controls toolbar */}
      {!loading && !errorMsg && numPages > 0 && (
        <footer className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 pb-[max(0.625rem,var(--safe-bottom))] border-t border-[var(--line)] bg-[var(--surface)]">
          {/* Page navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageNumber <= 1}
              onClick={() => goToPage(pageNumber - 1)}
              aria-label="الصفحة السابقة"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <form onSubmit={handlePageSubmit} className="flex items-center gap-1.5 text-xs">
              <input
                type="text"
                inputMode="numeric"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={handlePageSubmit}
                aria-label="رقم الصفحة"
                className="w-12 h-11 min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-center text-sm font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--primary)] focus:outline-none"
              />
              <span className="text-[var(--ink-2)] tabular-nums">
                / {toArabicDigits(numPages, digitsMode)}
              </span>
            </form>

            <button
              type="button"
              disabled={pageNumber >= numPages}
              onClick={() => goToPage(pageNumber + 1)}
              aria-label="الصفحة التالية"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={zoom <= 0.7}
              onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.2) * 10) / 10))}
              aria-label="تصغير الصفحة"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="ملاءمة العرض"
              className="min-w-[56px] h-11 min-h-[44px] px-2.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] tabular-nums flex items-center justify-center gap-1 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>{toArabicDigits(Math.round(zoom * 100), digitsMode)}%</span>
            </button>
            <button
              type="button"
              disabled={zoom >= 2.6}
              onClick={() => setZoom((z) => Math.min(2.6, Math.round((z + 0.2) * 10) / 10))}
              aria-label="تكبير الصفحة"
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
};
