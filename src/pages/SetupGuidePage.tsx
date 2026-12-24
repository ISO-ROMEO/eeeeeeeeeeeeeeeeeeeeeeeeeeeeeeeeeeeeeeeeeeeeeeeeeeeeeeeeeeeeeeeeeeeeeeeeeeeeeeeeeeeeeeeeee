import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  GitBranch,
  KeyRound,
  Monitor,
  Rocket,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import firestoreRulesRaw from '../../firestore.rules?raw';
import storageRulesRaw from '../../storage.rules?raw';
import verifyEmailHtmlRaw from '../../public/email-templates/verify-email.html?raw';
import resetPasswordHtmlRaw from '../../public/email-templates/reset-password.html?raw';
import { ScreenHeader, Segmented, Surface } from '../design/ui';
import { useUiStore } from '../stores';

type GuideTab = 'pipeline' | 'token' | 'firebase';

const PACKAGE_ID = 'com.islamramadan.fareedhussein';
const SENDER_NAME = 'فريق دعم تطبيق القارئ فريد حسين';
const VERIFY_SUBJECT = 'تأكيد بريدك الإلكتروني — تطبيق القارئ فريد حسين';
const RESET_SUBJECT = 'تعيين أو استعادة كلمة المرور — تطبيق القارئ فريد حسين';

const AUTHORIZED_DOMAINS = [
  firebaseConfig.authDomain,
  'iso84268e-ship-it.github.io',
  'ais-dev-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app',
  'ais-pre-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app',
];

interface CopyCardProps {
  label: string;
  value: string;
  hint?: string;
  multiline?: boolean;
  copiedKey: string | null;
  id: string;
  onCopy: (id: string, text: string, label: string) => void;
}

const CopyCard: React.FC<CopyCardProps> = ({
  label,
  value,
  hint,
  multiline = false,
  copiedKey,
  id,
  onCopy,
}) => {
  const isCopied = copiedKey === id;
  return (
    <div className="azkar-card-3d rounded-2xl p-3.5 space-y-2">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[var(--ink)]">{label}</div>
          {hint && (
            <div className="text-[11px] text-[var(--ink-2)] mt-0.5 leading-snug">
              {hint}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => onCopy(id, value, label)}
          className={`min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
            isCopied ? 'btn-3d-gold' : 'btn-3d-primary'
          }`}
        >
          {isCopied ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ</span>
            </>
          )}
        </button>
      </div>
      <div
        dir="ltr"
        className={`w-full rounded-xl bg-[var(--surface-2)] border border-[var(--line)] px-3 py-2 text-[11.5px] font-mono text-[var(--ink)] text-left select-all ${
          multiline ? 'max-h-36 overflow-y-auto whitespace-pre-wrap break-all' : 'truncate'
        }`}
      >
        {multiline ? value : value}
      </div>
    </div>
  );
};

interface StepCardProps {
  step: number;
  icon: React.ReactNode;
  title: string;
  desc: string;
  badge?: string;
}

