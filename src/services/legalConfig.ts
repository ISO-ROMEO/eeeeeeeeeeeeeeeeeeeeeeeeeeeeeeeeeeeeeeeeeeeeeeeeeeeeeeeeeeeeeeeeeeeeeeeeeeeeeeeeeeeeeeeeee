import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import type { LegalConfig, LegalFontId } from '../types';
import {
  OperationType,
  appendAuditLog,
  db,
  handleFirestoreError,
} from './firebase';

export const LEGAL_DOC_PATH = 'appConfig/legal';
const LEGAL_CACHE_KEY = 'fareed_legal_config_cache_v1';

export const LEGAL_MAX_LIMITS = {
  title: 120,
  subtitle: 240,
  body: 25000,
  contactEmail: 200,
  effectiveDateLabel: 80,
  fontScaleMin: 0.85,
  fontScaleMax: 1.45,
} as const;

export interface LegalFontOption {
  id: LegalFontId;
  label: string;
  subtitle: string;
  cssFamily: string;
  sample: string;
}

export const LEGAL_FONT_OPTIONS: ReadonlyArray<LegalFontOption> = [
  {
    id: 'amiri',
    label: 'أميري (نسخ تراثي)',
    subtitle: 'وقار المخطوطات الكلاسيكية والقراءة المريحة',
    cssFamily: '"Amiri", Georgia, serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
  {
    id: 'ibm_plex',
    label: 'آي بي إم بلكس',
    subtitle: 'عصري دقيق وواضح للشاشات والبنود الطويلة',
    cssFamily: '"IBM Plex Sans Arabic", -apple-system, sans-serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
  {
    id: 'amiri_quran',
    label: 'أميري قرآني',
    subtitle: 'روح مصحفية هادئة وتشكيل واضح ومهيب',
    cssFamily: '"Amiri Quran", "Amiri", serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
  {
    id: 'aref_ruqaa',
    label: 'عارف رقعة',
    subtitle: 'طابع فني يدوي يشبه الخط الديواني والرقعة',
    cssFamily: '"Aref Ruqaa", "Amiri", serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
  {
    id: 'reem_kufi',
    label: 'ريم كوفي',
    subtitle: 'هندسي أنيق ومميز للعناوين والنصوص القصيرة',
    cssFamily: '"Reem Kufi", "Amiri", serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
  {
    id: 'tajawal',
    label: 'تجوال',
    subtitle: 'انسيابي ناعم ومتوازن في كافة الأحجام',
    cssFamily: '"Tajawal", "IBM Plex Sans Arabic", sans-serif',
    sample: 'ميثاقٌ محفوظٌ بأمانةٍ ووضوح',
  },
];

export const VALID_LEGAL_FONT_IDS: ReadonlySet<LegalFontId> = new Set(
  LEGAL_FONT_OPTIONS.map((f) => f.id)
);

export function getLegalFontOption(fontId?: string): LegalFontOption {
  const found = LEGAL_FONT_OPTIONS.find((f) => f.id === fontId);
  return found ?? LEGAL_FONT_OPTIONS[0];
}

export const DEFAULT_LEGAL_CONFIG: LegalConfig = {
  privacyTitle: 'سياسة الخصوصية',
  privacySubtitle: 'ميثاق صيانة البيانات واحترام خصوصية كل مستمع وقارئ',
  privacyBody: `يحترم تطبيق «القارئ فريد حسين» خصوصية جميع المستمعين والزوار. لا يبيع التطبيق بياناتك ولا يشاركها مع أي جهة إعلانية أو طرف ثالث لأغراض التسويق.

## البيانات المحفوظة محليًا على جهازك
تُحفظ تفضيلات المظهر، وحجم الخط، وموضع القراءة الأخير، والعلامات المرجعية، وعدّاد المسبحة، والتلاوات المُنزّلة داخل جهازك فقط عبر التخزين المحلي وذاكرة الملفات المؤقتة لضمان سرعة الأداء والعمل دون إنترنت.

## الحساب السحابي والمزامنة الاختيارية
يمكنك الاستماع وقراءة المصحف الشريف كاملًا دون تسجيل دخول. وعند اختيارك تسجيل الدخول عبر حساب Google أو البريد الإلكتروني، تُحفظ بيانات حسابك الأساسية ومزامنة تفضيلاتك وعلاماتك بأمان عبر خوادم سحابية مشفرة ومؤمّنة وفق أعلى معايير الحماية والخصوصية تضمن أن تكون بياناتك الخاصة لك وحدك.

## الموقع الجغرافي والإشعارات
يُستخدم الموقع الجغرافي (عند موافقتك فقط) لحساب مواقيت الصلاة واتجاه القبلة في مدينتك، كما تُستخدم الإشعارات المحلية لتذكيرك بمواقيت الأذان والأذكار والتحديثات الجديدة. يمكنك إيقاف أي إذن في أي وقت من إعدادات جهازك أو داخل التطبيق.

## معالجة الصوت والمواد المرئية المضمّنة
عند استخدام أدوات المحاذاة الصوتية التلقائية داخل استوديو القارئ المصرّح له فقط، تُعالج المقاطع الصوتية مؤقتًا لاستخراج توقيت الآيات دون تخزينها خارج حساب الإدارة. كما تُبث بعض المقاطع المرئية والصوتية المختارة داخل مشغلات مضمّنة أو مصادر استضافة خارجية موثوقة عند تشغيلها، مع بقاء اشتراكاتك ومتابعاتك محفوظة محليًا داخل التطبيق.

## حقوقك وحذف الحساب
لك الحق الكامل في الاطلاع على بياناتك أو تعديلها أو حذف حسابك وملفك الشخصي نهائيًا في أي وقت من صفحة الإعدادات أو شاشة الحساب دون أي قيود.`,
  termsTitle: 'شروط الاستخدام',
  termsSubtitle: 'ضوابط الانتفاع بالمصحف الشريف والتلاوات الصوتية والمحتوى الديني',
  termsBody: `يُتيح تطبيق «القارئ فريد حسين» الاستماع إلى التلاوات القرآنية الخاشعة، وقراءة المصحف الشريف برواية حفص عن عاصم، ومواقيت الصلاة والأذان، وأذكار حصن المسلم، والأدعية والأناشيد، لأغراض التعبد والتدبر الشخصي.

## سلامة النص القرآني
جميع آيات المصحف الشريف في التطبيق مُدقّقة وفق الرسم العثماني لرواية حفص عن عاصم مع التحقق المستمر من سلامة النص. لا يجوز تحريف أي نص قرآني أو إعادة نشره بصورة منقوصة أو مقتطعة تُخلّ بالمعنى.

## حقوق التسجيلات والملكية الفكرية
تعود حقوق التلاوات والتسجيلات الصوتية للقارئ فريد حسين. يُرحب بمشاركة الآيات والمقاطع والروابط عبر أزرار المشاركة الرسمية داخل التطبيق نشرًا للخير والفائدة، مع الالتزام بعدم الاستغلال التجاري غير المصرح به.

## الاستخدام المسؤول للمجتمع
عند التفاعل أو إضافة التعليقات في قسم المقاطع القصيرة، يُرجى الالتزام بآداب الحديث واحترام قدسية المحتوى القرآني والبعد عن الإساءة أو نشر روابط غير لائقة. يحق لإدارة التطبيق إزالة أي محتوى مخالف للحفاظ على سكينة المكان.

## التحديثات وتعديل الشروط
قد تُحدَّث هذه الشروط أو سياسة الخصوصية عند إضافة مزايا جديدة أو لتحسين حماية المستخدمين، وتُعرض النسخة المعتمدة هنا فور نشرها مع تاريخ السريان المحدّث.`,
  fontFamily: 'amiri',
  fontSizeScale: 1.05,
  showOrnamentFrame: true,
  contactEmail: '',
  effectiveDateLabel: 'ديسمبر ٢٠٢٦',
  updatedAt: 0,
};

export function normalizeLegalConfig(raw?: Partial<LegalConfig> | null): LegalConfig {
  const input = raw || {};
  const clampScale = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(
          LEGAL_MAX_LIMITS.fontScaleMin,
          Math.min(LEGAL_MAX_LIMITS.fontScaleMax, Math.round(v * 100) / 100)
        )
      : DEFAULT_LEGAL_CONFIG.fontSizeScale!;

  const safeString = (val: unknown, fallback: string, maxLen: number, allowEmpty = false) => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    if (!allowEmpty && trimmed.length === 0) return fallback;
    return trimmed.slice(0, maxLen);
  };

  const fontCandidate = input.fontFamily as LegalFontId | undefined;
  const fontFamily: LegalFontId =
    fontCandidate && VALID_LEGAL_FONT_IDS.has(fontCandidate)
      ? fontCandidate
      : DEFAULT_LEGAL_CONFIG.fontFamily;

  return {
    privacyTitle: safeString(input.privacyTitle, DEFAULT_LEGAL_CONFIG.privacyTitle, LEGAL_MAX_LIMITS.title),
    privacySubtitle: safeString(
      input.privacySubtitle,
      DEFAULT_LEGAL_CONFIG.privacySubtitle || '',
      LEGAL_MAX_LIMITS.subtitle,
      true
    ),
    privacyBody: safeString(input.privacyBody, DEFAULT_LEGAL_CONFIG.privacyBody, LEGAL_MAX_LIMITS.body),
    termsTitle: safeString(input.termsTitle, DEFAULT_LEGAL_CONFIG.termsTitle, LEGAL_MAX_LIMITS.title),
    termsSubtitle: safeString(
      input.termsSubtitle,
      DEFAULT_LEGAL_CONFIG.termsSubtitle || '',
      LEGAL_MAX_LIMITS.subtitle,
      true
    ),
    termsBody: safeString(input.termsBody, DEFAULT_LEGAL_CONFIG.termsBody, LEGAL_MAX_LIMITS.body),
    fontFamily,
    fontSizeScale: clampScale(input.fontSizeScale),
    showOrnamentFrame:
      typeof input.showOrnamentFrame === 'boolean'
        ? input.showOrnamentFrame
        : DEFAULT_LEGAL_CONFIG.showOrnamentFrame,
    contactEmail: safeString(
      input.contactEmail,
      DEFAULT_LEGAL_CONFIG.contactEmail || '',
      LEGAL_MAX_LIMITS.contactEmail,
      true
    ),
    effectiveDateLabel: safeString(
      input.effectiveDateLabel,
      DEFAULT_LEGAL_CONFIG.effectiveDateLabel || '',
      LEGAL_MAX_LIMITS.effectiveDateLabel,
      true
    ),
    updatedAt:
      typeof input.updatedAt === 'number' && Number.isFinite(input.updatedAt) && input.updatedAt >= 0
        ? input.updatedAt
        : 0,
    ...(typeof input.updatedBy === 'string' && input.updatedBy.trim()
      ? { updatedBy: input.updatedBy.trim().slice(0, 128) }
      : {}),
  };
}

export function readCachedLegalConfig(): LegalConfig {
  if (typeof window === 'undefined') return DEFAULT_LEGAL_CONFIG;
  try {
    const raw = window.localStorage.getItem(LEGAL_CACHE_KEY);
    if (!raw) return DEFAULT_LEGAL_CONFIG;
    return normalizeLegalConfig(JSON.parse(raw) as Partial<LegalConfig>);
  } catch (err) {
    console.warn('[legalConfig] readCachedLegalConfig failed:', err);
    return DEFAULT_LEGAL_CONFIG;
  }
}

export function cacheLegalConfig(config: LegalConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEGAL_CACHE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('[legalConfig] cacheLegalConfig failed:', err);
  }
}

export async function fetchLegalConfig(): Promise<LegalConfig> {
  const cached = readCachedLegalConfig();
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'legal'));
    if (!snap.exists()) return cached;
    const normalized = normalizeLegalConfig(snap.data() as Partial<LegalConfig>);
    cacheLegalConfig(normalized);
    return normalized;
  } catch (err) {
    console.warn('Could not load appConfig/legal:', err instanceof Error ? err.message : String(err));
    return cached;
  }
}

