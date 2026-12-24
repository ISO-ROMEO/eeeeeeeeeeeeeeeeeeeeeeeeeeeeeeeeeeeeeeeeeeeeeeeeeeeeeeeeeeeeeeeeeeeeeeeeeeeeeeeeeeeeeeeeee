import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  GitBranch,
  Globe,
  KeyRound,
  Monitor,
  Rocket,
  Share2,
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
import { usePlayerStore, useUiStore } from '../stores';
import { shareAppDownloadLink } from '../utils/shareApp';

type GuideTab = 'firebase' | 'pipeline' | 'token';

const PRIVATE_REPO =
  'ISO-ROMEO/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const PRIVATE_REPO_URL = `https://github.com/${PRIVATE_REPO}`;
const PRIVATE_SECRETS_URL = `${PRIVATE_REPO_URL}/settings/secrets/actions`;

const PUBLIC_REPO = 'ISO-ROMEO/FARIED-DOWNLOADER-APP';
const PUBLIC_REPO_URL = `https://github.com/${PUBLIC_REPO}`;
const PUBLIC_PAGES_URL = `${PUBLIC_REPO_URL}/settings/pages`;
const DOWNLOAD_PAGE_URL = 'https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/';

const PACKAGE_ID = 'com.isoromeo.faridhussain.reader';
const SENDER_NAME = 'فريق دعم تطبيق القارئ فريد حسين';
const VERIFY_SUBJECT = 'تأكيد بريدك الإلكتروني — تطبيق القارئ فريد حسين';
const RESET_SUBJECT = 'تعيين أو استعادة كلمة المرور — تطبيق القارئ فريد حسين';

const FB_BASE = `https://console.firebase.google.com/project/${firebaseConfig.projectId}`;
const FB_PROVIDERS_URL = `${FB_BASE}/authentication/providers`;
const FB_AUTH_SETTINGS_URL = `${FB_BASE}/authentication/settings`;
const FB_EMAILS_URL = `${FB_BASE}/authentication/emails`;
const FB_GENERAL_URL = `${FB_BASE}/settings/general/ios:${PACKAGE_ID}`;
const FB_FIRESTORE_RULES_URL = `${FB_BASE}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/security/rules`;
const FB_STORAGE_RULES_URL = `${FB_BASE}/storage/rules`;

const CURRENT_HOST =
  typeof window !== 'undefined' && window.location?.hostname
    ? window.location.hostname.toLowerCase()
    : '';

const AUTHORIZED_DOMAINS = Array.from(
  new Set(
    [
      firebaseConfig.authDomain,
      'iso-romeo.github.io',
      CURRENT_HOST && CURRENT_HOST !== 'localhost' && CURRENT_HOST !== '127.0.0.1'
        ? CURRENT_HOST
        : '',
      'ais-dev-jk6y3a57rmixl6uznapvdy-765377571859.europe-west1.run.app',
      'ais-pre-jk6y3a57rmixl6uznapvdy-765377571859.europe-west1.run.app',
    ].filter(Boolean)
  )
);

const GIT_PUSH_PRIVATE_CMD = `git remote set-url origin ${PRIVATE_REPO_URL}.git
git add .
git commit -m "Connect Firebase ${firebaseConfig.projectId} & Release v1.0.2"
git push -u origin main`;

const GIT_TAG_CMD = `git tag v1.0.2
git push origin v1.0.2`;

const KEYTOOL_SHA_CMD = `keytool -list -v -keystore android/app/release.keystore -alias YOUR_ALIAS`;

const ANDROID_KEYSTORE_BASE64_WINDOWS_CMD = `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore")) | Set-Clipboard`;
const ANDROID_KEYSTORE_BASE64_MAC_CMD = `base64 -i release.keystore | pbcopy`;

interface CopyCardProps {
  label: string;
  value: string;
  hint?: string;
  multiline?: boolean;
  copiedKey: string | null;
  id: string;
  onCopy: (id: string, text: string, label: string) => void;
  actionHref?: string;
  actionLabel?: string;
}

