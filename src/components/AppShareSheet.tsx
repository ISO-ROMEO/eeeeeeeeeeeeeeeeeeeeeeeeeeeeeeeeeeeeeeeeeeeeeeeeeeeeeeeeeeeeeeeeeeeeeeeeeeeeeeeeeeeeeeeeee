import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { buildDirectShareLinks, copyTextSafely, type DirectShareLink } from '../utils/shareApp';
import { useUiStore } from '../stores';

function getPlatformIcon(id: DirectShareLink['id']) {
  switch (id) {
    case 'whatsapp':
      return <MessageCircle className="w-5 h-5" />;
    case 'telegram':
      return <Send className="w-5 h-5" />;
    case 'facebook':
      return <Globe className="w-5 h-5" />;
    case 'x':
      return <Share2 className="w-5 h-5" />;
    case 'email':
      return <Mail className="w-5 h-5" />;
    case 'sms':
      return <MessageSquare className="w-5 h-5" />;
  }
}

export const AppShareSheet: React.FC = () => {
  const payload = useUiStore((s) => s.shareSheetPayload);
  const closeShareSheet = useUiStore((s) => s.closeShareSheet);
  const showToast = useUiStore((s) => s.showToast);

  const [copied, setCopied] = useState(false);
  const [nativeBusy, setNativeBusy] = useState(false);

  const links = useMemo(() => {
    if (!payload) return [];
    return buildDirectShareLinks({
      title: payload.title,
      message: payload.message,
      url: payload.url,
    });
  }, [payload]);

  const canNativeShare = useMemo(
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    []
  );

  useEffect(() => {
    if (!payload) {
      setCopied(false);
      setNativeBusy(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeShareSheet();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, closeShareSheet]);

  if (!payload) return null;

  const fullText = `${payload.message}\n${payload.url}`;

  const handleNativeShare = async () => {
    if (nativeBusy) return;
    if (!canNativeShare) {
      const ok = await copyTextSafely(fullText);
      if (ok) {
        setCopied(true);
        showToast('تم نسخ الرابط والرسالة — يمكنك لصقها في أي تطبيق', 'success');
      } else {
        showToast('تعذر فتح نافذة المشاركة على هذا الجهاز', 'warning');
      }
      return;
    }
    setNativeBusy(true);
    try {
      await navigator.share({
        title: payload.title,
        text: payload.message,
        url: payload.url,
      });
      closeShareSheet();
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        showToast('يمكنك اختيار التطبيق مباشرة من القائمة بالأسفل', 'info');
      }
    } finally {
      setNativeBusy(false);
    }
  };

  const handleCopy = async () => {
    const ok = await copyTextSafely(fullText);
    if (ok) {
      setCopied(true);
      showToast('تم نسخ الرسالة والرابط بنجاح', 'success');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      showToast('تعذر نسخ الرابط تلقائيًا', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[color-mix(in_srgb,var(--ink)_55%,transparent)] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sakina-share-title"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeShareSheet();
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] bg-[var(--surface)] shadow-2xl">
        {/* Top ornamental gold hairline */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent"
        />

        {/* Ambient emerald sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -start-16 w-48 h-48 rounded-full bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] blur-3xl"
        />

        <div className="relative p-5 sm:p-6 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shrink-0 shadow-md">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="sakina-share-title"
                  className="font-amiri text-2xl font-semibold text-[var(--ink)] leading-tight truncate"
                >
                  مشاركة الخير
                </h2>
                <p className="text-xs text-[var(--ink-2)] mt-0.5 truncate">
                  {payload.subtitle || 'اختر التطبيق المناسب للإرسال مباشرة'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeShareSheet}
              aria-label="إغلاق نافذة المشاركة"
              className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Branded Preview Card */}
          <div className="rounded-2xl border border-[color-mix(in_srgb,var(--gold)_28%,transparent)] bg-[var(--surface-2)] p-3.5 space-y-1.5">
            <p className="text-sm font-semibold text-[var(--ink)] line-clamp-1">
              {payload.title}
            </p>
            <p className="text-xs text-[var(--ink-2)] leading-relaxed line-clamp-2">
              {payload.message}
            </p>
            <p dir="ltr" className="text-xs text-[var(--primary)] truncate pt-0.5 text-end">
              {payload.url}
            </p>
          </div>

          {/* Direct Share Targets (Zero window.open — real safe anchors) */}
          <div className="grid grid-cols-3 gap-2.5">
            {links.map((item) => {
              const isExternalHttp = item.href.startsWith('https://');
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target={isExternalHttp ? '_blank' : undefined}
                  rel={isExternalHttp ? 'noopener noreferrer' : undefined}
                  aria-label={`مشاركة عبر ${item.label}`}
                  onClick={() => {
                    window.setTimeout(() => closeShareSheet(), 180);
                  }}
                  className="group min-h-[76px] p-2.5 rounded-2xl border border-[var(--line)] bg-[var(--canvas)] hover:border-[color-mix(in_srgb,var(--gold)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] flex flex-col items-center justify-center gap-1.5 text-center transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] border border-[color-mix(in_srgb,var(--gold)_25%,transparent)] text-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[var(--on-primary)] flex items-center justify-center transition-colors">
                    {getPlatformIcon(item.id)}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap">
                    {item.label}
                  </span>
                </a>
              );
            })}
          </div>

          {/* Primary Native Device Share + Secondary Copy */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              disabled={nativeBusy}
              className="min-h-[48px] w-full rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] border border-[color-mix(in_srgb,var(--gold)_38%,transparent)] px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md hover:opacity-95 disabled:opacity-60 cursor-pointer transition-opacity"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>مشاركة عبر تطبيقات الجهاز</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[44px] w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] hover:border-[color-mix(in_srgb,var(--primary)_45%,transparent)] px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[var(--primary)]" />
                  <span>تم نسخ الرابط والرسالة</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[var(--ink-2)]" />
                  <span>نسخ الرابط والرسالة</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
