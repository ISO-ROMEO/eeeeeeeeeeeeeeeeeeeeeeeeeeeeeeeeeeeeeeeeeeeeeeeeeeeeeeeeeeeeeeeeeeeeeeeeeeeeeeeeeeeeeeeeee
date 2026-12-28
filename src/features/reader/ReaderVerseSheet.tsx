import React from 'react';
import { Bookmark, Copy, Play, Share2 } from 'lucide-react';
import type { DigitsMode, QuranVerse } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, Sheet, Surface } from '../../design/ui';

export interface ReaderVerseSheetProps {
  verse: QuranVerse | null;
  surahName: string;
  readingFontCss: string;
  digitsMode: DigitsMode;
  hasAudio: boolean;
  isBookmarked: boolean;
  onClose: () => void;
  onPlayFromVerse: (verse: QuranVerse) => void;
  onToggleBookmark: (verse: QuranVerse) => void;
  onCopyVerse: (verse: QuranVerse) => void;
  onShareVerse: (verse: QuranVerse) => void;
}

export const ReaderVerseSheet: React.FC<ReaderVerseSheetProps> = ({
  verse,
  surahName,
  readingFontCss,
  digitsMode,
  hasAudio,
  isBookmarked,
  onClose,
  onPlayFromVerse,
  onToggleBookmark,
  onCopyVerse,
  onShareVerse,
}) => (
  <Sheet
    open={Boolean(verse)}
    onClose={onClose}
    title={
      verse
        ? `سورة ${surahName} · الآية ${toArabicDigits(verse.id, digitsMode)}`
        : ''
    }
  >
    {verse && (
      <div className="space-y-4">
        <Surface variant="inset" padding="md">
          <p
            className="font-quran text-lg leading-[2.2] text-[var(--ink)] text-center"
            style={{ fontFamily: readingFontCss }}
          >
            ﴿ {verse.text} ﴾
          </p>
          <p className="text-xs text-[var(--ink-2)] text-center mt-2">
            صفحة {toArabicDigits(verse.page, digitsMode)} · الجزء{' '}
            {toArabicDigits(verse.juz, digitsMode)}
          </p>
        </Surface>

        <div className="grid grid-cols-1 gap-2">
          {hasAudio && (
            <Button
              variant="primary"
              fullWidth
              icon={<Play className="w-4 h-4" />}
              onClick={() => onPlayFromVerse(verse)}
            >
              تشغيل التلاوة من هذه الآية
            </Button>
          )}

          <Button
            variant="secondary"
            fullWidth
            icon={<Bookmark className="w-4 h-4" />}
            onClick={() => onToggleBookmark(verse)}
          >
            {isBookmarked ? 'إزالة العلامة المرجعية' : 'حفظ علامة مرجعية'}
          </Button>

          <Button
            variant="secondary"
            fullWidth
            icon={<Copy className="w-4 h-4" />}
            onClick={() => onCopyVerse(verse)}
          >
            نسخ الآية الكريمة
          </Button>

          <Button
            variant="secondary"
            fullWidth
            icon={<Share2 className="w-4 h-4" />}
            onClick={() => onShareVerse(verse)}
          >
            مشاركة بطاقة الآية
          </Button>
        </div>
      </div>
    )}
  </Sheet>
);
