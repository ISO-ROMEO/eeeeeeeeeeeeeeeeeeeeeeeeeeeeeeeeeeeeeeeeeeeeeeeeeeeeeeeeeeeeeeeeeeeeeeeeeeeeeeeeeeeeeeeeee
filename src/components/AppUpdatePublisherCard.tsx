import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, CloudUpload, Loader2 } from 'lucide-react';
import {
  APP_VERSION_CODE_BASELINE,
  APP_VERSION_NAME,
  fetchFirebaseAppUpdateConfig,
  saveFirebaseAppUpdateConfig,
} from '../services/appUpdateChecker';
import { toArabicDigits } from '../utils/arabicNumbers';
import { Button, Surface, Switch } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

interface AppUpdatePublisherCardProps {
  actorUid: string;
}

export const AppUpdatePublisherCard: React.FC<AppUpdatePublisherCardProps> = ({
  actorUid,
}) => {
  const showToast = useUiStore((s) => s.showToast);
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [versionCode, setVersionCode] = useState<string>(String(APP_VERSION_CODE_BASELINE + 1));
  const [versionName, setVersionName] = useState<string>('1.3.2');
  const [releaseNotes, setReleaseNotes] = useState<string>('');
  const [deltaUrl, setDeltaUrl] = useState<string>('');
  const [fullApkUrl, setFullApkUrl] = useState<string>('');
  const [mandatory, setMandatory] = useState(false);
  const [publishedAt, setPublishedAt] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const existing = await fetchFirebaseAppUpdateConfig();
        if (!alive || !existing) return;
        setVersionCode(String(existing.versionCode));
        setVersionName(existing.versionName);
        setReleaseNotes(existing.releaseNotes || '');
        setDeltaUrl(existing.deltaUrl || '');
        setFullApkUrl(existing.fullApkUrl || '');
        setMandatory(Boolean(existing.mandatory));
        setPublishedAt(existing.updatedAt || null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handlePublish = async () => {
    const parsedCode = Math.round(Number(versionCode));
    if (!Number.isFinite(parsedCode) || parsedCode < 1 || parsedCode > 9999999) {
      showToast('أدخل رقم بناء صحيح (مثل 1302).', 'warning');
      return;
    }
    if (!versionName.trim()) {
      showToast('أدخل اسم الإصدار (مثل 1.3.2).', 'warning');
      return;
    }
    if (deltaUrl.trim() && !/^https:\/\//i.test(deltaUrl.trim())) {
      showToast('رابط التحديث الخفيف يجب أن يبدأ بـ https://', 'warning');
      return;
    }
    if (fullApkUrl.trim() && !/^https:\/\//i.test(fullApkUrl.trim())) {
      showToast('رابط الحزمة الكاملة يجب أن يبدأ بـ https://', 'warning');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveFirebaseAppUpdateConfig(
        {
          versionCode: parsedCode,
          versionName: versionName.trim(),
          minNativeVersionCode: APP_VERSION_CODE_BASELINE,
          deltaUrl: deltaUrl.trim(),
          deltaSha256: '',
          deltaBytes: 0,
          fullApkUrl: fullApkUrl.trim(),
          fullApkBytes: 0,
          releaseNotes: releaseNotes.trim(),
          mandatory,
        },
        actorUid
      );
      setPublishedAt(saved.updatedAt);
      showToast(
        `تم نشر الإصدار ${saved.versionName} عبر Firebase — سيصل إشعار للمستخدمين تلقائيًا.`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذّر حفظ التحديث في Firebase.';
      showToast(msg, 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Surface variant="elevated" padding="lg" className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-amiri text-lg font-semibold text-[var(--primary)] flex items-center gap-2">
            <CloudUpload className="w-5 h-5 shrink-0" />
            <span>نشر تحديث جديد عبر Firebase</span>
          </h3>
          <p className="text-xs text-[var(--ink-2)] leading-relaxed mt-1">
            عند رفع رقم البناء فوق الإصدار الحالي ({toArabicDigits(APP_VERSION_NAME, digitsMode)} ·{' '}
            {toArabicDigits(APP_VERSION_CODE_BASELINE, digitsMode)})، يتحقق التطبيق تلقائيًا ويرسل إشعارًا للمستخدمين فور فتحه.
          </p>
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)] shrink-0 mt-1" />}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            اسم الإصدار
          </label>
          <input
            type="text"
            dir="ltr"
            value={versionName}
            onChange={(e) => setVersionName(e.target.value)}
            placeholder="1.3.2"
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-start"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            رقم البناء (versionCode)
          </label>
          <input
            type="number"
            dir="ltr"
            min={1}
            max={9999999}
            value={versionCode}
            onChange={(e) => setVersionCode(e.target.value)}
            placeholder="1302"
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm tabular-nums text-start"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
          ملاحظات التحديث (تظهر للمستخدم في الإشعار والإعدادات)
        </label>
        <textarea
          rows={3}
          value={releaseNotes}
          onChange={(e) => setReleaseNotes(e.target.value)}
          placeholder="تحسينات في الأداء وإضافة مقاطع جديدة..."
          className="w-full p-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm leading-relaxed"
        />
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            رابط التحديث الخفيف (اختياري — HTTPS)
          </label>
          <input
            type="url"
            dir="ltr"
            value={deltaUrl}
            onChange={(e) => setDeltaUrl(e.target.value)}
            placeholder="https://github.com/.../FareedHusseinQuran-delta-web.zip"
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-start"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            رابط ملف APK الكامل (اختياري — HTTPS)
          </label>
          <input
            type="url"
            dir="ltr"
            value={fullApkUrl}
            onChange={(e) => setFullApkUrl(e.target.value)}
            placeholder="https://github.com/.../FareedHusseinQuran.apk"
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-start"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>تحديث مهم (تأكيد فوري للمستخدمين)</span>
          </p>
          <p className="text-xs text-[var(--ink-2)]">
            يميز الإشعار باعتباره تحديثًا مهمًا للتطبيق.
          </p>
        </div>
        <Switch
          checked={mandatory}
          onChange={setMandatory}
          ariaLabel="تحديث مهم"
        />
      </div>

      {publishedAt && (
        <p className="text-xs text-[var(--primary)] flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            آخر نشر على Firebase:{' '}
            {new Date(publishedAt).toLocaleString('ar-EG', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </span>
        </p>
      )}

      <Button
        variant="primary"
        fullWidth
        loading={saving}
        onClick={() => void handlePublish()}
      >
        حفظ ونشر إشعار التحديث على Firebase
      </Button>
    </Surface>
  );
};