export function subscribeToLegalConfig(onData: (config: LegalConfig) => void): () => void {
  onData(readCachedLegalConfig());
  return onSnapshot(
    doc(db, 'appConfig', 'legal'),
    (snap) => {
      if (snap.exists()) {
        const normalized = normalizeLegalConfig(snap.data() as Partial<LegalConfig>);
        cacheLegalConfig(normalized);
        onData(normalized);
      } else {
        onData(readCachedLegalConfig());
      }
    },
    (err) => {
      console.warn('appConfig/legal listener fallback:', err.code || err.message);
      onData(readCachedLegalConfig());
    }
  );
}

export async function saveLegalConfig(
  draft: Omit<LegalConfig, 'updatedAt' | 'updatedBy'>,
  actorUid: string
): Promise<LegalConfig> {
  const normalized = normalizeLegalConfig({
    ...draft,
    updatedAt: Date.now(),
    updatedBy: actorUid,
  });

  if (normalized.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.contactEmail)) {
    throw new Error('صيغة بريد التواصل غير صحيحة.');
  }

  const payload: LegalConfig = {
    privacyTitle: normalized.privacyTitle,
    privacySubtitle: normalized.privacySubtitle ?? '',
    privacyBody: normalized.privacyBody,
    termsTitle: normalized.termsTitle,
    termsSubtitle: normalized.termsSubtitle ?? '',
    termsBody: normalized.termsBody,
    fontFamily: normalized.fontFamily,
    fontSizeScale: normalized.fontSizeScale ?? 1.05,
    showOrnamentFrame: normalized.showOrnamentFrame !== false,
    contactEmail: normalized.contactEmail ?? '',
    effectiveDateLabel: normalized.effectiveDateLabel ?? '',
    updatedAt: normalized.updatedAt,
    updatedBy: actorUid,
  };

  try {
    await setDoc(doc(db, 'appConfig', 'legal'), payload);
    cacheLegalConfig(payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, LEGAL_DOC_PATH);
  }

  await appendAuditLog({
    actorUid,
    action: 'UPDATE_LEGAL_CONFIG',
    target: LEGAL_DOC_PATH,
    summary: `تحديث سياسة الخصوصية وشروط الاستخدام (الخط: ${getLegalFontOption(payload.fontFamily).label})`,
  });

  return payload;
}