const StepCard: React.FC<StepCardProps> = ({ step, icon, title, desc, badge }) => (
  <div className="azkar-card-3d rounded-2xl p-4 flex items-start gap-3.5">
    <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-b from-[#1A8F76] to-[#084336] text-[#F6E2A5] flex items-center justify-center border border-[#F5DFA0]/55 shadow-[0_4px_0_#05261E,inset_0_1.5px_0_rgba(255,255,255,0.34)]">
      {icon}
    </div>
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-extrabold text-[var(--primary)] bg-[var(--primary-tint)] px-2 py-0.5 rounded-full">
          خطوة {step}
        </span>
        {badge && (
          <span
            dir="ltr"
            className="text-[10px] font-bold text-[var(--gold)] bg-[var(--gold)]/12 border border-[var(--gold)]/30 px-2 py-0.5 rounded-full"
          >
            {badge}
          </span>
        )}
      </div>
      <h3 className="text-sm font-extrabold text-[var(--ink)]">{title}</h3>
      <p className="text-xs text-[var(--ink-2)] leading-relaxed">{desc}</p>
    </div>
  </div>
);

export const SetupGuidePage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const [tab, setTab] = useState<GuideTab>('pipeline');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      showToast(`تم نسخ «${label}» بنجاح`, 'success');
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // Fallback textarea copy for older WebViews
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedKey(id);
        showToast(`تم نسخ «${label}» بنجاح`, 'success');
        window.setTimeout(() => {
          setCopiedKey((prev) => (prev === id ? null : prev));
        }, 2200);
      } catch {
        showToast('تعذر النسخ التلقائي على هذا الجهاز.', 'warning');
      }
    }
  };

  const projectId = firebaseConfig.projectId;
  const dbId = firebaseConfig.firestoreDatabaseId;
  const consoleBase = `https://console.firebase.google.com/project/${projectId}`;

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader title="مركز النشر والتحديثات وFirebase" backTo="/more" />

      <div className="max-w-4xl w-full mx-auto px-4 py-4 pb-12 space-y-5">
        {/* Hero 3D Banner */}
        <Surface
          variant="elevated"
          padding="lg"
          className="rounded-3xl bg-gradient-to-br from-[#14745E] via-[#0E5A4A] to-[#07392E] text-white border-2 border-[#E5BF69]/55 shadow-[0_7px_0_#04221B,0_20px_42px_rgba(7,57,46,0.34)] space-y-2.5"
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F6E2A5] bg-white/10 border border-[#F5DFA0]/35 px-3 py-1 rounded-full">
            <Rocket className="w-3.5 h-3.5" />
            <span>كل شيء جاهز للنسخ بضغطة زر — ملفات تثبيت فقط</span>
          </div>
          <h2 className="font-amiri text-2xl sm:text-3xl font-bold leading-snug">
            من لحظة الـ Push حتى ظهور صفحة التنزيل ثلاثية الأبعاد
          </h2>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-2xl">
            يُبنى التطبيق تلقائيًا كـ <strong>ملفات تثبيت أصلية فقط</strong>: أندرويد (APK)، آيفون (IPA)، ويندوز (EXE)، ماك (DMG)، ولينكس (AppImage) — وتم حذف تنزيل ملفات HTML أو ZIP العادية بالكامل.
          </p>
        </Surface>

        {/* 3D Tab Switcher */}
        <Segmented
          fullWidth
          ariaLabel="أقسام دليل النشر والإعداد"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'pipeline', label: 'رحلة النشر' },
            { value: 'token', label: 'التوكن والأسرار' },
            { value: 'firebase', label: 'إعداد Firebase' },
          ]}
        />

        {/* ==================== TAB 1: Pipeline ==================== */}
        {tab === 'pipeline' && (
          <div className="space-y-4">
            <div className="space-y-3">
              <StepCard
                step={1}
                icon={<GitBranch className="w-5 h-5" />}
                title="تعمل Push للكود ثم ترفع وسم إصدار (Tag)"
                badge="git push v1.0.2"
                desc="بمجرد رفع وسم يبدأ بحرف v (مثل v1.0.2) يبدأ سير العمل Full Multi-Platform Release تلقائيًا على GitHub Actions."
              />
              <StepCard
                step={2}
                icon={<ShieldCheck className="w-5 h-5" />}
                title="فحص المصحف والاختبارات والبناء"
                badge="verify"
                desc="يتأكد السيرفر تلقائيًا من سلامة نص المصحف ونجاح جميع الاختبارات وبناء المشروع دون أخطاء قبل إنتاج أي ملف تثبيت."
              />
              <StepCard
                step={3}
                icon={<Smartphone className="w-5 h-5" />}
                title="بناء مثبتات الهاتف بالتوازي (Android + iPhone)"
                badge=".apk · .ipa"
                desc="يبني Ubuntu ملف FareedHusseinQuran.apk للأندرويد، وفي نفس الوقت يبني macos-15 ملف FareedHusseinQuran.ipa للآيفون والآيباد."
              />
              <StepCard
                step={4}
                icon={<Monitor className="w-5 h-5" />}
                title="بناء مثبتات الكمبيوتر بالتوازي"
                badge=".exe · .dmg · .AppImage"
                desc="يبني Windows مثبت Setup.exe، ويبني macOS مثبت DMG الشامل (M1–M4 + Intel)، ويبني Linux ملف AppImage."
              />
              <StepCard
                step={5}
                icon={<Download className="w-5 h-5" />}
                title="فلتر ملفات التثبيت فقط + نشر صفحة التحميل ثلاثية الأبعاد"
                badge="Installers Only"
                desc="يمسح السيرفر أي ملفات HTML أو ZIP أو JSON قديمة، ويرفع فقط ملفات التثبيت الخمسة إلى GitHub Releases ثم يحدّث صفحة download.html ثلاثية الأبعاد تلقائيًا في PUBLIC_RELEASES_REPO."
              />
            </div>

            <Surface variant="elevated" padding="md" className="rounded-3xl space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--primary)]">
                <Terminal className="w-4 h-4" />
                <span>أوامر Git جاهزة للنسخ لإطلاق إصدار جديد</span>
              </div>
              <CopyCard
                id="git-push-main"
                label="رفع التعديلات إلى فرع main"
                value={`git add .\ngit commit -m "chore: update installers and 3D release hub"\ngit push origin main`}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="git-tag-release"
                label="إطلاق إصدار جديد يبني جميع ملفات التثبيت (بما فيها iOS IPA)"
                hint="غيّر الرقم 1.0.2 لرقم الإصدار الجديد في كل تحديث"
                value={`git tag v1.0.2\ngit push origin v1.0.2`}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="git-retag"
                label="إعادة تشغيل نفس وسم الإصدار بعد تعديل"
                value={`git tag -fa v1.0.2 -m "release v1.0.2"\ngit push origin v1.0.2 --force`}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </Surface>

            {/* Installer Summary Badges */}
            <Surface variant="default" padding="md" className="rounded-3xl space-y-3">
              <h3 className="text-sm font-extrabold text-[var(--ink)]">
                الملفات التي تظهر فقط في صفحة التنزيل النهائية:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-bold">
                {[
                  { os: 'Android', file: 'FareedHusseinQuran.apk' },
                  { os: 'iPhone / iPad (iOS)', file: 'FareedHusseinQuran.ipa' },
                  { os: 'Windows 10/11', file: 'FareedHusseinQuran-Setup.exe' },
                  { os: 'macOS (Universal)', file: 'FareedHusseinQuran.dmg' },
                  { os: 'Linux', file: 'FareedHusseinQuran.AppImage' },
                ].map((item) => (
                  <div
                    key={item.file}
                    className="rounded-xl bg-[var(--primary-tint)] border border-[var(--primary)]/25 px-3 py-2.5 flex flex-col gap-0.5"
                  >
                    <span className="text-[var(--primary)]">{item.os}</span>
                    <span dir="ltr" className="font-mono text-[11px] text-[var(--ink)]">
                      {item.file}
                    </span>
                  </div>
                ))}
              </div>
            </Surface>
          </div>
        )}

        {/* ==================== TAB 2: Token & Secrets ==================== */}
        {tab === 'token' && (
          <div className="space-y-4">
            <Surface variant="elevated" padding="md" className="rounded-3xl space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--primary)]">
                <KeyRound className="w-4 h-4" />
                <span>خطوات عمل توكن النشر العام (PUBLIC_RELEASES_TOKEN)</span>
              </div>
              <ol className="text-xs text-[var(--ink-2)] space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  افتح رابط إعداد التوكن في GitHub: <strong className="text-[var(--ink)]">Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong> ثم اضغط <strong className="text-[var(--ink)]">Generate new token</strong>.
                </li>
                <li>
                  تحت <strong className="text-[var(--ink)]">Repository access</strong> اختر <strong className="text-[var(--ink)]">Only select repositories</strong> ثم اختر مستودع التنزيل العام فقط.
                </li>
                <li>
                  تحت <strong className="text-[var(--ink)]">Repository permissions</strong> فعّل صلاحية <strong className="text-[var(--ink)]">Contents: Read and write</strong> فقط.
                </li>
                <li>
                  اضغط <strong className="text-[var(--ink)]">Generate token</strong> وانسخ التوكن (يبدأ بـ <code dir="ltr">github_pat_</code>)، ثم ادخل مستودع التطبيق → <strong className="text-[var(--ink)]">Settings → Secrets and variables → Actions</strong> وأضف الأسرار أدناه:
                </li>
              </ol>

              <a
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-gold min-h-[42px] w-full rounded-xl text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>فتح صفحة إنشاء التوكن على GitHub</span>
              </a>
            </Surface>

            <div className="space-y-2.5">
              <CopyCard
                id="sec-token-name"
                label="اسم سر التوكن (GitHub Secret Name)"
                hint="ضع بداخله التوكن الذي أنشأته (github_pat_...)"
                value="PUBLIC_RELEASES_TOKEN"
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="sec-repo-name"
                label="اسم سر مستودع التحميل العام (GitHub Secret Name)"
                hint="ضع بداخله اسم المستودع العام بصيغة username/repo"
                value="PUBLIC_RELEASES_REPO"
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="sec-repo-example"
                label="المستودع العام الافتراضي الحالي"
                value="iso84268e-ship-it/T6ff5v5f6gb6hn7h6hnf5v3dd3ws3d5gyuhf5d4f6dts3s4s4s4s4drdtftbyubun7hf55d"
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="sec-google-services"
                label="اسم سر ملف Firebase للأندرويد"
                hint="الصق محتوى ملف google-services.json بالكامل"
                value="GOOGLE_SERVICES_JSON"
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="sec-ios-plist"
                label="اسم سر ملف Firebase للآيفون (iOS IPA)"
                hint="الصق ناتج تحويل GoogleService-Info.plist إلى Base64"
                value="GOOGLE_SERVICE_INFO_PLIST_BASE64"
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="sec-keystore"
                label="أسماء أسرار توقيع الأندرويد (للتحديث فوق النسخة السابقة بدون حذف)"
                value={`ANDROID_KEYSTORE_BASE64\nANDROID_KEYSTORE_PASSWORD\nANDROID_KEY_ALIAS\nANDROID_KEY_PASSWORD`}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="cmd-b64-win"
                label="أمر Windows PowerShell لتحويل ملف إلى Base64"
                hint="يستبدل المسار بمسار ملف keystore أو GoogleService-Info.plist"
                value={`[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\\path\\to\\file")) | Set-Clipboard`}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="cmd-b64-mac"
                label="أمر macOS / Linux لتحويل ملف إلى Base64"
                value={`base64 -w 0 GoogleService-Info.plist | pbcopy`}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </div>
          </div>
        )}

        {/* ==================== TAB 3: Firebase Setup ==================== */}
        {tab === 'firebase' && (
          <div className="space-y-4">
            <Surface variant="elevated" padding="md" className="rounded-3xl space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--primary)]">
                <Flame className="w-4 h-4 text-[var(--gold)]" />
                <span>روابط مباشرة إلى لوحة Firebase Console لمشروعك</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { label: 'طرق تسجيل الدخول (Providers)', href: `${consoleBase}/authentication/providers` },
                  { label: 'النطاقات المسموحة (Domains)', href: `${consoleBase}/authentication/settings` },
                  { label: 'قوالب البريد (Email Templates)', href: `${consoleBase}/authentication/emails` },
                  { label: 'قواعد Firestore Database', href: `${consoleBase}/firestore/databases/${dbId}/rules` },
                  { label: 'قواعد Storage Rules', href: `${consoleBase}/storage/rules` },
                  { label: 'إعدادات المشروع وSHA', href: `${consoleBase}/settings/general` },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 text-[var(--ink)]"
                  >
                    <span className="truncate">{link.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                  </a>
                ))}
              </div>
            </Surface>

            <div className="space-y-2.5">
              <CopyCard
                id="fb-project-id"
                label="Firebase Project ID"
                value={projectId}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-db-id"
                label="Firestore Database ID"
                hint="تأكد من اختيار هذه القاعدة عند مراجعة القواعد أو نشرها"
                value={dbId}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-package-id"
                label="اسم الحزمة / Bundle ID (Android & iOS)"
                value={PACKAGE_ID}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-storage-bucket"
                label="Storage Bucket"
                value={firebaseConfig.storageBucket}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-sha-cmd"
                label="أمر استخراج بصمات SHA-1 و SHA-256 من Keystore"
                value={`keytool -list -v -keystore release.keystore -alias upload`}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </div>

            <Surface variant="default" padding="md" className="rounded-3xl space-y-2.5">
              <h3 className="text-sm font-extrabold text-[var(--ink)]">
                النطاقات المسموحة (Authentication → Settings → Authorized domains)
              </h3>
              {AUTHORIZED_DOMAINS.map((domain, idx) => (
                <CopyCard
                  key={domain}
                  id={`fb-domain-${idx}`}
                  label={`نطاق مسموح ${idx + 1}`}
                  value={domain}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              ))}
            </Surface>

            <div className="space-y-2.5">
              <CopyCard
                id="fb-firestore-rules"
                label="قواعد Firestore الكاملة (firestore.rules)"
                hint="انسخها والصقها داخل Firestore Database → Rules ثم اضغط Publish"
                value={firestoreRulesRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-storage-rules"
                label="قواعد Storage الكاملة (storage.rules)"
                hint="انسخها والصقها داخل Storage → Rules ثم اضغط Publish"
                value={storageRulesRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </div>

            <Surface variant="default" padding="md" className="rounded-3xl space-y-2.5">
              <h3 className="text-sm font-extrabold text-[var(--ink)]">
                تخصيص رسائل البريد في Firebase (Email Templates)
              </h3>
              <CopyCard
                id="fb-sender-name"
                label="اسم المرسل (Sender name)"
                value={SENDER_NAME}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-verify-subject"
                label="عنوان رسالة تأكيد البريد"
                value={VERIFY_SUBJECT}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-verify-html"
                label="قالب HTML لتأكيد البريد"
                value={verifyEmailHtmlRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-reset-subject"
                label="عنوان رسالة استعادة كلمة المرور"
                value={RESET_SUBJECT}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyCard
                id="fb-reset-html"
                label="قالب HTML لاستعادة كلمة المرور"
                value={resetPasswordHtmlRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </Surface>
          </div>
        )}
      </div>
    </div>
  );
};
