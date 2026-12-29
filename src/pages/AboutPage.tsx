import React, { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, Share2 } from 'lucide-react';
import { getShareableAppUrl, shareContent } from '../platform';
import { sanitizeSafeHttpsUrl } from '../utils/universalShare';
import { ReciterPortrait } from '../components/ReciterPortrait';
import {
  Button,
  EmptyState,
  ListGroup,
  ListRow,
  ScreenHeader,
  Surface,
} from '../design/ui';
import { usePlayerStore } from '../stores';
import type { ReciterProfile } from '../types';

const CHANNEL_META: Array<{
  key: keyof ReciterProfile['socialLinks'];
  label: string;
}> = [
  { key: 'youtube', label: 'القناة المرئية الرسمية' },
  { key: 'telegram', label: 'قناة تيليجرام' },
  { key: 'whatsapp', label: 'التواصل عبر واتساب' },
  { key: 'instagram', label: 'حساب إنستغرام' },
  { key: 'facebook', label: 'صفحة فيسبوك' },
  { key: 'x', label: 'حساب X' },
  { key: 'website', label: 'الموقع الرسمي' },
];

export const AboutPage: React.FC = () => {
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const activeLinks = CHANNEL_META.filter((item) => {
    const val = reciterProfile.socialLinks?.[item.key];
    return Boolean(val && val.trim().length > 0);
  });

  const handleShareProfile = async () => {
    const res = await shareContent({
      title: reciterProfile.name || 'القارئ فريد حسين',
      text: `${reciterProfile.name || 'القارئ فريد حسين'} — تلاوات قرآنية خاشعة برواية حفص عن عاصم`,
      url: getShareableAppUrl(),
    });
    if (res === 'copied') {
      setCopied(true);
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader title="عن القارئ" backTo="/more" />

      <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-5">
        <Surface variant="elevated" padding="none" className="overflow-hidden border-[color-mix(in_srgb,var(--gold)_34%,var(--line))]">
          <div className="relative min-h-[20rem] w-full overflow-hidden flex items-center justify-center bg-gradient-to-b from-[var(--primary)]/10 via-transparent to-transparent">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-80"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 w-72 h-72 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, color-mix(in srgb, var(--gold) 20%, transparent) 0%, color-mix(in srgb, var(--primary) 12%, transparent) 45%, transparent 72%)',
              }}
            />
            <div className="relative z-10 flex flex-col items-center gap-4 px-5 py-6">
              <ReciterPortrait
                avatarUrl={reciterProfile.avatarUrl}
                name={reciterProfile.name}
                enable3d
                stageClassName="w-full max-w-[240px]"
                frameClassName="w-48 sm:w-56"
              />
              <div className="text-center space-y-1">
                <h2 className="font-amiri text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
                  {reciterProfile.name || 'القارئ فريد حسين'}
                </h2>
                <p className="text-xs font-semibold text-[var(--primary)]">
                  رواية حفص عن عاصم · طريق الشاطبية
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-[color-mix(in_srgb,var(--gold)_24%,var(--line))] space-y-2.5 bg-gradient-to-b from-[var(--surface)] to-[var(--surface-2)]/40">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 bg-[var(--gold)]" />
              <p className="text-xs font-semibold text-[var(--gold)]">نبذة عن القارئ</p>
            </div>
            <p className="text-sm text-[var(--ink)] leading-[1.9]">{reciterProfile.bio}</p>
          </div>
        </Surface>

        <Button
          variant="primary"
          fullWidth
          icon={copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          onClick={handleShareProfile}
        >
          {copied ? 'تم نسخ رابط التطبيق بنجاح' : 'مشاركة بطاقة القارئ'}
        </Button>

        {activeLinks.length > 0 ? (
          <ListGroup title="القنوات والمنصات الرسمية">
            {activeLinks.map((item) => {
              const rawUrl = (reciterProfile.socialLinks[item.key] || '').trim();
              let href: string | null = null;
              if (item.key === 'whatsapp' && !rawUrl.startsWith('http')) {
                const digits = rawUrl.replace(/[^\d]/g, '');
                href = digits ? `https://wa.me/${digits}` : null;
              } else {
                href = sanitizeSafeHttpsUrl(rawUrl);
              }
              if (!href) return null;
              return (
                <a
                  key={item.key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <ListRow
                    title={item.label}
                    subtitle={rawUrl}
                    trailing={<ExternalLink className="w-4 h-4 text-[var(--ink-2)]" />}
                  />
                </a>
              );
            })}
          </ListGroup>
        ) : (
          <EmptyState
            title="لم تُدرج روابط قنوات خارجية بعد"
            description="يمكن للقارئ أو مشرف الديوان إضافة الحسابات الرسمية من لوحة الإدارة."
          />
        )}
      </div>
    </div>
  );
};