export interface ParsedLegalSection {
  id: string;
  heading: string | null;
  paragraphs: string[];
}

/**
 * Safely parses owner-authored legal prose into museum-editorial chapters.
 * Lines starting with `## ` or `# ` begin a new numbered section; blank lines separate paragraphs.
 * Plain text rendering only — zero raw HTML or XSS risk.
 */
export function parseLegalSections(rawBody: string): ParsedLegalSection[] {
  const lines = (rawBody || '').replace(/\r\n/g, '\n').split('\n');
  const sections: ParsedLegalSection[] = [];
  let current: ParsedLegalSection = {
    id: 'sec-intro',
    heading: null,
    paragraphs: [],
  };
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuf.length > 0) {
      const joined = paragraphBuf.join('\n').trim();
      if (joined) current.paragraphs.push(joined);
      paragraphBuf = [];
    }
  };

  const flushSection = () => {
    flushParagraph();
    if (current.heading || current.paragraphs.length > 0) {
      sections.push(current);
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushSection();
      const idx = sections.length + 1;
      current = {
        id: `sec-${idx}`,
        heading: headingMatch[1].trim(),
        paragraphs: [],
      };
      continue;
    }

    if (trimmed === '') {
      flushParagraph();
      continue;
    }

    paragraphBuf.push(trimmed);
  }

  flushSection();
  return sections;
}
