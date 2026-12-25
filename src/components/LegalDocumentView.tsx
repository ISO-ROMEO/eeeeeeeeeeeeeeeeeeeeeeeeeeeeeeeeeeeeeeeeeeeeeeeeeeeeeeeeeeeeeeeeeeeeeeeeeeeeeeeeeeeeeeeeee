import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Type,
} from 'lucide-react';
import type { LegalConfig, LegalFontId } from '../types';
import {
  DEFAULT_LEGAL_CONFIG,
  LEGAL_FONT_OPTIONS,
  LEGAL_MAX_LIMITS,
  getLegalFontOption,
  parseLegalSections,
  subscribeToLegalConfig,
} from '../services/legalConfig';
import { toArabicDigits } from '../utils/arabicNumbers';
import { Segmented } from '../design/ui';
import { usePlayerStore, useUiStore } from '../stores';

interface LegalDocumentViewProps {
  activeDoc: 'privacy' | 'terms';
  onSwitchDoc: (doc: 'privacy' | 'terms') => void;
  configOverride?: LegalConfig;
  compact?: boolean;
  isPreview?: boolean;
  onOpenFullPage?: () => void;
}

const CornerArabesque: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`w-10 h-10 sm:w-12 sm:h-12 text-[var(--gold)] pointer-events-none select-none ${className}`}
  >
    <path
      d="M4 60V18C4 10.268 10.268 4 18 4H60"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeOpacity="0.65"
    />
    <path
      d="M11 60V21C11 15.477 15.477 11 21 11H60"
      stroke="currentColor"
      strokeWidth="0.75"
      strokeOpacity="0.38"
    />
    <path
      d="M18 18L22 14L26 18L22 22Z"
      stroke="currentColor"
      strokeWidth="1"
      fill="currentColor"
      fillOpacity="0.16"
    />
    <circle cx="18" cy="18" r="1.4" fill="currentColor" fillOpacity="0.7" />
    <path
      d="M4 34C10 34 15 29 15 23M34 4C34 10 29 15 23 15"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.45"
    />
  </svg>
);

const RubElHizbDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`flex items-center justify-center gap-3 w-full max-w-sm mx-auto text-[var(--gold)] ${className}`}
    aria-hidden="true"
  >
    <span className="h-px flex-1 bg-gradient-to-l from-current/55 to-transparent" />
    <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" fill="none">
      <rect
        x="8"
        y="8"
        width="16"
        height="16"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeOpacity="0.85"
      />
      <rect
        x="8"
        y="8"
        width="16"
        height="16"
        transform="rotate(45 16 16)"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeOpacity="0.85"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" fillOpacity="0.85" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-r from-current/55 to-transparent" />
  </div>
);

