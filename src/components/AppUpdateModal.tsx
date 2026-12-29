import React, { useEffect, useState } from 'react';
import {
  Download,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
} from 'lucide-react';
import {
  APP_VERSION_NAME,
  buildVersionedFilename,
  canRequestInstallPackages,
  downloadAndInstallFullApk,
  formatMegabytes,
  getInstalledVersionInfo,
  installLightweightDeltaUpdate,
  isAppUpdateCheckApplicable,
  isDeltaUpdaterSupported,
  openInstallPermissionSettings,
  restartInstalledApp,
  type DeltaProgressEvent,
  type UpdateEvaluation,
} from '../services/appUpdateChecker';
import { useBodyScrollLock } from '../utils/scrollLock';

interface AppUpdateModalProps {
  evaluation: UpdateEvaluation | null;
  onDismiss: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  evaluation,
  onDismiss,
}) => {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<DeltaProgressEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [needsPermission, setNeedsPermission] = useState(false);
  const [installDone, setInstallDone] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [installedVersionName, setInstalledVersionName] = useState(APP_VERSION_NAME);

  const nativeAndroid = isDeltaUpdaterSupported();
  const isMandatory = Boolean(evaluation?.mandatory);
  const isFullApk = evaluation?.status === 'full_apk_required';
  const isOpen = Boolean(evaluation && isAppUpdateCheckApplicable());

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!evaluation) return;
    setBusy(false);
    setProgress(null);
    setStatusMessage('');
    setErrorText('');
    setInstallDone(false);
    void getInstalledVersionInfo()
      .then((info) => {
        if (info?.effectiveVersionName) setInstalledVersionName(info.effectiveVersionName);
      })
      .catch((err) => {
        console.warn('[AppUpdateModal] getInstalledVersionInfo failed:', err);
      });
    if (nativeAndroid && isFullApk) {
      void canRequestInstallPackages().then((allowed) => {
        setNeedsPermission(!allowed);
      });
    } else {
      setNeedsPermission(false);
    }
  }, [evaluation, nativeAndroid, isFullApk]);

  // Re-check install permission when returning from Android settings
  useEffect(() => {
    if (!evaluation || !nativeAndroid || !isFullApk) return;
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void canRequestInstallPackages().then((allowed) => {
          setNeedsPermission(!allowed);
        });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [evaluation, nativeAndroid, isFullApk]);

  if (!evaluation || !isAppUpdateCheckApplicable()) return null;

  const sizeBytes = isFullApk ? evaluation.fullApkBytes : evaluation.deltaBytes;
  const versionedApkName = buildVersionedFilename('android', evaluation.latestVersionName);
  const artifactDisplayName = isFullApk
    ? versionedApkName
    : buildVersionedFilename('delta', evaluation.latestVersionName);
  const directApkUrl = evaluation.fullApkUrl || '';
  const hasDistinctVersion =
    installedVersionName.replace(/^v/i, '') !== evaluation.latestVersionName.replace(/^v/i, '');

  const handleOpenPermission = async () => {
    setErrorText('');
    const opened = await openInstallPermissionSettings();
    if (!opened) {
      setErrorText('تعذّر فتح شاشة الأذونات تلقائيًا. فعّل «تثبيت التطبيقات غير المعروفة» من إعدادات الهاتف.');
    }
  };

  const handleUpdate = async () => {
    if (busy) return;
    setErrorText('');
    setStatusMessage('');

    if (!nativeAndroid) {
      if (isFullApk && directApkUrl) {
        if (/^https?:\/\//i.test(directApkUrl)) {
          window.location.href = directApkUrl;
        } else {
          setErrorText('رابط تنزيل الإصدار غير صالح.');
        }
      } else {
        window.location.reload();
      }
      return;
    }

    if (isFullApk && needsPermission) {
      await handleOpenPermission();
      return;
    }

    setBusy(true);
    setProgress({
      percent: 4,
      stage: 'downloading',
      label: isFullApk ? 'جاري تنزيل الإصدار الكامل...' : 'جاري تنزيل التحديث الخفيف...',
    });

    const result = isFullApk
      ? await downloadAndInstallFullApk(evaluation, setProgress)
      : await installLightweightDeltaUpdate(evaluation, setProgress);

    setBusy(false);

    if ('needsPermission' in result && result.needsPermission) {
      setNeedsPermission(true);
      setErrorText(result.message);
      setProgress(null);
      return;
    }

    if (!result.ok) {
      setErrorText(result.message);
      setProgress(null);
      return;
    }

    setInstallDone(true);
    setStatusMessage(result.message);
    setProgress({
      percent: 100,
      stage: 'restarting',
      label: isFullApk
        ? 'تم فتح التثبيت — سيُعاد تشغيل التطبيق تلقائيًا'
        : 'جارٍ إعادة تشغيل التطبيق لتطبيق التحديث...',
    });
  };

  return (
    <div
      className="fixed inset-0 z-layer-modal flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,var(--safe-bottom))] sm:p-4 bg-[color-mix(in_srgb,var(--ink)_60%,transparent)] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-modal-title"
      dir="rtl"
    >
      <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--gold)_42%,var(--line))] bg-[var(--surface)] shadow-xl">
        {/* Ornate emerald header sanctuary band */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[var(--sanctuary-bg-start)] via-[var(--sanctuary-surface)] to-[var(--sanctuary-bg-end)] px-5 pt-5 pb-4 text-[var(--sanctuary-ink)]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--gold-soft)] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -end-10 h-44 w-44 rounded-full"
            style={{
              background:
                'radial-gradient(circle, color-mix(in srgb, var(--gold) 24%, transparent) 0%, transparent 70%)',
            }}
          />

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[color-mix(in_srgb,var(--gold-soft)_50%,transparent)] bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] text-[var(--gold-soft)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="app-update-modal-title"
                  className="font-amiri text-2xl font-semibold text-[var(--sanctuary-ink-bright)] leading-tight"
                >
                  إصدار جديد متاح
                </h2>
                <p className="mt-0.5 text-xs text-[var(--sanctuary-ink-muted)] leading-snug">
                  {isMandatory
                    ? 'تحديث إلزامي لضمان أفضل أداء للتطبيق'
                    : isFullApk
                      ? 'تحديث شامل مع تثبيت مباشر داخل التطبيق'
                      : 'تحديث خفيف وسريع مع إعادة تشغيل تلقائية'}
                </p>
              </div>
            </div>

            {!isMandatory && !busy && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="إغلاق نافذة التحديث"
                className="flex h-11 w-11 min-w-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] text-[var(--sanctuary-ink)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Clean RTL version comparison bar */}
          <div className="relative mt-3.5 flex items-center justify-between gap-2 rounded-md border border-[color-mix(in_srgb,var(--sanctuary-ink)_18%,transparent)] bg-[color-mix(in_srgb,var(--sanctuary-ink)_10%,transparent)] px-3 py-2 text-xs">
            {hasDistinctVersion ? (
              <>
                <div className="min-w-0">
                  <span className="block text-[var(--sanctuary-ink-muted)]">الحالي</span>
                  <span className="font-semibold text-[var(--sanctuary-ink-bright)] tabular-nums" dir="ltr">
                    v{installedVersionName.replace(/^v/i, '')}
                  </span>
                </div>
                <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--gold-soft)]" aria-hidden="true" />
                <div className="min-w-0 text-end">
                  <span className="block text-[var(--gold-soft)]">الجديد</span>
                  <span className="font-semibold text-[var(--sanctuary-ink-bright)] tabular-nums" dir="ltr">
                    v{evaluation.latestVersionName.replace(/^v/i, '')}
                  </span>
                </div>
              </>
            ) : (
              <div className="w-full flex items-center justify-between">
                <span className="text-[var(--sanctuary-ink-muted)]">الإصدار</span>
                <span className="font-semibold text-[var(--sanctuary-ink-bright)] tabular-nums" dir="ltr">
                  v{evaluation.latestVersionName.replace(/^v/i, '')}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto p-4 sm:p-5">
          {/* Info box */}
          <div className="rounded-md border border-[color-mix(in_srgb,var(--gold)_24%,var(--line))] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--ink-2)] space-y-2">
            <p className="text-[var(--ink)] font-semibold">{evaluation.message}</p>
            {evaluation.releaseNotes && (
              <p className="whitespace-pre-line text-[var(--ink-2)] max-h-40 overflow-y-auto">
                {evaluation.releaseNotes}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-xs text-[var(--ink-2)] tabular-nums">
              <span dir="ltr" className="truncate max-w-full">{artifactDisplayName}</span>
              {sizeBytes > 0 ? (
                <span className="shrink-0 font-semibold text-[var(--ink)]">
                  {formatMegabytes(sizeBytes)} ميجابايت
                </span>
              ) : null}
            </div>
          </div>

          {/* Install permission prompt for Android full APK */}
          {nativeAndroid && isFullApk && needsPermission && !installDone && (
            <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] bg-[color-mix(in_srgb,var(--gold)_10%,transparent)] p-3 text-xs text-[var(--ink)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
              <div className="flex-1 leading-relaxed">
                <p className="font-semibold">إذن التثبيت المباشر مطلوب مرة واحدة</p>
                <p className="mt-0.5 text-[var(--ink-2)]">
                  اسمح للتطبيق بتثبيت التطبيقات من هذا المصدر ليتم تنزيل وتثبيت التحديثات تلقائيًا داخل التطبيق.
                </p>
              </div>
            </div>
          )}

          {/* Live download/install progress */}
          {progress && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">{progress.label}</span>
                <span className="tabular-nums text-[var(--primary)] font-semibold">
                  {Math.min(100, Math.max(0, Math.round(progress.percent)))}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)] border border-[var(--line)]">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[var(--gold)] to-[var(--primary)] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(4, progress.percent))}%` }}
                />
              </div>
            </div>
          )}

          {statusMessage && (
            <p className="mt-3 rounded-md border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] px-3 py-2 text-xs font-semibold text-[var(--ink)]">
              {statusMessage}
            </p>
          )}

          {errorText && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 text-xs text-[var(--ink)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex flex-col gap-2.5">
            {installDone ? (
              <button
                type="button"
                onClick={() => void restartInstalledApp()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--on-primary)] shadow-md transition-opacity hover:opacity-95"
              >
                <RefreshCw className="h-4 w-4" />
                <span>إعادة تشغيل التطبيق الآن</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUpdate()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--on-primary)] shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>جاري التنزيل والتجهيز...</span>
                  </>
                ) : nativeAndroid && isFullApk && needsPermission ? (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>السماح بالتثبيت المباشر</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>
                      {nativeAndroid
                        ? isFullApk
                          ? 'تنزيل وتثبيت التحديث الآن'
                          : 'تحديث وإعادة تشغيل تلقائية'
                        : isFullApk
                          ? directApkUrl
                            ? `تنزيل ${versionedApkName}`
                            : 'تحديث الحزمة غير متاح'
                          : 'تحديث التطبيق الآن'}
                    </span>
                  </>
                )}
              </button>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {directApkUrl && (isFullApk || Boolean(errorText)) ? (
                <a
                  href={directApkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{`تنزيل ${versionedApkName}`}</span>
                </a>
              ) : (
                <span />
              )}

              {!isMandatory && !busy && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="inline-flex min-h-[44px] items-center px-3 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  لاحقاً
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
