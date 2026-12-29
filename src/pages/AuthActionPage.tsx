import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router';
import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { auth, refreshCurrentUserProfile } from '../services/firebase';
import { isNativePlatform } from '../platform';
import { useUiStore, useUserDataStore } from '../stores';
import { Button, Surface } from '../design/ui';

type ActionMode = 'resetPassword' | 'verifyEmail' | 'recoverEmail' | 'unknown';

function getPasswordStrength(pw: string): { score: number; label: string; colorClass: string } {
  if (!pw) return { score: 0, label: '', colorClass: 'bg-[var(--line)]' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) || /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'ضعيفة — أضف أرقامًا وحروفًا إضافية', colorClass: 'bg-[var(--danger)]' };
  if (score === 2) return { score: 2, label: 'متوسطة — جيدة ويمكن تقويتها', colorClass: 'bg-[var(--warning)]' };
  if (score === 3) return { score: 3, label: 'قوية', colorClass: 'bg-[var(--primary)]' };
  return { score: 4, label: 'ممتازة ومحمية جدًا', colorClass: 'bg-[var(--success)]' };
}

export const AuthActionPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setUser = useUserDataStore((s) => s.setUser);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const showToast = useUiStore((s) => s.showToast);

  const rawMode = (params.get('mode') || '').trim();
  const oobCode = (params.get('oobCode') || '').trim();
  const mode: ActionMode =
    rawMode === 'resetPassword' || rawMode === 'verifyEmail' || rawMode === 'recoverEmail'
      ? rawMode
      : 'unknown';

  const [phase, setPhase] = useState<'verifying' | 'ready' | 'submitting' | 'done' | 'error'>('verifying');
  const [targetEmail, setTargetEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);
  const native = isNativePlatform();

  // Build deep-link URI so mobile browser visitors with the installed app can jump right into it
  const appDeepLink = useMemo(() => {
    const query = params.toString();
    return query
      ? `intent://auth/action?${query}#Intent;scheme=https;package=com.isoromeo.faridhussain.reader;end`
      : '';
  }, [params]);

  const isAndroidBrowser =
    !native && typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');

  useEffect(() => {
    let active = true;
    async function run() {
      if (!oobCode || mode === 'unknown') {
        if (!active) return;
        setPhase('error');
        setErrorMsg('هذا الرابط غير مكتمل أو انتهت صلاحيته. اطلب رابطًا جديدًا من شاشة تسجيل الدخول.');
        return;
      }

      try {
        if (mode === 'resetPassword') {
          const email = await verifyPasswordResetCode(auth, oobCode);
          if (!active) return;
          setTargetEmail(email);
          setPhase('ready');
        } else if (mode === 'verifyEmail') {
          await applyActionCode(auth, oobCode);
          if (!active) return;
          try {
            const updated = await refreshCurrentUserProfile();
            if (updated) setUser(updated);
          } catch (refreshErr) {
            console.warn('[AuthActionPage] optional profile refresh failed:', refreshErr);
          }
          setPhase('done');
        } else if (mode === 'recoverEmail') {
          const info = await checkActionCode(auth, oobCode);
          if (!active) return;
          setTargetEmail(info.data.email || '');
          await applyActionCode(auth, oobCode);
          setPhase('done');
        }
      } catch (err: unknown) {
        if (!active) return;
        const code = (err as { code?: string })?.code || '';
        setPhase('error');
        if (code === 'auth/expired-action-code') {
          setErrorMsg('انتهت صلاحية هذا الرابط لأسباب أمنية. يرجى طلب رابط جديد من داخل التطبيق.');
        } else if (code === 'auth/invalid-action-code') {
          setErrorMsg('هذا الرابط استُخدم بالفعل أو غير صالح. اطلب رابطًا جديدًا إن كنت بحاجة إليه.');
        } else {
          console.warn('[AuthActionPage] action code verification failed:', code, err);
          setErrorMsg('تعذر التحقق من صحة الرابط الآن. تحقق من اتصالك بالإنترنت ثم حاول مجددًا.');
        }
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [mode, oobCode, setUser]);

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('يجب أن تتكون كلمة المرور الجديدة من ٦ أحرف على الأقل.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('كلمتا المرور غير متطابقتين، يرجى إعادة التأكد.');
      return;
    }

    setPhase('submitting');
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setPhase('done');
      showToast('تم تحديث كلمة المرور بنجاح — يمكنك الدخول الآن.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setPhase('ready');
      if (code === 'auth/weak-password') {
        setErrorMsg('كلمة المرور المختارة ضعيفة جدًا، اختر كلمة مرور أقوى.');
      } else if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
        setPhase('error');
        setErrorMsg('انتهت صلاحية الرابط أثناء التعديل. يرجى طلب رابط جديد.');
      } else {
        console.warn('[AuthActionPage] password reset failed:', code, err);
        setErrorMsg('تعذر حفظ كلمة المرور الجديدة الآن، حاول مرة أخرى.');
      }
    }
  };

  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-center px-4 py-10 bg-[var(--canvas)] relative overflow-hidden">
      {/* Ambient architectural framing */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 h-[3px] bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_0%,color-mix(in_srgb,var(--primary)_11%,transparent),transparent_70%)]"
      />

      <div className="relative w-full max-w-md space-y-4">
        <Surface
          variant="elevated"
          padding="none"
          className="overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--gold)_38%,var(--line))] shadow-2xl"
        >
          {/* Royal emerald letterhead */}
          <div className="relative bg-gradient-to-br from-[var(--sanctuary-bg-start)] via-[var(--sanctuary-surface)] to-[var(--sanctuary-bg-end)] px-6 pt-7 pb-6 text-center text-[var(--sanctuary-ink)]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold-soft)] to-transparent"
            />
            <div className="mx-auto w-14 h-14 rounded-lg bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] border border-[color-mix(in_srgb,var(--gold-soft)_55%,transparent)] flex items-center justify-center text-[var(--gold-soft)] mb-3">
              {mode === 'verifyEmail' ? (
                <MailCheck className="w-7 h-7" />
              ) : mode === 'recoverEmail' ? (
                <ShieldCheck className="w-7 h-7" />
              ) : (
                <KeyRound className="w-7 h-7" />
              )}
            </div>
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[var(--sanctuary-ink-bright)] leading-snug">
              {mode === 'verifyEmail'
                ? 'تأكيد البريد الإلكتروني'
                : mode === 'recoverEmail'
                  ? 'استرداد الحساب'
                  : 'تعيين كلمة مرور جديدة'}
            </h1>
            <p className="text-xs text-[var(--gold-soft)] mt-1">
              تطبيق القارئ فريد حسين · بوابة الأمان الموحّدة
            </p>
          </div>

          <div className="p-6 space-y-5">
            {/* Optional Open in Installed App banner on Android browsers */}
            {isAndroidBrowser && appDeepLink && (
              <a
                href={appDeepLink}
                className="flex items-center justify-between gap-3 rounded-lg border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-tint)] px-3.5 py-2.5 text-xs font-semibold text-[var(--primary)] hover:opacity-90 transition-opacity"
              >
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>لديك التطبيق مثبّتًا؟ افتح الرابط داخل التطبيق</span>
                </span>
                <ArrowRight className="w-4 h-4 rotate-180 shrink-0" />
              </a>
            )}

            {phase === 'verifying' && (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
                <p className="text-sm font-semibold text-[var(--ink)]">جارٍ التحقق من أمان الرابط...</p>
                <p className="text-xs text-[var(--ink-2)]">لحظة واحدة من فضلك</p>
              </div>
            )}

            {phase === 'error' && (
              <div className="space-y-4 text-center py-2">
                <div className="mx-auto w-14 h-14 rounded-full bg-[var(--danger-tint)] text-[var(--danger)] flex items-center justify-center">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <p className="text-sm font-semibold text-[var(--ink)] leading-relaxed">{errorMsg}</p>
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      navigate('/', { replace: true });
                      setAuthSheetOpen(true);
                    }}
                  >
                    طلب رابط جديد من شاشة الحساب
                  </Button>
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center min-h-[42px] text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--primary)]"
                  >
                    العودة إلى الرئيسية
                  </Link>
                </div>
              </div>
            )}

            {(phase === 'ready' || phase === 'submitting') && mode === 'resetPassword' && (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {targetEmail && (
                  <div className="rounded-md bg-[var(--surface-2)] border border-[var(--line)] px-3.5 py-2.5 text-xs text-[var(--ink-2)] flex items-center justify-between gap-2">
                    <span>الحساب:</span>
                    <span dir="ltr" className="font-semibold text-[var(--ink)] truncate">
                      {targetEmail}
                    </span>
                  </div>
                )}

                <label className="block space-y-1.5 text-xs font-semibold text-[var(--ink)]">
                  <span>كلمة المرور الجديدة</span>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="٦ أحرف على الأقل"
                      className="w-full min-h-[46px] ps-3.5 pe-11 rounded-md bg-[var(--surface-2)] border border-[var(--line-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--primary)] cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {newPassword && (
                    <div className="space-y-1 pt-1">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((lvl) => (
                          <span
                            key={lvl}
                            className={`h-1.5 rounded-full transition-colors ${
                              lvl <= strength.score ? strength.colorClass : 'bg-[var(--line)]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs font-medium text-[var(--ink-2)]">{strength.label}</p>
                    </div>
                  )}
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-[var(--ink)]">
                  <span>تأكيد كلمة المرور الجديدة</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور الجديدة"
                    className="w-full min-h-[46px] px-3.5 rounded-md bg-[var(--surface-2)] border border-[var(--line-strong)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </label>

                {errorMsg && (
                  <div className="rounded-md bg-[var(--danger-tint)] border border-[var(--danger)]/35 px-3 py-2 text-xs font-semibold text-[var(--danger)] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  loading={phase === 'submitting'}
                  icon={<ShieldCheck className="w-4 h-4" />}
                >
                  حفظ كلمة المرور الجديدة
                </Button>
              </form>
            )}

            {phase === 'done' && (
              <div className="space-y-4 text-center py-2">
                <div className="mx-auto w-16 h-16 rounded-full bg-[var(--success-tint)] border border-[var(--success)]/30 text-[var(--success)] flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-amiri text-2xl font-bold text-[var(--ink)]">
                    {mode === 'verifyEmail'
                      ? 'تم توثيق بريدك بنجاح!'
                      : mode === 'recoverEmail'
                        ? 'تم استرداد بريدك الإلكتروني بنجاح'
                        : 'تم تحديث كلمة المرور بنجاح!'}
                  </h2>
                  <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                    {mode === 'verifyEmail'
                      ? 'حسابك موثّق الآن وجاهز للمزامنة وحفظ علاماتك المرجعية وسجل التلاوات.'
                      : 'يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة والاستمتاع بالتلاوات.'}
                  </p>
                </div>

                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => {
                    navigate('/', { replace: true });
                    if (mode === 'resetPassword') {
                      setAuthSheetOpen(true);
                    }
                  }}
                >
                  {mode === 'resetPassword' ? 'تسجيل الدخول الآن' : 'الانتقال إلى التطبيق'}
                </Button>
              </div>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
};