const CopyCard: React.FC<CopyCardProps> = ({
  label,
  value,
  hint,
  multiline = false,
  copiedKey,
  id,
  onCopy,
  actionHref,
  actionLabel = 'افتح للصق',
}) => {
  const isCopied = copiedKey === id;
  return (
    <div className="azkar-card-3d rounded-2xl p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-extrabold text-[var(--ink)]">{label}</div>
          {hint && (
            <div className="text-[11px] text-[var(--ink-2)] mt-0.5 leading-snug">
              {hint}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {actionHref && (
            <a
              href={actionHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-secondary min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{actionLabel}</span>
            </a>
          )}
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
      </div>
      <div
        dir="ltr"
        className={`w-full rounded-xl bg-[var(--surface-2)] border border-[var(--line)] px-3 py-2 text-[11.5px] font-mono text-[var(--ink)] text-left select-all ${
          multiline
            ? 'max-h-40 overflow-y-auto whitespace-pre-wrap break-all'
            : 'truncate'
        }`}
      >
        {value}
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
            className="text-[10px] font-bold text-[#3E2C0A] bg-[#F4D98D]/60 px-2 py-0.5 rounded-full"
          >
            {badge}
          </span>
        )}
      </div>
      <div className="text-sm font-extrabold text-[var(--ink)]">{title}</div>
      <p className="text-xs text-[var(--ink-2)] leading-relaxed">{desc}</p>
    </div>
  </div>
);

export const SetupGuidePage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const [tab, setTab] = useState<GuideTab>('firebase');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        showToast('تعذر النسخ التلقائي — اضغط مطولًا للنسخ', 'warning');
        document.body.removeChild(textarea);
        return;
      }
      document.body.removeChild(textarea);
    }
    setCopiedKey(id);
    showToast(`تم نسخ: ${label}`, 'success');
    window.setTimeout(() => {
      setCopiedKey((current) => (current === id ? null : current));
    }, 2200);
  };

  return (
    <div className="max-w-3xl w-full min-w-0 mx-auto px-4 sm:px-6 pt-safe-page pb-12 space-y-5">
      <div className="space-y-1">
        <ScreenHeader title="مركز النشر والتحديثات" backTo="/more" />
        <p className="text-xs text-[var(--ink-2)] px-1">
          روابط مباشرة لمشروعك <strong dir="ltr">{firebaseConfig.projectId}</strong> — اضغط «نسخ» ثم «افتح للصق» بدون أي تأخير
        </p>
      </div>

      <Surface variant="elevated" padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold text-[var(--ink)]">
              تم ربط التطبيق بمشروعك الجديد بنجاح
            </div>
            <div className="text-[11px] text-[var(--ink-2)]">
              المشروع <code dir="ltr">{firebaseConfig.projectId}</code> مربوط الآن، وتم نشر قواعد Firestore تلقائيًا.
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const outcome = await shareAppDownloadLink(makerConfig);
                if (outcome === 'copied') {
                  showToast('تم نسخ رابط المشاركة', 'success');
                } else if (outcome === 'shared') {
                  showToast('تم فتح نافذة المشاركة', 'success');
                }
              }}
              className="btn-3d-gold min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة رابط التنزيل</span>
            </button>
            <a
              href={DOWNLOAD_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-secondary min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>صفحة التنزيل</span>
            </a>
          </div>
        </div>
        <CopyCard
          id="final-download-url"
          label="رابط صفحة تنزيل التطبيق الرسمية (GitHub Pages)"
          value={DOWNLOAD_PAGE_URL}
          copiedKey={copiedKey}
          onCopy={handleCopy}
          actionHref={PUBLIC_PAGES_URL}
          actionLabel="إعداد Pages"
        />
      </Surface>

      <Segmented
        value={tab}
        onChange={(v) => setTab(v as GuideTab)}
        fullWidth
        options={[
          { value: 'firebase', label: 'روابط Firebase للصق' },
          { value: 'token', label: 'التوكن والأسرار' },
          { value: 'pipeline', label: 'الرفع والنشر' },
        ]}
      />

      {tab === 'firebase' && (
        <div className="space-y-4">
          <Surface variant="elevated" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
              <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
              <span>افتح كل صفحة مباشرة والصق بدون بحث</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={FB_PROVIDERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-primary min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-between gap-2"
              >
                <span>1) تفعيل Google و Email</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={FB_AUTH_SETTINGS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-between gap-2"
              >
                <span>2) النطاقات المعتمدة (Domains)</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={FB_EMAILS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-gold min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-between gap-2"
              >
                <span>3) قوالب رسائل الإيميل</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={FB_STORAGE_RULES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-between gap-2"
              >
                <span>4) قواعد Storage</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={FB_GENERAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-between gap-2"
              >
                <span>5) إضافة Android و iOS</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={FB_FIRESTORE_RULES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-between gap-2"
              >
                <span>6) قواعد Firestore (منشورة ✓)</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </Surface>

          <Surface variant="elevated" padding="md" className="space-y-3">
            <div className="text-sm font-extrabold text-[var(--ink)]">
              أولًا: النطاقات المعتمدة (انسخ والصق في Authorized domains)
            </div>
            <div className="space-y-2">
              {AUTHORIZED_DOMAINS.map((domain, idx) => (
                <CopyCard
                  key={domain}
                  id={`domain-${idx}`}
                  label={
                    domain === 'iso-romeo.github.io'
                      ? 'نطاق صفحة تنزيل التطبيق (GitHub Pages)'
                      : domain === firebaseConfig.authDomain
                      ? 'نطاق مصادقة Firebase للمشروع'
                      : 'نطاق بيئة AI Studio'
                  }
                  value={domain}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                  actionHref={FB_AUTH_SETTINGS_URL}
                />
              ))}
            </div>
          </Surface>

          <Surface variant="elevated" padding="md" className="space-y-3">
            <div className="text-sm font-extrabold text-[var(--ink)]">
              ثانيًا: قوالب رسائل الإيميل (اضغط «نسخ» ثم «افتح للصق» → Templates)
            </div>
            <div className="space-y-2.5">
              <CopyCard
                id="email-sender"
                label="اسم مُرسِل رسائل Firebase (Sender name)"
                value={SENDER_NAME}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                actionHref={FB_EMAILS_URL}
              />
              <CopyCard
                id="verify-subject"
                label="عنوان رسالة تأكيد البريد (Email address verification)"
                value={VERIFY_SUBJECT}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                actionHref={FB_EMAILS_URL}
              />
              <CopyCard
                id="verify-html"
                label="قالب HTML لتأكيد البريد الإلكتروني"
                hint="اضغط «نسخ» ثم الصق في خانة الرسالة واحفظ"
                value={verifyEmailHtmlRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
                actionHref={FB_EMAILS_URL}
              />
              <CopyCard
                id="reset-subject"
                label="عنوان رسالة استعادة كلمة المرور (Password reset)"
                value={RESET_SUBJECT}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                actionHref={FB_EMAILS_URL}
              />
              <CopyCard
                id="reset-html"
                label="قالب HTML لاستعادة كلمة المرور"
                hint="اضغط «نسخ» ثم الصق في خانة الرسالة واحفظ"
                value={resetPasswordHtmlRaw}
                multiline
                copiedKey={copiedKey}
                onCopy={handleCopy}
                actionHref={FB_EMAILS_URL}
              />
            </div>
          </Surface>

          <div className="space-y-3">
            <CopyCard
              id="storage-rules"
              label="قواعد Storage (مضبوطة تلقائيًا على مشروعك الجديد)"
              hint="اضغط «نسخ» ← «افتح للصق» ← احذف القديم والصق ← اضغط Publish"
              value={storageRulesRaw}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={FB_STORAGE_RULES_URL}
            />
            <CopyCard
              id="firestore-rules"
              label="قواعد Firestore (تم نشرها تلقائيًا على مشروعك ✓)"
              hint="للنسخ الاحتياطي أو المراجعة فقط — افتح القواعد للتحقق"
              value={firestoreRulesRaw}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={FB_FIRESTORE_RULES_URL}
              actionLabel="مراجعة"
            />
            <CopyCard
              id="fb-package-id"
              label="اسم الحزمة (Android Package / iOS Bundle ID)"
              hint="انسخه عند إضافة تطبيق Android و iOS داخل Project Settings"
              value={PACKAGE_ID}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={FB_GENERAL_URL}
              actionLabel="إضافة تطبيق"
            />
            <CopyCard
              id="fb-keytool"
              label="أمر استخراج بصمتي SHA-1 و SHA-256 لأندرويد"
              hint="أضف البصمتين في إعدادات تطبيق Android لتعمل نافذة حسابات Google"
              value={KEYTOOL_SHA_CMD}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={FB_GENERAL_URL}
              actionLabel="فتح الإعدادات"
            />
            <CopyCard
              id="fb-project-id"
              label="معرّف مشروع Firebase (Project ID)"
              value={firebaseConfig.projectId}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={FB_GENERAL_URL}
              actionLabel="الإعدادات"
            />
            <CopyCard
              id="fb-db-id"
              label="معرّف قاعدة البيانات (Firestore Database ID)"
              value={firebaseConfig.firestoreDatabaseId}
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
            <CopyCard
              id="fb-bucket"
              label="حزمة التخزين (Storage Bucket)"
              value={firebaseConfig.storageBucket}
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          </div>
        </div>
      )}

      {tab === 'token' && (
        <div className="space-y-4">
          <Surface variant="elevated" padding="md" className="space-y-3">
            <div className="text-sm font-extrabold text-[var(--ink)]">
              إنشاء التوكن (Fine-grained Personal Access Token)
            </div>
            <ol className="list-decimal list-inside text-xs text-[var(--ink-2)] leading-relaxed space-y-1.5">
              <li>افتح صفحة إنشاء التوكن في GitHub من الزر بالأسفل.</li>
              <li>تحت <strong>Repository access</strong> اختر <strong>Only select repositories</strong> وحدّد <strong>FARIED-DOWNLOADER-APP</strong> فقط.</li>
              <li>تحت <strong>Permissions → Repository permissions</strong> فعّل <strong>Contents: Read and write</strong>.</li>
              <li>اضغط <strong>Generate token</strong> وانسخه مباشرة (يبدأ بـ <code dir="ltr">github_pat_</code>).</li>
              <li>اضغط «افتح للصق» في كل سر بالأسفل وأضفه داخل المستودع الخاص.</li>
            </ol>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-gold min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4" />
                <span>إنشاء التوكن على GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={PRIVATE_SECRETS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-primary min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Rocket className="w-4 h-4" />
                <span>فتح أسرار المستودع الخاص</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </Surface>

          <div className="space-y-3">
            <Surface variant="inset" padding="sm" className="text-xs text-[var(--ink-2)] leading-relaxed">
              <strong>مطلوب سر واحد فقط في GitHub:</strong> <code dir="ltr">PUBLIC_RELEASES_TOKEN</code>.  
              تم دمج اسم مستودع التنزيل العام (<strong dir="ltr">{PUBLIC_REPO}</strong>) وملفَّي Firebase للأندرويد (<code dir="ltr">native-config/google-services.json</code>) والآيفون (<code dir="ltr">native-config/GoogleService-Info.plist</code>) تلقائيًا داخل المشروع الخاص.
            </Surface>
            <CopyCard
              id="secret-pub-token"
              label="السر الوحيد المطلوب: توكن النشر للمستودع العام"
              hint="قيمته هي التوكن الذي أنشأته للتو (github_pat_...) — الصقه في Actions Secrets"
              value="PUBLIC_RELEASES_TOKEN"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={PRIVATE_SECRETS_URL}
            />
            <CopyCard
              id="secret-keystore-b64"
              label="اختياري لاحقًا: أسرار توقيع الأندرويد الرسمية (Release Keystore)"
              hint="للتحديث فوق النسخة السابقة بدون حذفها فقط — ليس مطلوبًا لأول تشغيل"
              value={`ANDROID_KEYSTORE_BASE64\nANDROID_KEYSTORE_PASSWORD\nANDROID_KEY_ALIAS\nANDROID_KEY_PASSWORD`}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={PRIVATE_SECRETS_URL}
            />
            <CopyCard
              id="ks-b64-win"
              label="أمر تشفير keystore إلى Base64 (Windows PowerShell)"
              value={ANDROID_KEYSTORE_BASE64_WINDOWS_CMD}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
            <CopyCard
              id="ks-b64-mac"
              label="أمر تشفير keystore إلى Base64 (macOS / Linux)"
              value={ANDROID_KEYSTORE_BASE64_MAC_CMD}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          </div>
        </div>
      )}

      {tab === 'pipeline' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <StepCard
              step={1}
              icon={<Flame className="w-5 h-5" />}
              title="ربط المشروع ونشر قواعد Firestore (مكتمل ✓)"
              desc={`تم ربط التطبيق بالمشروع ${firebaseConfig.projectId} ونشر قواعد Firestore تلقائيًا. أكمل فقط تفعيل Google/Email ولصق القوالب وقواعد Storage من تبويب «روابط Firebase للصق».`}
              badge={firebaseConfig.projectId}
            />
            <StepCard
              step={2}
              icon={<Smartphone className="w-5 h-5" />}
              title="إضافة تطبيق Android (و iOS) داخل Firebase"
              desc="في Project Settings أضف تطبيق Android بمعرّف com.isoromeo.faridhussain.reader مع SHA-1 و SHA-256، وحمّل ملف google-services.json."
              badge={PACKAGE_ID}
            />
            <StepCard
              step={3}
              icon={<KeyRound className="w-5 h-5" />}
              title="إنشاء التوكن وإضافة الأسرار في المستودع الخاص"
              desc="من تبويب «التوكن والأسرار» أنشئ Fine-grained Token لمستودع FARIED-DOWNLOADER-APP وأضف الأسرار في المستودع الخاص."
              badge="Secrets"
            />
            <StepCard
              step={4}
              icon={<GitBranch className="w-5 h-5" />}
              title="رفع الكود (Push) وإطلاق وسم الإصدار (Tag)"
              desc="ارفع المشروع إلى المستودع الخاص على فرع main، ثم ارفع الوسم v1.0.2. يبدأ سير العمل Full Multi-Platform Release تلقائيًا."
              badge="v1.0.2"
            />
            <StepCard
              step={5}
              icon={<Monitor className="w-5 h-5" />}
              title="بناء ملفات التثبيت فقط"
              desc="يبني GitHub Actions ملفات التثبيت الأصلية فقط: Android (.apk)، iPhone (.ipa)، Windows (.exe)، macOS (.dmg)، و Linux (.AppImage) بدون أي ملفات HTML أو ZIP."
              badge="Installers Only"
            />
            <StepCard
              step={6}
              icon={<Globe className="w-5 h-5" />}
              title="ظهور صفحة التحميل ثلاثية الأبعاد للجميع"
              desc="ينقل السير العمل ملفات التثبيت وصفحة التنزيل تلقائيًا إلى المستودع العام FARIED-DOWNLOADER-APP لتعمل على رابط GitHub Pages النهائي فورًا."
              badge="GitHub Pages"
            />
          </div>

          <Surface variant="elevated" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
              <Terminal className="w-4 h-4 text-[var(--primary)]" />
              <span>روابط المستودعات وأوامر الرفع الجاهزة للنسخ</span>
            </div>
            <CopyCard
              id="private-repo-url"
              label="رابط المستودع الخاص بالكود"
              value={PRIVATE_REPO_URL}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={PRIVATE_REPO_URL}
              actionLabel="فتح المستودع"
            />
            <CopyCard
              id="public-repo-url"
              label="رابط مستودع التنزيل العام"
              value={PUBLIC_REPO_URL}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              actionHref={PUBLIC_REPO_URL}
              actionLabel="فتح المستودع"
            />
            <CopyCard
              id="git-push-cmd"
              label="1) أوامر ربط ورفع الكود للمستودع الخاص"
              hint="ارفع التعديلات إلى فرع main أولًا"
              value={GIT_PUSH_PRIVATE_CMD}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
            <CopyCard
              id="git-tag-cmd"
              label="2) أوامر إطلاق الإصدار وبناء ملفات التثبيت"
              hint="غيّر رقم الإصدار عند كل تحديث جديد"
              value={GIT_TAG_CMD}
              multiline
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={PUBLIC_PAGES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-primary min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>تفعيل GitHub Pages للمستودع العام</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={PRIVATE_SECRETS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-3d-secondary min-h-[40px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4" />
                <span>فتح أسرار المستودع الخاص</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </Surface>
        </div>
      )}
    </div>
  );
};
