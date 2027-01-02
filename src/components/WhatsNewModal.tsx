import React, { useEffect, useState } from 'react';
import { Button, Sheet } from '../design/ui';
import { APP_VERSION_NAME } from '../services/appUpdateChecker';

const LAST_SEEN_VERSION_KEY = 'fareed_last_seen_version_v1';

interface WhatsNewModalProps {
  disabled?: boolean;
  /** Optional override text from release-notes or manifest. */
  notes?: string;
}

const DEFAULT_USER_NOTES =
  '• هوية ضوئية جديدة بخمسة أوضاع نهارية هادئة وأيقونات مرسومة يدويًا.\n• تحسين سلاسة التشغيل والإشعارات والرجوع في الهاتف والمتصفح.\n• تأكيد واضح قبل أي حذف مع إمكانية التراجع خلال ٥ ثوانٍ.';

/**
 * Displays a one-time "ما الجديد" modal after an app update (U2).
 * Never mentions security/vulnerabilities (enforced by scripts/check-release-notes.mjs).
 */
export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ disabled = false, notes }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (disabled || typeof localStorage === 'undefined') return;
    try {
      const seen = localStorage.getItem(LAST_SEEN_VERSION_KEY);
      if (seen !== APP_VERSION_NAME) {
        if (!seen) {
          // On a brand-new install, record current version silently so it doesn't stack on onboarding.
          localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION_NAME);
          return;
        }
        setOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [disabled]);

  const handleClose = () => {
    try {
      localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION_NAME);
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  };

  if (!open) return null;

  const lines = (notes?.trim() || DEFAULT_USER_NOTES)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <Sheet
      open={open}
      onClose={handleClose}
      title={`ما الجديد في الإصدار ${APP_VERSION_NAME}`}
      maxWidthClass="md:max-w-md"
      footer={
        <Button variant="primary" className="w-full" onClick={handleClose}>
          متابعة
        </Button>
      }
    >
      <ul className="space-y-2.5 text-sm text-[var(--ink)] leading-relaxed text-start">
        {lines.map((line, i) => (
          <li key={i}>{line.replace(/^[•*-]\s*/, '')}</li>
        ))}
      </ul>
    </Sheet>
  );
};
