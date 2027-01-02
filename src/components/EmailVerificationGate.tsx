import React, { useEffect, useState } from 'react';
import { Button, Surface } from '../design/ui';
import {
  logoutUser,
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
} from '../services/firebase';
import { toArabicDigits } from '../utils/arabicNumbers';
import type { UserProfile } from '../types';

interface EmailVerificationGateProps {
  user: UserProfile;
  onVerified: (profile: UserProfile) => void;
  onChangeEmail: () => void;
  onSignedOut: () => void;
}

const RESEND_COOLDOWN_SEC = 60;

/**
 * Full-screen verification gate shown to email/password accounts whose email
 * is not yet verified (A1 / B9). Google accounts are pre-verified.
 * Guests can always click "خروج" to browse in full guest mode.
 */
export const EmailVerificationGate: React.FC<EmailVerificationGateProps> = ({
  user,
  onVerified,
  onChangeEmail,
  onSignedOut,
}) => {
  const [cooldownSec, setCooldownSec] = useState(0);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  const handleResend = async () => {
    if (cooldownSec > 0 || sending) return;
    setSending(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await resendCurrentUserVerification();
      setCooldownSec(RESEND_COOLDOWN_SEC);
      setStatusMsg('أُرسلت رسالة التأكيد إلى بريدك. تفقّد صندوق الوارد أو الرسائل غير المرغوب فيها.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/too-many-requests') {
        setErrorMsg('طلبات كثيرة متتالية. انتظر دقيقة ثم أعد المحاولة.');
        setCooldownSec(RESEND_COOLDOWN_SEC);
      } else {
        setErrorMsg('تعذّر إرسال رسالة التأكيد حاليًا. تحقق من الاتصال وأعد المحاولة.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleConfirmVerified = async () => {
    if (checking) return;
    setChecking(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const refreshed = await refreshCurrentUserProfile();
      if (refreshed?.emailVerified) {
        onVerified(refreshed);
        return;
      }
      setErrorMsg('لم يتأكد بريدك بعد. افتح رابط التأكيد في رسالتك ثم اضغط «أكّدتُ» مجددًا.');
    } catch {
      setErrorMsg('تعذّر التحقق الآن. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.');
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } finally {
      onSignedOut();
    }
  };

  return (
    <div
      className="fixed inset-0 z-layer-fullscreen-sheet flex items-center justify-center p-4 bg-[var(--canvas)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-email-title"
    >
      <Surface variant="default" padding="lg" className="w-full max-w-md space-y-5 text-center border border-[var(--line)]">
        <div
          className="w-16 h-16 mx-auto rounded-full flex items-center justify-center bg-[var(--surface-2)] text-[var(--primary)] border border-[var(--line)]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M3.5 7L12 13L20.5 7" />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 id="verify-email-title" className="font-amiri text-2xl font-bold text-[var(--ink)]">
            أكّد بريدك الإلكتروني
          </h1>
          <p className="text-sm text-[var(--ink-2)] leading-relaxed">
            أرسلنا رابط تأكيد إلى:
            <br />
            <span className="font-semibold text-[var(--ink)] break-all" dir="ltr">
              {user.email || ''}
            </span>
          </p>
          <p className="text-xs text-[var(--ink-2)] leading-relaxed">
            لا تُفعَّل ميزات الحساب قبل تأكيد الملكية. يمكنك متابعة التلاوة كزائر في أي وقت.
          </p>
        </div>

        {statusMsg && (
          <p className="text-xs font-medium text-[var(--primary)] leading-relaxed">{statusMsg}</p>
        )}
        {errorMsg && (
          <p className="text-xs font-medium text-[var(--danger)] leading-relaxed">{errorMsg}</p>
        )}

        <div className="space-y-2.5">
          <Button
            variant="primary"
            className="w-full"
            onClick={() => void handleConfirmVerified()}
            disabled={checking}
          >
            {checking ? 'جارٍ التحقق...' : 'أكّدتُ البريد'}
          </Button>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => void handleResend()}
            disabled={cooldownSec > 0 || sending}
          >
            {sending
              ? 'جارٍ الإرسال...'
              : cooldownSec > 0
                ? `إعادة الإرسال بعد ${toArabicDigits(cooldownSec)} ث`
                : 'إعادة إرسال الرابط'}
          </Button>
        </div>

        <div className="flex items-center justify-center gap-4 pt-2 border-t border-[var(--line)] text-xs font-medium">
          <button
            type="button"
            onClick={onChangeEmail}
            className="text-[var(--primary)] hover:underline cursor-pointer"
          >
            تغيير البريد
          </button>
          <span className="text-[var(--line)]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="text-[var(--danger)] hover:underline cursor-pointer"
          >
            خروج (وضع الزائر)
          </button>
        </div>
      </Surface>
    </div>
  );
};