export const LegalDocumentView: React.FC<LegalDocumentViewProps> = ({
  activeDoc,
  onSwitchDoc,
  configOverride,
  compact = false,
  isPreview = false,
  onOpenFullPage,
}) => {
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const showToast = useUiStore((s) => s.showToast);

  const [liveConfig, setLiveConfig] = useState<LegalConfig>(DEFAULT_LEGAL_CONFIG);
  const [readerFontOverride, setReaderFontOverride] = useState<LegalFontId | null>(null);
  const [readerScaleOffset, setReaderScaleOffset] = useState(0);
  const [copied, setCopied] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (configOverride) return undefined;
    return subscribeToLegalConfig(setLiveConfig);
  }, [configOverride]);

  const config = configOverride ?? liveConfig;

  // Reset temporary reader font override when admin updates config during preview
  useEffect(() => {
    if (configOverride) {
      setReaderFontOverride(null);
      setReaderScaleOffset(0);
    }
  }, [configOverride?.fontFamily, configOverride?.fontSizeScale, configOverride]);

  // Smooth reading progress bar tracking either window or closest scrollable parent (Sheet)
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const findScrollParent = (el: HTMLElement | null): HTMLElement | Window => {
      let cur = el?.parentElement ?? null;
      while (cur) {
        const style = window.getComputedStyle(cur);
        if (/(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight + 20) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return window;
    };

    const scrollTarget = findScrollParent(node);

    const updateProgress = () => {
      if (scrollTarget === window) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setReadProgress(Math.min(1, Math.max(0, window.scrollY / max)));
      } else {
        const el = scrollTarget as HTMLElement;
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        setReadProgress(Math.min(1, Math.max(0, el.scrollTop / max)));
      }
    };

    updateProgress();
    scrollTarget.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      scrollTarget.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [activeDoc, compact]);

  const activeFontId: LegalFontId = readerFontOverride ?? config.fontFamily;
  const activeFont = useMemo(() => getLegalFontOption(activeFontId), [activeFontId]);
  const baseScale = config.fontSizeScale ?? 1.05;
  const effectiveScale = Math.max(
    LEGAL_MAX_LIMITS.fontScaleMin,
    Math.min(LEGAL_MAX_LIMITS.fontScaleMax, Math.round((baseScale + readerScaleOffset) * 100) / 100)
  );
  const bodyFontSizePx = Math.round(16.5 * effectiveScale);
  const showFrame = config.showOrnamentFrame !== false;

  const title = activeDoc === 'privacy' ? config.privacyTitle : config.termsTitle;
  const subtitle = activeDoc === 'privacy' ? config.privacySubtitle : config.termsSubtitle;
  const body = activeDoc === 'privacy' ? config.privacyBody : config.termsBody;

  const sections = useMemo(() => parseLegalSections(body), [body]);
  const indexedSections = useMemo(
    () => sections.filter((s): s is typeof s & { heading: string } => Boolean(s.heading)),
    [sections]
  );

  const sharePath = activeDoc === 'privacy' ? 'privacy' : 'terms';

  const handleCopyDocument = async () => {
    const plain = [
      title,
      subtitle || '',
      config.effectiveDateLabel ? `تاريخ السريان: ${config.effectiveDateLabel}` : '',
      '',
      body,
      '',
      makerConfig.copyrightText || '',
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n')
      .trim();

    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      showToast('تم نسخ نص الوثيقة بالكامل.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('تعذّر نسخ النص تلقائيًا.', 'warning');
    }
  };

  const handleShareLink = async () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://faridhussain.app';
    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    const url = `${origin}${base}/${sharePath}`;
    const payload = {
      title: `${title} — القارئ فريد حسين`,
      text: subtitle || title,
      url,
    };

    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('تم نسخ رابط الصفحة الرسمية.', 'success');
    } catch {
      // User dismissed share sheet or clipboard denied
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(`legal-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const hasCustomReaderTuning = readerFontOverride !== null || readerScaleOffset !== 0;

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Hairline reading progress indicator */}
      {!isPreview && (
        <div
          className={`${compact ? 'sticky -top-4 mb-3' : 'sticky top-0'} z-20 h-[2px] w-full bg-[var(--line)]/50 overflow-hidden`}
          aria-hidden="true"
        >
          <div
            className="h-full bg-gradient-to-l from-[var(--gold)] via-[var(--primary)] to-[var(--gold)] transition-transform duration-150 ease-out origin-right"
            style={{ transform: `scaleX(${readProgress})` }}
          />
        </div>
      )}

      <div className={compact ? 'space-y-5' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6'}>
        {isPreview && (
          <div className="border-b border-[var(--gold)]/40 pb-2 flex items-center justify-between gap-2 text-xs text-[var(--gold)]">
            <span className="font-semibold">معاينة حيّة للمخطوطة قبل النشر</span>
            <span>الخط المعتمد: {getLegalFontOption(config.fontFamily).label}</span>
          </div>
        )}

        {/* Document Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Segmented
            value={activeDoc}
            onChange={onSwitchDoc}
            ariaLabel="التبديل بين سياسة الخصوصية وشروط الاستخدام"
            className="w-full sm:w-auto sm:min-w-[320px]"
            fullWidth
            options={[
              { value: 'privacy', label: config.privacyTitle || 'سياسة الخصوصية' },
              { value: 'terms', label: config.termsTitle || 'شروط الاستخدام' },
            ]}
          />

          <div className="flex items-center justify-between sm:justify-end gap-2 text-xs text-[var(--ink-2)]">
            {onOpenFullPage && (
              <button
                type="button"
                onClick={onOpenFullPage}
                className="min-h-[38px] px-3 rounded-lg border border-[var(--line)] hover:border-[var(--gold)]/60 text-[var(--primary)] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                فتح الصفحة الكاملة
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyDocument}
              className="min-h-[38px] px-3 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-2)] text-[var(--ink)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--primary)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="min-h-[38px] px-3 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-2)] text-[var(--ink)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
          </div>
        </div>

        {/* Illuminated Manuscript Two-Column Folio */}
        <div className={`grid grid-cols-1 ${compact ? 'gap-6' : 'lg:grid-cols-12 gap-6 lg:gap-8'} items-start`}>
          {/* Main Manuscript Sheet */}
          <article
            className={`${compact ? 'w-full' : 'lg:col-span-8'} relative overflow-hidden rounded-2xl bg-[var(--surface)] transition-all ${
              showFrame
                ? 'border border-[var(--gold)]/45 shadow-lg'
                : 'border border-[var(--line)] shadow-sm'
            }`}
          >
            {/* Subtle archival radial wash using CSS color-mix & theme tokens */}
            {showFrame && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at top, color-mix(in srgb, var(--gold) 8%, transparent), transparent 58%)',
                }}
              />
            )}

            {/* Inner double hairline illuminated frame */}
            {showFrame && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 sm:inset-3 rounded-xl border border-[var(--line-strong)]/45"
              />
            )}

            {/* Four Corner Arabesques */}
            {showFrame && (
              <>
                <CornerArabesque className="absolute top-2.5 start-2.5 scale-x-[-1]" />
                <CornerArabesque className="absolute top-2.5 end-2.5" />
                <CornerArabesque className="absolute bottom-2.5 start-2.5 scale-[-1]" />
                <CornerArabesque className="absolute bottom-2.5 end-2.5 scale-y-[-1]" />
              </>
            )}

            <div className="relative z-10 px-6 py-10 sm:px-12 sm:py-14 space-y-8">
              {/* Museum-Editorial Masthead */}
              <header className="text-center space-y-4">
                <p className="text-xs font-medium tracking-wide text-[var(--ink-2)]">
                  الوثائق الرسمية · القارئ فريد حسين
                  {config.effectiveDateLabel ? ` · ${config.effectiveDateLabel}` : ''}
                </p>

                <h1
                  className="text-3xl sm:text-4xl leading-[1.35] text-[var(--primary)] font-semibold"
                  style={{ fontFamily: activeFont.cssFamily }}
                >
                  {title}
                </h1>

                {subtitle && (
                  <p
                    className="max-w-xl mx-auto text-sm sm:text-base text-[var(--ink-2)] leading-relaxed"
                    style={{ fontFamily: activeFont.cssFamily }}
                  >
                    {subtitle}
                  </p>
                )}

                <RubElHizbDivider className="pt-2" />
              </header>

              {/* Editorial Manuscript Chapters */}
              <div
                className="max-w-prose mx-auto space-y-8 text-[var(--ink)]"
                style={{
                  fontFamily: activeFont.cssFamily,
                  fontSize: `${bodyFontSizePx}px`,
                  lineHeight: activeFontId === 'aref_ruqaa' ? 2.25 : 2.0,
                }}
              >
                {sections.map((section, idx) => {
                  const chapterIndex =
                    section.heading !== null
                      ? indexedSections.findIndex((s) => s.id === section.id) + 1
                      : 0;

                  return (
                    <section
                      key={section.id}
                      id={`legal-${section.id}`}
                      className={`scroll-mt-24 ${
                        idx > 0 ? 'pt-7 border-t border-[var(--line)]/80' : ''
                      } space-y-3.5`}
                    >
                      {section.heading && (
                        <div className="space-y-1">
                          <span className="block text-xs text-[var(--gold)] font-sans font-semibold tracking-wider">
                            البند {toArabicDigits(String(chapterIndex).padStart(2, '0'))}
                          </span>
                          <h2 className="text-xl sm:text-2xl leading-[1.5] font-semibold text-[var(--primary)]">
                            {section.heading}
                          </h2>
                        </div>
                      )}

                      {section.paragraphs.map((para, pIdx) => (
                        <p
                          key={`${section.id}-p-${pIdx}`}
                          className={`whitespace-pre-line text-start ${
                            idx === 0 && !section.heading && pIdx === 0
                              ? 'text-[1.06em] text-[var(--ink)]'
                              : 'text-[var(--ink)]/95'
                          }`}
                        >
                          {para}
                        </p>
                      ))}
                    </section>
                  );
                })}
              </div>

              {/* Illuminated Colophon Footer */}
              <footer className="pt-6 space-y-4 text-center">
                <RubElHizbDivider />

                <div className="space-y-1.5 text-xs text-[var(--ink-2)]">
                  {config.contactEmail && (
                    <p>
                      للاستفسارات الرسمية:{' '}
                      <a
                        href={`mailto:${config.contactEmail}`}
                        className="inline-flex items-center gap-1 text-[var(--primary)] font-semibold hover:underline"
                        dir="ltr"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{config.contactEmail}</span>
                      </a>
                    </p>
                  )}
                  <p className="font-semibold text-[var(--ink)]">
                    {makerConfig.makerTitle || 'بقلم إسلام رمضان'}
                  </p>
                  <p>{makerConfig.copyrightText}</p>
                </div>
              </footer>
            </div>
          </article>

          {/* Sticky Editorial Margin Rail (Chapter Index + Reader Typography Controls) */}
          <aside className={`${compact ? 'w-full' : 'lg:col-span-4 lg:sticky lg:top-20'} space-y-4`}>
            {indexedSections.length > 0 && (
              <nav
                aria-label="فهرس البنود"
                className="rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                  <h3 className="text-xs font-semibold text-[var(--primary)]">
                    فهرس الوثيقة
                  </h3>
                  <span className="text-xs text-[var(--ink-2)]">
                    {toArabicDigits(indexedSections.length)} بنود
                  </span>
                </div>
                <ol className="space-y-1.5">
                  {indexedSections.map((sec, idx) => (
                    <li key={sec.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className="w-full text-start py-1.5 px-2 rounded-lg hover:bg-[var(--surface-2)] transition-colors flex items-baseline gap-2.5 text-xs text-[var(--ink)] cursor-pointer"
                      >
                        <span className="text-[var(--gold)] font-semibold shrink-0">
                          {toArabicDigits(String(idx + 1).padStart(2, '0'))}
                        </span>
                        <span className="leading-snug">{sec.heading}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* Quick Reader Typography Controls (defaults to admin-published font) */}
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <Type className="w-3.5 h-3.5 text-[var(--gold)]" />
                  <span>خط القراءة</span>
                </div>
                {hasCustomReaderTuning && (
                  <button
                    type="button"
                    onClick={() => {
                      setReaderFontOverride(null);
                      setReaderScaleOffset(0);
                    }}
                    className="text-xs text-[var(--ink-2)] hover:text-[var(--primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>الافتراضي</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {LEGAL_FONT_OPTIONS.map((font) => {
                  const selected = activeFontId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => setReaderFontOverride(font.id)}
                      className={`min-h-[42px] px-2.5 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/50 text-[var(--primary)]'
                          : 'bg-[var(--surface-2)]/50 border-[var(--line)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                      }`}
                    >
                      <span
                        className="block text-sm font-semibold leading-tight truncate"
                        style={{ fontFamily: font.cssFamily }}
                      >
                        {font.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                <span className="text-xs text-[var(--ink-2)]">حجم الخط</span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="تصغير الخط"
                    onClick={() => setReaderScaleOffset((s) => Math.max(-0.3, s - 0.1))}
                    className="w-9 h-9 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--line-strong)] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-semibold min-w-[44px] text-center text-[var(--ink)]">
                    {toArabicDigits(Math.round(effectiveScale * 100))}٪
                  </span>
                  <button
                    type="button"
                    aria-label="تكبير الخط"
                    onClick={() => setReaderScaleOffset((s) => Math.min(0.4, s + 0.1))}
                    className="w-9 h-9 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--line-strong)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
