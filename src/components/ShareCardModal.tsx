import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Loader2, Share2 } from 'lucide-react';
import { Button, Sheet } from '../design/ui';
import { getShareableAppUrl, shareContent } from '../platform';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  AYAH_CARD_THEMES,
  canvasToPngBlob,
  renderAyahCardCanvas,
  type AyahCardFormat,
  type AyahCardThemeId,
} from '../utils/ayahCardRenderer';

export interface ShareVerseInput {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
}

export interface ShareCustomCardInput {
  modalTitle: string;
  eyebrowText?: string;
  badgeLabel: string;
  text: string;
  footerTitle?: string;
  footerSubtitle?: string;
  shareUrl: string;
  shareText: string;
  fileSlug?: string;
  helperHint?: string;
  wrapWithBrackets?: boolean;
}

interface ShareCardModalProps {
  verse?: ShareVerseInput;
  customCard?: ShareCustomCardInput;
  reciterName?: string;
  rewaya?: string;
  onClose: () => void;
}

const THEME_ORDER: AyahCardThemeId[] = ['emerald', 'ivory', 'obsidian', 'sunset'];

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  verse,
  customCard,
  reciterName = 'القارئ فريد حسين',
  rewaya = 'حفص عن عاصم',
  onClose,
}) => {
  const [themeId, setThemeId] = useState<AyahCardThemeId>('emerald');
  const [format, setFormat] = useState<AyahCardFormat>('post');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const isCustom = Boolean(customCard && !verse);
  const activeText = isCustom ? customCard!.text : verse?.text || '';
  const shareUrl = isCustom
    ? customCard!.shareUrl
    : getShareableAppUrl(`surah=${verse?.surahNumber || 1}&ayah=${verse?.ayahNumber || 1}`);
  const shareText = isCustom
    ? customCard!.shareText
    : `﴿ ${(verse?.text || '').trim()} ﴾\n[سورة ${verse?.surahName || ''}: ${toArabicDigits(verse?.ayahNumber || 1)}]\nبصوت ${reciterName} (${rewaya})\nافتح الآية في التطبيق:`;
  const modalTitle = isCustom
    ? customCard!.modalTitle
    : `تصميم ومشاركة الآية · ${verse?.surahName || ''}`;
  const shareTitle = isCustom
    ? customCard!.badgeLabel
    : `سورة ${verse?.surahName || ''} · الآية ${toArabicDigits(verse?.ayahNumber || 1)}`;
  const fileName = isCustom
    ? `fareed-${(customCard!.fileSlug || 'card').replace(/[^a-zA-Z0-9_-]/g, '')}-${themeId}-${format}.png`
    : `fareed-hussein-${verse?.surahNumber || 1}-${verse?.ayahNumber || 1}-${themeId}-${format}.png`;
  const helperHint = isCustom
    ? customCard!.helperHint || 'الرابط المرفق يفتح هذا المحتوى مباشرة داخل التطبيق، مع خيار التحميل لمن لا يملكه بعد.'
    : 'الرابط المرفق يفتح هذه الآية وحدها مباشرة، مع خيار تحميل التطبيق لمن لا يملكه بعد.';

  const buildRenderInput = () => ({
    surahNumber: verse?.surahNumber || 1,
    surahName: verse?.surahName || '',
    ayahNumber: verse?.ayahNumber || 1,
    text: activeText,
    reciterName: isCustom ? customCard!.footerTitle || reciterName : reciterName,
    rewaya,
    shareUrl,
    themeId,
    format,
    eyebrowText: isCustom ? customCard!.eyebrowText : undefined,
    badgeLabel: isCustom ? customCard!.badgeLabel : undefined,
    footerSubtitle: isCustom ? customCard!.footerSubtitle : undefined,
    wrapWithBrackets: isCustom ? customCard!.wrapWithBrackets ?? false : true,
  });

  // Render live crisp Canvas preview whenever content, theme, or format changes
  useEffect(() => {
    let alive = true;
    let currentObjUrl = '';
    setRendering(true);
    setRenderError('');

    (async () => {
      try {
        const canvas = await renderAyahCardCanvas(buildRenderInput());
        const blob = await canvasToPngBlob(canvas);
        if (!alive) return;
        if (blob) {
          currentObjUrl = URL.createObjectURL(blob);
          setPreviewUrl(currentObjUrl);
        } else {
          setPreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.warn('[ShareCardModal] card preview render failed:', err);
        if (alive) setRenderError('تعذر تجهيز معاينة البطاقة، يمكنك إعادة المحاولة.');
      } finally {
        if (alive) setRendering(false);
      }
    })();

    return () => {
      alive = false;
      if (currentObjUrl) {
        URL.revokeObjectURL(currentObjUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeText, shareUrl, themeId, format, reciterName, rewaya, isCustom, customCard?.badgeLabel, customCard?.eyebrowText, customCard?.footerSubtitle, customCard?.footerTitle]);

  const buildFreshBlob = async (): Promise<Blob | null> => {
    const canvas = await renderAyahCardCanvas(buildRenderInput());
    return canvasToPngBlob(canvas);
  };

  const markCopied = () => {
    setCopied(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      markCopied();
    } catch (err) {
      console.warn('[ShareCardModal] clipboard copy failed:', err);
    }
  };

  const handleShareImageAndLink = async () => {
    setSharingImage(true);
    try {
      const blob = await buildFreshBlob();
      if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], fileName, { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          try {
            await navigator.share({
              title: shareTitle,
              text: `${shareText}\n${shareUrl}`,
              files: [file],
            });
            return;
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return;
            console.warn('[ShareCardModal] file share failed, falling back to text share:', err);
          }
        }
      }

      const res = await shareContent({
        title: `${shareTitle} — ${reciterName}`,
        text: shareText,
        url: shareUrl,
      });
      if (res === 'copied') {
        markCopied();
      }
    } finally {
      setSharingImage(false);
    }
  };

  const handleDownloadImage = async () => {
    setDownloading(true);
    try {
      const blob = await buildFreshBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Sheet
      open={true}
      onClose={onClose}
      title={modalTitle}
      footer={
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={sharingImage}
            onClick={() => void handleShareImageAndLink()}
            className="share-jewel-btn w-full min-h-[48px] px-4 rounded-md inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {sharingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Share2 className="w-4 h-4" strokeWidth={2.2} />
            )}
            <span>مشاركة الصورة والرابط</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="primary"
              onClick={() => void handleDownloadImage()}
              disabled={downloading}
              icon={downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            >
              {downloading ? 'جاري الحفظ...' : 'حفظ كصورة PNG'}
            </Button>

            <Button
              variant="secondary"
              onClick={() => void handleCopyLink()}
              icon={
                copied ? (
                  <Check className="w-4 h-4 text-[var(--success)]" />
                ) : (
                  <Copy className="w-4 h-4 text-[var(--primary)]" />
                )
              }
            >
              {copied ? 'تم النسخ!' : isCustom ? 'نسخ النص والرابط' : 'نسخ الآية والرابط'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Theme & Format Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap" role="radiogroup" aria-label="نمط البطاقة">
            {THEME_ORDER.map((id) => {
              const t = AYAH_CARD_THEMES[id];
              const active = themeId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setThemeId(id)}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-tint)] text-[var(--primary)] shadow-sm'
                      : 'border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-2)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[var(--line-strong)] shrink-0 shadow-inner"
                    style={{ background: t.previewSwatch }}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)]">
            <button
              type="button"
              onClick={() => setFormat('post')}
              className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                format === 'post'
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm'
                  : 'text-[var(--ink-2)]'
              }`}
            >
              منشور ٤:٥
            </button>
            <button
              type="button"
              onClick={() => setFormat('story')}
              className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                format === 'story'
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm'
                  : 'text-[var(--ink-2)]'
              }`}
            >
              قصة ٩:١٦
            </button>
          </div>
        </div>

        {/* Live Rendered High-Resolution Card Preview */}
        <div className="relative rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--line-strong)] flex items-center justify-center p-3 min-h-[260px]">
          {renderError ? (
            <div className="flex flex-col items-center gap-2 text-xs text-[var(--danger)] py-12 text-center px-4">
              <ImageIcon className="w-6 h-6" />
              <span>{renderError}</span>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={`معاينة بطاقة ${shareTitle}`}
              className={`rounded-md shadow-lg transition-opacity duration-200 object-contain ${
                format === 'story' ? 'max-h-[420px] w-auto' : 'max-h-[400px] w-auto max-w-full'
              } ${rendering ? 'opacity-65' : 'opacity-100'}`}
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-xs text-[var(--ink-2)] py-12">
              <ImageIcon className="w-6 h-6 text-[var(--primary)]" />
              <span>جاري تجهيز المخطوطة...</span>
            </div>
          )}

          {rendering && previewUrl && (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--kaaba-black)]/15 pointer-events-none">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--gold)]" />
            </div>
          )}
        </div>

        <p className="text-xs text-[var(--ink-2)] leading-relaxed text-center">{helperHint}</p>
      </div>
    </Sheet>
  );
};
