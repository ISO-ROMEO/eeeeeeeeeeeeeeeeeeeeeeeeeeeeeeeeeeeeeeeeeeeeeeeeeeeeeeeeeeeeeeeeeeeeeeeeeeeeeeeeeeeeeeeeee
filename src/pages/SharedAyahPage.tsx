import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Loader2,
  Share2,
} from 'lucide-react';
import { getSurahMeta, getSurahVerses } from '../data/quranData';
import type { QuranVerse } from '../types';
import { getShareableAppUrl, isNativePlatform } from '../platform';
import { toArabicDigits } from '../utils/arabicNumbers';
import { openInInstalledApp } from '../utils/universalShare';
import { ShareCardModal } from '../components/ShareCardModal';
import { Button, ScreenHeader, Surface } from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';

interface SharedAyahPageProps {
  onSelectSurah: (surahNumber: number, autoPlay?: boolean, targetRoute?: 'now' | 'read') => void;
}

const APP_DOWNLOAD_URL = `${import.meta.env.BASE_URL || '/'}download.html`;

export const SharedAyahPage: React.FC<SharedAyahPageProps> = ({ onSelectSurah }) => {
  const { surah: surahParam, ayah: ayahParam } = useParams();
  const navigate = useNavigate();

  const surahNumber = Math.min(114, Math.max(1, Number(surahParam) || 1));
  const ayahNumber = Math.max(1, Number(ayahParam) || 1);
  const surahMeta = getSurahMeta(surahNumber);

  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const recitations = usePlayerStore((s) => s.recitations);
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);
  const showToast = useUiStore((s) => s.showToast);

  const [verse, setVerse] = useState<QuranVerse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const matchingRecitation = recitations.find((r) => r.surahNumber === surahNumber);
  const isNative = isNativePlatform();
  const shareUrl = getShareableAppUrl(`surah=${surahNumber}&ayah=${ayahNumber}`);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getSurahVerses(surahNumber)
      .then((list) => {
        if (!alive) return;
        const found = list.find((v) => v.id === ayahNumber) || list[0] || null;
        setVerse(found);
      })
      .catch((err) => {
        console.warn('[SharedAyahPage] failed to load surah verses:', err);
        if (!alive) return;
        setVerse(null);
        showToast('تعذّر تحميل نص الآية الآن.', 'warning');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [surahNumber, ayahNumber, showToast]);

  const handleCopy = async () => {
    if (!verse) return;
    const text = `﴿ ${verse.text.trim()} ﴾\n[سورة ${surahMeta.name}: ${toArabicDigits(verse.id, digitsMode)}] — ${reciterProfile.name || 'القارئ فريد حسين'}\n${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('تم نسخ الآية ورابطها المباشر', 'success');
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.warn('[SharedAyahPage] clipboard copy failed:', err);
      showToast('تعذّر نسخ النص الآن', 'warning');
    }
  };

  const handleOpenInInstalledApp = () => {
    openInInstalledApp({ type: 'ayah', surahNumber, ayahNumber });
  };

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <ScreenHeader
        title={`سورة ${surahMeta.name} · الآية ${toArabicDigits(verse?.id || ayahNumber, digitsMode)}`}
        backTo="/"
      />

      <div className="max-w-2xl w-full mx-auto px-4 py-6 sm:py-10 space-y-5 flex-1">
        {/* Focused Single-Ayah Manuscript Spotlight */}
        <Surface
          variant="elevated"
          padding="none"
          className="relative overflow-hidden rounded-lg border border-[var(--gold)]/45 shadow-[0_20px_50px_-18px_rgba(9,67,54,0.28)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[8px] rounded-lg border border-[var(--gold)]/24"
          />

          <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 text-center space-y-6">
            <div className="flex flex-col items-center gap-3">
              <span className="font-quran text-lg sm:text-xl text-[var(--primary)]">
                بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--primary-tint)] border border-[var(--gold)]/38 text-xs font-semibold text-[var(--primary)]">
                <span>سورة {surahMeta.name}</span>
                <span className="text-[var(--gold)]" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  الآية {toArabicDigits(verse?.id || ayahNumber, digitsMode)}
                </span>
                <span className="text-[var(--gold)]" aria-hidden="true">·</span>
                <span>{surahMeta.revelationType}</span>
              </span>
            </div>

            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--ink-2)]">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                <span>جاري تحميل الآية...</span>
              </div>
            ) : verse ? (
              <p className="font-quran text-2xl sm:text-3xl leading-[2.4] text-[var(--ink)] max-w-[34ch] mx-auto">
                ﴿ {verse.text.trim()} ﴾
              </p>
            ) : (
              <p className="text-sm text-[var(--ink-2)] py-8">تعذّر العثور على الآية المطلوبة.</p>
            )}

            <div className="pt-4 border-t border-[var(--line)] space-y-1">
              <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                {reciterProfile.name || 'القارئ فريد حسين'}
              </div>
              <div className="text-xs text-[var(--ink-2)]">
                برواية {matchingRecitation?.rewaya || 'حفص عن عاصم'}
              </div>
            </div>
          </div>
        </Surface>

        {/* Actions for the Shared Ayah */}
        {verse && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="share-jewel-btn w-full min-h-[50px] px-4 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <Share2 className="w-4 h-4" strokeWidth={2.3} />
              <span>تصميم الآية كصورة ومشاركتها</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {matchingRecitation && (
                <Button
                  variant="primary"
                  icon={<Headphones className="w-4 h-4" />}
                  onClick={() => onSelectSurah(surahNumber, true, 'now')}
                >
                  استمع للتلاوة
                </Button>
              )}

              <Button
                variant="secondary"
                icon={<BookOpen className="w-4 h-4" />}
                onClick={() => navigate(`/read/${surahNumber}?ayah=${verse.id}`)}
              >
                اقرأ السورة كاملة
              </Button>

              <Button
                variant="secondary"
                icon={copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4" />}
                onClick={() => void handleCopy()}
              >
                {copied ? 'تم النسخ!' : 'نسخ الآية'}
              </Button>
            </div>
          </div>
        )}

        {/* Download / Open in App Banner for Web Visitors */}
        {!isNative && (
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
                متاح مجانًا لأندرويد وآيفون وويندوز وماك ولينكس مع الأذان والمصحف دون إنترنت.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={APP_DOWNLOAD_URL}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-md bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity"
              >
                <Download className="w-4 h-4" />
                <span>تحميل التطبيق</span>
              </a>
              <button
                type="button"
                onClick={handleOpenInInstalledApp}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-md bg-[var(--surface-2)] border border-[var(--line-strong)] text-[var(--ink)] text-xs font-semibold hover:border-[var(--primary)] transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح في التطبيق</span>
              </button>
            </div>
          </Surface>
        )}
      </div>

      {shareOpen && verse && (
        <ShareCardModal
          verse={{
            surahNumber,
            surahName: surahMeta.name,
            ayahNumber: verse.id,
            text: verse.text,
          }}
          reciterName={reciterProfile.name || 'القارئ فريد حسين'}
          rewaya={matchingRecitation?.rewaya || 'حفص عن عاصم'}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
};
