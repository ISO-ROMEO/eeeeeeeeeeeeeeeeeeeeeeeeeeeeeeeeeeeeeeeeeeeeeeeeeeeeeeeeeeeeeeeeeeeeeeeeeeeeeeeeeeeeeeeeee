import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Headphones,
  Loader2,
  Music2,
  Share2,
  Sparkles,
  Tv,
} from 'lucide-react';
import { getSurahMeta } from '../data/quranData';
import { AUTHENTIC_AZKAR_LIST, AZKAR_CATEGORIES_LIST } from '../data/azkarDatabase';
import { loadAllDuas, type DuaItem } from '../data/duasDatabase';
import { isNativePlatform } from '../platform';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  APP_DOWNLOAD_PATH,
  buildUniversalShareUrl,
  formatShareHost,
  openInInstalledApp,
  parseUniversalShareParams,
  shareUniversalItem,
  type UniversalSharePayload,
} from '../utils/universalShare';
import { ShareCardModal, type ShareCustomCardInput } from '../components/ShareCardModal';
import { Button, EmptyState, ScreenHeader, Surface } from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';

interface SharedContentPageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean, targetRoute?: 'now' | 'read') => void;
}

export const SharedContentPage: React.FC<SharedContentPageProps> = ({ onSelectSurah }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const recitations = usePlayerStore((s) => s.recitations);
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);
  const showToast = useUiStore((s) => s.showToast);

  const [copied, setCopied] = useState(false);
  const [resolvedDua, setResolvedDua] = useState<DuaItem | null>(null);
  const [duaLoading, setDuaLoading] = useState(false);
  const [cardInput, setCardInput] = useState<ShareCustomCardInput | null>(null);

  const isNative = isNativePlatform();
  const item = useMemo(() => parseUniversalShareParams(searchParams), [searchParams]);

  // If someone opens /shared?surah=X&ayah=Y directly, redirect cleanly to the Ayah spotlight
  useEffect(() => {
    if (item?.type === 'ayah') {
      navigate(`/ayah/${item.surahNumber}/${item.ayahNumber}`, { replace: true });
    } else if (item?.type === 'reel') {
      navigate(`/reels?id=${encodeURIComponent(item.id)}`, { replace: true });
    }
  }, [item, navigate]);

  // Resolve full authentic Dua text from local database when an ID is provided
  useEffect(() => {
    if (item?.type !== 'dua' || !item.id) {
      setResolvedDua(null);
      setDuaLoading(false);
      return;
    }
    let alive = true;
    setDuaLoading(true);
    loadAllDuas()
      .then((all) => {
        if (!alive) return;
        setResolvedDua(all.find((d) => d.id === item.id) || null);
      })
      .catch(() => {
        if (alive) setResolvedDua(null);
      })
      .finally(() => {
        if (alive) setDuaLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [item]);

  const resolvedDhikr = useMemo(() => {
    if (item?.type !== 'azkar' || !item.id) return null;
    return AUTHENTIC_AZKAR_LIST.find((z) => z.id === item.id) || null;
  }, [item]);

  const azkarCategoryMeta = useMemo(() => {
    if (item?.type !== 'azkar') return null;
    const catId = resolvedDhikr?.categoryId || item.categoryId;
    if (!catId) return null;
    return AZKAR_CATEGORIES_LIST.find((c) => c.id === catId) || null;
  }, [item, resolvedDhikr]);

  const canonicalItem: UniversalSharePayload | null = useMemo(() => {
    if (!item) return null;
    if (item.type === 'dua' && resolvedDua) {
      return {
        type: 'dua',
        id: resolvedDua.id,
        title: resolvedDua.title,
        text: resolvedDua.text,
        source: resolvedDua.source,
      };
    }
    if (item.type === 'azkar' && resolvedDhikr) {
      return {
        type: 'azkar',
        id: resolvedDhikr.id,
        categoryId: resolvedDhikr.categoryId,
        title: resolvedDhikr.title,
        text: resolvedDhikr.text,
        source: resolvedDhikr.source,
      };
    }
    if (item.type === 'surah') {
      const meta = getSurahMeta(item.surahNumber);
      return { type: 'surah', surahNumber: item.surahNumber, surahName: meta.name };
    }
    return item;
  }, [item, resolvedDua, resolvedDhikr]);

  const shareUrl = useMemo(
    () => (canonicalItem ? buildUniversalShareUrl(canonicalItem) : ''),
    [canonicalItem]
  );

  const handleCopyLink = async (customText?: string) => {
    if (!shareUrl) return;
    const payload = customText ? `${customText}\n${shareUrl}` : shareUrl;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      showToast('تم نسخ الرابط المباشر بنجاح', 'success');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      showToast('تعذّر نسخ الرابط الآن', 'warning');
    }
  };

  const handleShare = async () => {
    if (!canonicalItem) return;
    const res = await shareUniversalItem(canonicalItem);
    if (res === 'copied') {
      setCopied(true);
      showToast('تم نسخ الرابط للمشاركة', 'success');
      window.setTimeout(() => setCopied(false), 2400);
    } else if (res === 'failed') {
      showToast('تعذّرت المشاركة حاليًا', 'warning');
    }
  };

  const headerTitle = useMemo(() => {
    if (!item) return 'محتوى مشارك';
    switch (item.type) {
      case 'video':
        return 'مقطع إسلامي';
      case 'nasheed':
        return 'نشيد إسلامي';
      case 'surah':
        return `سورة ${getSurahMeta(item.surahNumber).name}`;
      case 'dua':
        return resolvedDua?.title || item.title || 'دعاء مأثور';
      case 'azkar':
        return resolvedDhikr?.title || azkarCategoryMeta?.name || item.title || 'ذكر مأثور';
      case 'link':
        return item.title || 'رابط مشارك';
      default:
        return 'محتوى مشارك';
    }
  }, [item, resolvedDua, resolvedDhikr, azkarCategoryMeta]);

  const renderDownloadBanner = () =>
    !isNative && canonicalItem ? (
      <Surface
        variant="default"
        padding="md"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[var(--gold)]/35"
      >
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-semibold text-[var(--ink)]">
            احصل على تطبيق القارئ فريد حسين كاملًا
          </p>
          <p className="text-xs text-[var(--ink-2)] leading-relaxed">
            افتح التلاوات والأناشيد وإسلاميات والأذكار والأدعية والأذان مباشرة من التطبيق على أي جهاز.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={APP_DOWNLOAD_PATH}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>تحميل التطبيق</span>
          </a>
          <button
            type="button"
            onClick={() => openInInstalledApp(canonicalItem)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--line-strong)] text-[var(--ink)] text-xs font-semibold hover:border-[var(--primary)] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>فتح في التطبيق</span>
          </button>
        </div>
      </Surface>
    ) : null;

  const renderShareStrip = (copyText?: string) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => void handleShare()}
        className="share-jewel-btn w-full min-h-[48px] px-4 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
      >
        <Share2 className="w-4 h-4" strokeWidth={2.2} />
        <span>مشاركة الرابط</span>
      </button>
      <Button
        variant="secondary"
        icon={copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4" />}
        onClick={() => void handleCopyLink(copyText)}
      >
        {copied ? 'تم نسخ الرابط!' : copyText ? 'نسخ النص والرابط' : 'نسخ الرابط'}
      </Button>
    </div>
  );

  if (!item || item.type === 'ayah' || item.type === 'reel') {
    return (
      <div className="min-h-dvh flex flex-col overflow-x-clip">
        <ScreenHeader title="محتوى مشارك" backTo="/" />
        <div className="max-w-xl w-full mx-auto px-4 py-12 space-y-5 flex-1">
          <EmptyState
            icon={<Share2 className="w-6 h-6" />}
            title="الرابط غير مكتمل أو غير مدعوم"
            description="تأكد من نسخ الرابط كاملًا من التطبيق أو عد إلى الصفحة الرئيسية لتصفّح التلاوات والمحتوى الإسلامي."
            actionLabel="العودة للرئيسية"
            onAction={() => navigate('/', { replace: true })}
          />
          {!isNative && (
            <div className="text-center">
              <a
                href={APP_DOWNLOAD_PATH}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold"
              >
                <Download className="w-4 h-4" />
                <span>تحميل التطبيق</span>
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <ScreenHeader title={headerTitle} backTo="/" />

      <div className="max-w-2xl w-full mx-auto px-4 py-6 sm:py-10 space-y-5 flex-1">
        {/* ================= VIDEO / ISLAMIYAT ================= */}
        {item.type === 'video' && (
          <>
            <Surface
              variant="elevated"
              padding="none"
              className="overflow-hidden rounded-3xl border border-[var(--gold)]/40 shadow-[0_20px_50px_-18px_rgba(9,67,54,0.25)]"
            >
              {item.videoId ? (
                <div className="relative aspect-video w-full bg-[var(--kaaba-black)]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}?rel=0&modestbranding=1`}
                    title={item.title || 'مقطع إسلامي'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : item.url ? (
                <div className="relative aspect-video w-full bg-[var(--kaaba-black)] flex items-center justify-center">
                  <video
                    src={item.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : null}

              <div className="p-5 sm:p-6 space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--gold)]/32 text-xs font-semibold text-[var(--primary)]">
                  <Tv className="w-3.5 h-3.5" />
                  <span>قسم إسلاميات</span>
                </span>
                <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--ink)] leading-snug">
                  {item.title || 'مقطع إسلامي مشارك'}
                </h1>
                {item.author && (
                  <p className="text-sm font-medium text-[var(--ink-2)]">{item.author}</p>
                )}
              </div>
            </Surface>

            {renderShareStrip(
              [item.title, item.author ? `— ${item.author}` : ''].filter(Boolean).join(' ')
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="primary"
                icon={<Tv className="w-4 h-4" />}
                onClick={() => navigate('/islamiyat')}
              >
                تصفّح قسم إسلاميات
              </Button>
              <a
                href={
                  item.videoId
                    ? `https://www.youtube.com/watch?v=${encodeURIComponent(item.videoId)}`
                    : item.url
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--surface-2)] border border-[var(--line-strong)] text-sm font-semibold text-[var(--ink)] hover:border-[var(--primary)] transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{item.videoId ? 'فتح على يوتيوب' : 'فتح المصدر'}</span>
              </a>
            </div>
          </>
        )}

        {/* ================= NASHEED ================= */}
        {item.type === 'nasheed' && (
          <>
            <Surface
              variant="elevated"
              padding="none"
              className="overflow-hidden rounded-3xl border border-[var(--gold)]/42 shadow-[0_20px_50px_-18px_rgba(9,67,54,0.25)]"
            >
              {item.videoId ? (
                <div className="relative aspect-video w-full bg-[var(--kaaba-black)]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}?rel=0&modestbranding=1`}
                    title={item.title || 'نشيد إسلامي'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : null}

              <div className="p-6 sm:p-8 space-y-5 text-center">
                {!item.videoId && (
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--primary-tint)] border border-[var(--gold)]/40 text-[var(--primary)] flex items-center justify-center">
                    <Music2 className="w-8 h-8" />
                  </div>
                )}

                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--gold)]/32 text-xs font-semibold text-[var(--primary)]">
                    <Music2 className="w-3.5 h-3.5" />
                    <span>الأناشيد الإسلامية</span>
                  </span>
                  <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--ink)] leading-snug">
                    {item.title || 'نشيد إسلامي مشارك'}
                  </h1>
                  {item.author && (
                    <p className="text-sm font-medium text-[var(--ink-2)]">{item.author}</p>
                  )}
                </div>

                {!item.videoId && item.audioUrl && (
                  <div className="pt-2">
                    <audio
                      controls
                      preload="metadata"
                      src={item.audioUrl}
                      className="w-full"
                    />
                  </div>
                )}
              </div>
            </Surface>

            {renderShareStrip(
              [item.title, item.author ? `— ${item.author}` : ''].filter(Boolean).join(' ')
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="primary"
                icon={<Music2 className="w-4 h-4" />}
                onClick={() => navigate('/nasheeds')}
              >
                فتح مكتبة الأناشيد
              </Button>
              {(item.videoId || item.audioUrl) && (
                <a
                  href={
                    item.videoId
                      ? `https://www.youtube.com/watch?v=${encodeURIComponent(item.videoId)}`
                      : item.audioUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--surface-2)] border border-[var(--line-strong)] text-sm font-semibold text-[var(--ink)] hover:border-[var(--primary)] transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{item.videoId ? 'فتح على يوتيوب' : 'فتح الملف الصوتي'}</span>
                </a>
              )}
            </div>
          </>
        )}

        {/* ================= SURAH ================= */}
        {item.type === 'surah' && (() => {
          const meta = getSurahMeta(item.surahNumber);
          const matchingRec = recitations.find(
            (r) => r.surahNumber === item.surahNumber && r.status !== 'draft'
          );
          return (
            <>
              <Surface
                variant="elevated"
                padding="none"
                className="relative overflow-hidden rounded-3xl border border-[var(--gold)]/45 shadow-[0_20px_50px_-18px_rgba(9,67,54,0.28)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[8px] rounded-[20px] border border-[var(--gold)]/24"
                />
                <div className="relative z-10 px-6 py-12 text-center space-y-5">
                  <span className="font-quran text-lg text-[var(--primary)]">
                    بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                  </span>
                  <h1 className="font-amiri text-4xl sm:text-5xl font-bold text-[var(--ink)]">
                    سورة {meta.name}
                  </h1>
                  <p className="text-sm text-[var(--ink-2)] tabular-nums">
                    {meta.revelationType} · {toArabicDigits(meta.ayahCount, digitsMode)} آية · ترتيبها{' '}
                    {toArabicDigits(meta.number, digitsMode)}
                  </p>
                  <div className="pt-4 border-t border-[var(--line)] space-y-1">
                    <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                      {reciterProfile.name || 'القارئ فريد حسين'}
                    </div>
                    <div className="text-xs text-[var(--ink-2)]">
                      برواية {matchingRec?.rewaya || 'حفص عن عاصم'}
                    </div>
                  </div>
                </div>
              </Surface>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matchingRec && (
                  <Button
                    variant="primary"
                    icon={<Headphones className="w-4 h-4" />}
                    onClick={() => onSelectSurah(item.surahNumber, true, 'now')}
                  >
                    استمع للتلاوة الآن
                  </Button>
                )}
                <Button
                  variant="secondary"
                  icon={<BookOpen className="w-4 h-4" />}
                  onClick={() => navigate(`/read/${item.surahNumber}`)}
                >
                  اقرأ السورة كاملة
                </Button>
              </div>

              {renderShareStrip(`سورة ${meta.name} — ${reciterProfile.name || 'القارئ فريد حسين'}`)}
            </>
          );
        })()}

        {/* ================= DUA / AZKAR ================= */}
        {(item.type === 'dua' || item.type === 'azkar') && (() => {
          const isDua = item.type === 'dua';
          const displayTitle = isDua
            ? resolvedDua?.title || item.title || 'دعاء مأثور'
            : resolvedDhikr?.title || item.title || 'ذكر مأثور';
          const displayText = isDua
            ? resolvedDua?.text || item.text || ''
            : resolvedDhikr?.text || item.text || '';
          const displaySource = isDua
            ? resolvedDua?.source || item.source || ''
            : resolvedDhikr?.source || item.source || '';
          const displayFadl = isDua ? resolvedDua?.fadl || '' : resolvedDhikr?.fadl || '';
          const badge = isDua
            ? resolvedDua?.categoryLabel || 'الأدعية المأثورة'
            : azkarCategoryMeta?.name || resolvedDhikr?.categoryName || 'الأذكار اليومية';
          const copyText = [displayTitle, displayText, displaySource ? `(${displaySource})` : '']
            .filter(Boolean)
            .join('\n\n');

          return (
            <>
              <Surface
                variant="elevated"
                padding="none"
                className="relative overflow-hidden rounded-3xl border border-[var(--gold)]/45 shadow-[0_20px_50px_-18px_rgba(9,67,54,0.28)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[8px] rounded-[20px] border border-[var(--gold)]/24"
                />
                <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-12 text-center space-y-5">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--gold)]/36 text-xs font-semibold text-[var(--primary)]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{badge}</span>
                  </span>

                  <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--primary)]">
                    {displayTitle}
                  </h1>

                  {duaLoading ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-sm text-[var(--ink-2)]">
                      <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                      <span>جارٍ تحميل النص...</span>
                    </div>
                  ) : displayText ? (
                    <p className="font-amiri text-2xl sm:text-[27px] leading-[2.2] text-[var(--ink)] max-w-[34ch] mx-auto">
                      {displayText}
                    </p>
                  ) : (
                    <p className="text-sm text-[var(--ink-2)] py-6">
                      افتح القسم الكامل لعرض هذا {isDua ? 'الدعاء' : 'الذكر'}.
                    </p>
                  )}

                  {(displayFadl || displaySource) && (
                    <div className="pt-4 border-t border-[var(--line)] space-y-1.5">
                      {displayFadl && (
                        <p className="text-xs text-[var(--ink-2)] leading-relaxed">{displayFadl}</p>
                      )}
                      {displaySource && (
                        <p className="text-xs font-semibold text-[var(--gold)]">{displaySource}</p>
                      )}
                    </div>
                  )}
                </div>
              </Surface>

              {displayText && (
                <button
                  type="button"
                  onClick={() =>
                    setCardInput({
                      modalTitle: isDua ? `تصميم الدعاء · ${displayTitle}` : `تصميم الذكر · ${displayTitle}`,
                      eyebrowText: isDua ? 'الدُّعَاءُ هُوَ الْعِبَادَةُ' : 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
                      badgeLabel: displayTitle,
                      text: displayText,
                      footerTitle: reciterProfile.name || 'القارئ فريد حسين',
                      footerSubtitle: displaySource
                        ? `${displaySource}  ·  تطبيق القارئ فريد حسين`
                        : `${badge}  ·  تطبيق القارئ فريد حسين`,
                      shareUrl,
                      shareText: `${copyText}\nافتحه في تطبيق القارئ فريد حسين:`,
                      fileSlug: isDua ? 'dua' : 'dhikr',
                      wrapWithBrackets: false,
                    })
                  }
                  className="share-jewel-btn w-full min-h-[48px] px-4 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
                >
                  <Share2 className="w-4 h-4" strokeWidth={2.2} />
                  <span>تصميم كصورة ومشاركتها</span>
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  variant="primary"
                  icon={<Sparkles className="w-4 h-4" />}
                  onClick={() =>
                    navigate(
                      isDua
                        ? '/duas'
                        : azkarCategoryMeta
                          ? `/azkar/${azkarCategoryMeta.id}`
                          : '/azkar'
                    )
                  }
                >
                  {isDua ? 'فتح قسم الأدعية' : 'فتح قسم الأذكار'}
                </Button>
                <Button
                  variant="secondary"
                  icon={copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4" />}
                  onClick={() => void handleCopyLink(copyText)}
                >
                  {copied ? 'تم النسخ!' : 'نسخ النص والرابط'}
                </Button>
              </div>
            </>
          );
        })()}

        {/* ================= GENERIC HTTPS LINK ================= */}
        {item.type === 'link' && (
          <>
            <Surface
              variant="elevated"
              padding="lg"
              className="rounded-3xl border border-[var(--gold)]/40 text-center space-y-4"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--primary-tint)] border border-[var(--gold)]/35 text-[var(--primary)] flex items-center justify-center">
                <Globe2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <p dir="ltr" className="text-xs font-semibold text-[var(--gold)]">
                  {formatShareHost(item.url)}
                </p>
                <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--ink)]">
                  {item.title || 'رابط إسلامي مشارك'}
                </h1>
                {item.description && (
                  <p className="text-sm text-[var(--ink-2)] leading-relaxed max-w-[46ch] mx-auto">
                    {item.description}
                  </p>
                )}
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-semibold hover:opacity-95 transition-opacity"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح الرابط</span>
                </a>
                <Button variant="secondary" onClick={() => navigate('/')}>
                  العودة للرئيسية
                </Button>
              </div>
            </Surface>

            {renderShareStrip(item.title)}
          </>
        )}

        {/* Unified Download / Open-in-App Banner */}
        {renderDownloadBanner()}
      </div>

      {cardInput && (
        <ShareCardModal
          customCard={cardInput}
          reciterName={reciterProfile.name || 'القارئ فريد حسين'}
          onClose={() => setCardInput(null)}
        />
      )}
    </div>
  );
};
