import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import type { DigitsMode } from '../types';

export type IslamiyatYTCategory =
  | 'all'
  | 'zain'
  | 'hesham'
  | 'khutab'
  | 'tafseer'
  | 'seerah'
  | 'fatwa'
  | 'recitations'
  | 'podcast'
  | 'lessons'
  | 'shorts';

export type IslamiyatYTFeedTab =
  | 'home'
  | 'shorts'
  | 'subscriptions'
  | 'history'
  | 'watchLater'
  | 'archive';

export interface YouTubeScholarChannel {
  id: string; // YouTube UC... channel ID
  name: string;
  handle: string;
  origin: string;
  specialty: string;
  defaultCategory: Exclude<IslamiyatYTCategory, 'all' | 'shorts'>;
  letter: string;
  avatarBg: string;
  keywords: string[];
  verified: boolean;
}

export interface YouTubeVideoItem {
  videoId: string;
  channelId: string;
  author: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  thumbnailUrl: string;
  watchUrl: string;
  views: number;
  durationSec?: number;
  isShort: boolean;
  category: string;
  categories: string[];
}

export interface YouTubeFeedResponse {
  videos: YouTubeVideoItem[];
  syncedAt: string;
  totalChannels: number;
  source: 'rss' | 'youtube-api' | 'cache' | 'snapshot';
  fromCache?: boolean;
  offlineFallback?: boolean;
}

export const ISLAMIYAT_YT_CATEGORY_META: Array<{ id: IslamiyatYTCategory; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'zain', label: 'الشيخ زين خير الله' },
  { id: 'hesham', label: 'د. هشام عصمت' },
  { id: 'khutab', label: 'خطب الجمعة' },
  { id: 'tafseer', label: 'تفسير القرآن' },
  { id: 'seerah', label: 'السيرة النبوية' },
  { id: 'fatwa', label: 'فتاوى' },
  { id: 'recitations', label: 'تلاوات خاشعة' },
  { id: 'podcast', label: 'بودكاست إسلامي' },
  { id: 'lessons', label: 'دروس علمية' },
  { id: 'shorts', label: 'مقاطع قصيرة Shorts' },
];

/**
 * 35 verified official Islamic YouTube channels tested live via Atom RSS (HTTP 200).
 * Starts with Sheikh Zain Khairallah (Libya) and Dr. Hesham Esmat (Egypt).
 */
export const VERIFIED_YOUTUBE_CHANNELS: YouTubeScholarChannel[] = [
  {
    id: 'UCGQbOgvYf1sYCm4eIRCis5A',
    name: 'الشيخ زين خير الله',
    handle: '@ZainKhairallah',
    origin: 'ليبيا',
    specialty: 'مقارنة أديان ورد الشبهات ودروس إيمانية',
    defaultCategory: 'zain',
    letter: 'ز',
    avatarBg: 'from-[#0E5A4A] to-[#062C24]',
    keywords: ['زين خير الله', 'زين نور الدين', 'الأوجلي', 'ليبيا', 'مقارنة أديان', 'شبهات', 'مناظرة'],
    verified: true,
  },
  {
    id: 'UC91r0dk-tkV_1S7NrE-W7aw',
    name: 'د. هشام عصمت',
    handle: '@DrHeshamEsmat',
    origin: 'مصر',
    specialty: 'سلسلة السيرة النبوية «الحبيب كأنك تراه» وخواطر وقصص الصحابة',
    defaultCategory: 'hesham',
    letter: 'ه',
    avatarBg: 'from-[#7A5910] to-[#3B2A05]',
    keywords: ['هشام عصمت', 'دكتور هشام عصمت', 'الحبيب كأنك تراه', 'السيرة النبوية', 'قصص الصحابة', 'خواطر إيمانية'],
    verified: true,
  },
  {
    id: 'UCWjCSGhmSGu0VLf2mPFS0Kg',
    name: 'الشيخ د. عثمان الخميس',
    handle: '@othmanalkamees',
    origin: 'الكويت',
    specialty: 'فتاوى وعقيدة وسيرة نبوية',
    defaultCategory: 'fatwa',
    letter: 'ع',
    avatarBg: 'from-[#1B4332] to-[#0B2219]',
    keywords: ['عثمان الخميس', 'فتاوى', 'عقيدة', 'فقه', 'الكويت'],
    verified: true,
  },
  {
    id: 'UC_FFy2YxiElNMba-t-6VwTA',
    name: 'الشيخ أمجد سمير',
    handle: '@AmjadSamir',
    origin: 'مصر',
    specialty: 'تزكية ورقائق ودروس علمية',
    defaultCategory: 'lessons',
    letter: 'أ',
    avatarBg: 'from-[#166534] to-[#0A301A]',
    keywords: ['أمجد سمير', 'تزكية', 'رقائق', 'شباب', 'مصر'],
    verified: true,
  },
  {
    id: 'UC7AbKZa30XPMInZIsViiBOQ',
    name: 'الشيخ أحمد السيد',
    handle: '@alsayyed_ah',
    origin: 'السعودية',
    specialty: 'السيرة النبوية وتدبر السور والبناء المنهجي',
    defaultCategory: 'lessons',
    letter: 'أ',
    avatarBg: 'from-[#0F5132] to-[#062417]',
    keywords: ['أحمد السيد', 'البناء المنهجي', 'السيرة النبوية', 'السنة النبوية', 'منهاج النبوة'],
    verified: true,
  },
  {
    id: 'UCch6Y4YgssEzMa4Q5zw4xjw',
    name: 'الشيخ سمير مصطفى',
    handle: '@samirmoustafa',
    origin: 'مصر',
    specialty: 'خطب ودروس تربوية وسيرة وتزكية',
    defaultCategory: 'lessons',
    letter: 'س',
    avatarBg: 'from-[#115E59] to-[#06312E]',
    keywords: ['سمير مصطفى', 'خطب', 'تربية', 'تزكية', 'مصر'],
    verified: true,
  },
  {
    id: 'UCDsTgzLxgYrlj_RoDVQrheQ',
    name: 'م. علاء حامد',
    handle: '@AlaaHamed',
    origin: 'مصر',
    specialty: 'فقه الأسرة وسلاسل إيمانية ودروس معاصرة',
    defaultCategory: 'lessons',
    letter: 'ع',
    avatarBg: 'from-[#1E3A5F] to-[#0D1B2E]',
    keywords: ['علاء حامد', 'فقه الأسرة', 'زواج', 'تزكية', 'مصر'],
    verified: true,
  },
  {
    id: 'UCASAOTD6fMPEg8jmO4nPblQ',
    name: 'الشيخ سعيد الكملي',
    handle: '@elkamali',
    origin: 'المغرب',
    specialty: 'الفقه المالكي والأدب والرقائق ومجالس العلم',
    defaultCategory: 'lessons',
    letter: 'س',
    avatarBg: 'from-[#14532D] to-[#072714]',
    keywords: ['سعيد الكملي', 'الموطأ', 'فقه', 'مواعظ', 'المغرب'],
    verified: true,
  },
  {
    id: 'UCqkx1-ja55sqH0xQeSB7kzA',
    name: 'الشيخ عبد الرزاق البدر',
    handle: '@dorosalbadr',
    origin: 'السعودية',
    specialty: 'العقيدة والأذكار والأدب وشرح المتون العلمية',
    defaultCategory: 'lessons',
    letter: 'ع',
    avatarBg: 'from-[#065F46] to-[#022C22]',
    keywords: ['عبد الرزاق البدر', 'عقيدة', 'أذكار', 'المسجد النبوي', 'السعودية'],
    verified: true,
  },
  {
    id: 'UC2hgUdruvEzm4-sxTWrP2zg',
    name: 'د. عبد الرحمن ذاكر الهاشمي',
    handle: '@MakanyWorld',
    origin: 'الأردن',
    specialty: 'فقه النفس والعلاج النفسي الإيماني والتربية',
    defaultCategory: 'lessons',
    letter: 'ع',
    avatarBg: 'from-[#0F4C5C] to-[#07262E]',
    keywords: ['عبد الرحمن ذاكر الهاشمي', 'فقه النفس', 'مكاني', 'نفس', 'تربية'],
    verified: true,
  },
  {
    id: 'UCijSEIUA72pyzSNOf_lx5ng',
    name: 'الشيخ محمد متولي الشعراوي',
    handle: '@alsharawiofficial',
    origin: 'مصر',
    specialty: 'خواطر وتفسير القرآن الكريم وإيمانيات خالدة',
    defaultCategory: 'tafseer',
    letter: 'ش',
    avatarBg: 'from-[#8A6412] to-[#4A3508]',
    keywords: ['الشعراوي', 'محمد متولي الشعراوي', 'خواطر الشعراوي', 'تفسير القرآن', 'مصر'],
    verified: true,
  },
  {
    id: 'UCET_yD8OFwj8m4DptN1bMsQ',
    name: 'د. فاضل السامرائي (لمسات بيانية)',
    handle: '@LamasatBayania',
    origin: 'العراق',
    specialty: 'البيان القرآني والتعبير البلاغي وإعجاز القرآن',
    defaultCategory: 'tafseer',
    letter: 'ف',
    avatarBg: 'from-[#0D5A52] to-[#052B27]',
    keywords: ['فاضل السامرائي', 'لمسات بيانية', 'بلاغة القرآن', 'تفسير', 'العراق'],
    verified: true,
  },
  {
    id: 'UC7naRnmAOTwDPu738W2SljQ',
    name: 'د. محمد راتب النابلسي',
    handle: '@nabulsiencyclopedia',
    origin: 'سوريا',
    specialty: 'موسوعة النابلسي في التفسير والتربية وأسماء الله الحسنى',
    defaultCategory: 'tafseer',
    letter: 'ن',
    avatarBg: 'from-[#1B4332] to-[#0B2219]',
    keywords: ['محمد راتب النابلسي', 'موسوعة النابلسي', 'أسماء الله الحسنى', 'تفسير', 'تربية'],
    verified: true,
  },
  {
    id: 'UCKDK5qGWUJ1X1zSy-CO7mMw',
    name: 'الشيخ سعد العتيق',
    handle: '@القناةالرسميةللشيخسعدالعتيق',
    origin: 'السعودية',
    specialty: 'خطب ودروس أسرية ومواعظ مؤثرة',
    defaultCategory: 'khutab',
    letter: 'س',
    avatarBg: 'from-[#9A6B19] to-[#4E350A]',
    keywords: ['سعد العتيق', 'خطب', 'البيت السعيد', 'مواعظ', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCah56qawts736uNxZA3inLQ',
    name: 'الشيخ أحمد عامر',
    handle: '@ahmedamercaller',
    origin: 'مصر',
    specialty: 'السيرة النبوية وقصص القرآن ومجالس التزكية',
    defaultCategory: 'seerah',
    letter: 'أ',
    avatarBg: 'from-[#1D4E45] to-[#0B2420]',
    keywords: ['أحمد عامر', 'السيرة النبوية', 'مجالس القرآن', 'بودكاست', 'مصر'],
    verified: true,
  },
  {
    id: 'UCkL2vNPCvXU1niLe7KhKFXg',
    name: 'الشيخ مصطفى العدوي',
    handle: '@mostafaaladwy',
    origin: 'مصر',
    specialty: 'دروس الحديث والتفسير والفقه والفتاوى الشرعية',
    defaultCategory: 'fatwa',
    letter: 'م',
    avatarBg: 'from-[#334155] to-[#111827]',
    keywords: ['مصطفى العدوي', 'فتاوى', 'حديث', 'فقه', 'تفسير', 'مصر'],
    verified: true,
  },
  {
    id: 'UCLrj2x8j1akKb6HdCbrk8pg',
    name: 'مؤسسة وعي (د. نايف نهار)',
    handle: '@مؤسسة-وعي',
    origin: 'قطر',
    specialty: 'محاضرات الفكر الإسلامي والوعي القرآني والأسري',
    defaultCategory: 'podcast',
    letter: 'و',
    avatarBg: 'from-[#6B4F10] to-[#362707]',
    keywords: ['نايف نهار', 'مؤسسة وعي', 'وعي قرآني', 'فكر إسلامي', 'محاضرات'],
    verified: true,
  },
  {
    id: 'UCKUOmGXE9Ytlc2EzpGqimtw',
    name: 'د. عمر عبد الكافي',
    handle: '@abdelkafy',
    origin: 'مصر',
    specialty: 'الوعد الحق والقصص القرآني والسيرة',
    defaultCategory: 'lessons',
    letter: 'ع',
    avatarBg: 'from-[#7A5910] to-[#3F2D06]',
    keywords: ['عمر عبد الكافي', 'الوعد الحق', 'قصص القرآن', 'مصر'],
    verified: true,
  },
  {
    id: 'UCKtLDrh3IgxwcZtxiTvOQAA',
    name: 'د. أيمن رشدي سويد',
    handle: '@AymanSwaid',
    origin: 'سوريا',
    specialty: 'التجويد ومخارج الحروف وتصحيح التلاوة',
    defaultCategory: 'tafseer',
    letter: 'أ',
    avatarBg: 'from-[#0F5132] to-[#07291A]',
    keywords: ['أيمن سويد', 'تجويد', 'مخارج الحروف', 'تفسير', 'سوريا'],
    verified: true,
  },
  {
    id: 'UCfpli4VHoS12syPkPxHl7XA',
    name: 'الشيخ صالح المغامسي',
    handle: '@AlMaghamsi',
    origin: 'السعودية',
    specialty: 'الراسخون وخطب وتأملات قرآنية',
    defaultCategory: 'khutab',
    letter: 'ص',
    avatarBg: 'from-[#8A6412] to-[#4A3508]',
    keywords: ['صالح المغامسي', 'الراسخون', 'تأملات', 'خطب', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCpPZKwayH_pWPF20Ls0hgVw',
    name: 'الشيخ نبيل العوضي',
    handle: '@NabilAlAwadhy',
    origin: 'الكويت',
    specialty: 'قصص الأنبياء والسيرة والرقائق',
    defaultCategory: 'seerah',
    letter: 'ن',
    avatarBg: 'from-[#115E59] to-[#06312E]',
    keywords: ['نبيل العوضي', 'قصص الأنبياء', 'السيرة النبوية', 'الكويت'],
    verified: true,
  },
  {
    id: 'UCXUvEserWrkCnt1D3jPEfFg',
    name: 'الشيخ بدر المشاري',
    handle: '@BaderAlMeshari',
    origin: 'السعودية',
    specialty: 'خطب مؤثرة وسير الصحابة',
    defaultCategory: 'khutab',
    letter: 'ب',
    avatarBg: 'from-[#1E3A5F] to-[#0D1B2E]',
    keywords: ['بدر المشاري', 'خطب', 'قصص الصحابة', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCPuLTQ4ftEgpxfdSlN3Guhg',
    name: 'د. حازم شومان',
    handle: '@HazemShoman',
    origin: 'مصر',
    specialty: 'خطب منبرية وإيمانيات للشباب',
    defaultCategory: 'khutab',
    letter: 'ح',
    avatarBg: 'from-[#065F46] to-[#022C22]',
    keywords: ['حازم شومان', 'خطب الجمعة', 'مواعظ', 'شباب', 'مصر'],
    verified: true,
  },
  {
    id: 'UCwttCEi9Fq1DgTd5Anil6rQ',
    name: 'مصطفى حسني',
    handle: '@MustafaHosny',
    origin: 'مصر',
    specialty: 'تزكية وأخلاق وقيم معاصرة',
    defaultCategory: 'lessons',
    letter: 'م',
    avatarBg: 'from-[#9A6B19] to-[#4E350A]',
    keywords: ['مصطفى حسني', 'أخلاق', 'تزكية', 'برامج دينية', 'مصر'],
    verified: true,
  },
  {
    id: 'UCahYlNszeMy_PHffYvgAOHg',
    name: 'د. إياد قنيبي',
    handle: '@eyadqunaibi',
    origin: 'الأردن',
    specialty: 'رحلة اليقين وتفكيك الشبهات',
    defaultCategory: 'lessons',
    letter: 'إ',
    avatarBg: 'from-[#0F4C5C] to-[#07262E]',
    keywords: ['إياد قنيبي', 'رحلة اليقين', 'إيمان', 'الأردن'],
    verified: true,
  },
  {
    id: 'UC2qcjzOEX3lxE73cyroWdiw',
    name: 'بودكاست وعي',
    handle: '@WaiePodcast',
    origin: 'مصر',
    specialty: 'بودكاست إسلامي شبابي هادف',
    defaultCategory: 'podcast',
    letter: 'و',
    avatarBg: 'from-[#14532D] to-[#072714]',
    keywords: ['بودكاست وعي', 'أحمد عامر', 'شريف علي', 'حازم الصديق', 'بودكاست'],
    verified: true,
  },
  {
    id: 'UC7mCgzz-LYRt-a3mCvUbccg',
    name: 'بودكاست بدون ورق',
    handle: '@BidonWaraq',
    origin: 'الكويت',
    specialty: 'حوارات فكرية وإسلامية عميقة',
    defaultCategory: 'podcast',
    letter: 'ب',
    avatarBg: 'from-[#334155] to-[#111827]',
    keywords: ['بدون ورق', 'فيصل العقل', 'بودكاست إسلامي', 'حوارات'],
    verified: true,
  },
  {
    id: 'UC5Tdzct1NlgjX1CsmnGuWGg',
    name: 'ياسر الحزيمي',
    handle: '@YasserAlhazimi',
    origin: 'السعودية',
    specialty: 'التربية وبناء الشخصية الإسلامية',
    defaultCategory: 'podcast',
    letter: 'ي',
    avatarBg: 'from-[#6B4F10] to-[#362707]',
    keywords: ['ياسر الحزيمي', 'شخصية', 'تربية', 'تطوير ذات', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCmMcOjsVehVlEOteyrhjI2Q',
    name: 'الشيخ مشاري راشد العفاسي',
    handle: '@Alafasy',
    origin: 'الكويت',
    specialty: 'تلاوات قرآنية خاشعة وأدعية',
    defaultCategory: 'recitations',
    letter: 'م',
    avatarBg: 'from-[#0E7490] to-[#063947]',
    keywords: ['مشاري العفاسي', 'تلاوات خاشعة', 'قرآن', 'أدعية', 'الكويت'],
    verified: true,
  },
  {
    id: 'UCfimgqx1TcWuLkgcrm2Rkdw',
    name: 'الشيخ ماهر المعيقلي',
    handle: '@MaherAlMuaiqly',
    origin: 'السعودية',
    specialty: 'تلاوات الحرم المكي الشريف',
    defaultCategory: 'recitations',
    letter: 'م',
    avatarBg: 'from-[#0E5A4A] to-[#052921]',
    keywords: ['ماهر المعيقلي', 'الحرم المكي', 'تلاوات', 'قرآن', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCHk_JjLaI5jBoLzkmQgVYIA',
    name: 'الشيخ منصور السالمي',
    handle: '@MansourAlSalimi',
    origin: 'السعودية',
    specialty: 'تلاوات مؤثرة ومواعظ قصيرة',
    defaultCategory: 'recitations',
    letter: 'م',
    avatarBg: 'from-[#166534] to-[#062E16]',
    keywords: ['منصور السالمي', 'تلاوة خاشعة', 'مقاطع مؤثرة', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCqZSw3NuqHGfe7p7TvSubvQ',
    name: 'تلاوات د. ياسر الدوسري',
    handle: '@YasserAlDosari',
    origin: 'السعودية',
    specialty: 'تلاوات خاشعة من المسجد الحرام',
    defaultCategory: 'recitations',
    letter: 'ي',
    avatarBg: 'from-[#0F5132] to-[#052214]',
    keywords: ['ياسر الدوسري', 'المسجد الحرام', 'تلاوات', 'قرآن', 'السعودية'],
    verified: true,
  },
  {
    id: 'UCeH0M5ZjsNE1BDBs-AeH4sA',
    name: 'إسلام ويب',
    handle: '@islamweb',
    origin: 'قطر',
    specialty: 'فتاوى موثوقة ومقالات ومرئيات علمية',
    defaultCategory: 'fatwa',
    letter: 'إ',
    avatarBg: 'from-[#0D5A52] to-[#052B27]',
    keywords: ['إسلام ويب', 'فتاوى', 'فقه', 'إسلام'],
    verified: true,
  },
  {
    id: 'UCOll3M-P7oKs5cSrQ9ytt6g',
    name: 'قناة زاد الفضائية',
    handle: '@ZADTVchannel',
    origin: 'السعودية',
    specialty: 'برامج علمية وفتاوى وعلوم شرعية',
    defaultCategory: 'fatwa',
    letter: 'ز',
    avatarBg: 'from-[#855B14] to-[#422D0A]',
    keywords: ['قناة زاد', 'أكاديمية زاد', 'علوم شرعية', 'فتاوى', 'السعودية'],
    verified: true,
  },
  {
    id: 'UC_Ds7nedV3NqYf0zhpYti4A',
    name: 'أحمد الشقيري',
    handle: '@ARAMTV',
    origin: 'السعودية',
    specialty: 'خواطر وسين وبرامج إنسانية وإيمانية',
    defaultCategory: 'podcast',
    letter: 'أ',
    avatarBg: 'from-[#1D4E45] to-[#0B2420]',
    keywords: ['أحمد الشقيري', 'خواطر', 'سين', 'آرام', 'السعودية'],
    verified: true,
  },
];

export const VERIFIED_CHANNEL_BY_ID = new Map<string, YouTubeScholarChannel>(
  VERIFIED_YOUTUBE_CHANNELS.map((c) => [c.id, c])
);

const STORAGE_KEYS = {
  subscriptions: 'sakina_yt_subscriptions_v1',
  watchLater: 'sakina_yt_watch_later_v1',
  history: 'sakina_yt_history_v1',
  feedCache: 'sakina_yt_feed_cache_v1',
};

const FEED_CACHE_MAX_AGE_MS = 15 * 60 * 1000;

const CLIENT_BLOCKED_REGEX =
  /\b(gameplay|minecraft|fortnite|pubg|valorant|naruto|anime|official\s+music\s+video|remix|tiktok\s+dance|casino|betting|poker|lottery|premiere\s+league|champions\s+league|movie\s+trailer|prank)\b|مهرجان\s+شعبي|اغنية\s+جديدة|أغنية\s+جديدة|رقص\s+شرقي|فيلم\s+كامل|ملخص\s+مباراة|مراهنات|قمار|أنمي|ببجي/i;

export function isIslamicVideoSafe(video: Pick<YouTubeVideoItem, 'title' | 'description' | 'channelId'>): boolean {
  if (!video.title?.trim()) return false;
  if (!VERIFIED_CHANNEL_BY_ID.has(video.channelId)) return false;
  return !CLIENT_BLOCKED_REGEX.test(`${video.title} ${(video.description || '').slice(0, 350)}`);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSubscribedChannelIds(): string[] {
  const raw = readJson<string[] | null>(STORAGE_KEYS.subscriptions, null);
  if (!raw || !Array.isArray(raw)) {
    // Sensible initial subscriptions featuring Sheikh Zain Khairallah, Dr. Hesham Esmat, and major scholars
    return [
      'UCGQbOgvYf1sYCm4eIRCis5A',
      'UC91r0dk-tkV_1S7NrE-W7aw',
      'UCWjCSGhmSGu0VLf2mPFS0Kg',
      'UC_FFy2YxiElNMba-t-6VwTA',
      'UC2qcjzOEX3lxE73cyroWdiw',
    ];
  }
  return raw.filter((id) => VERIFIED_CHANNEL_BY_ID.has(id));
}

export function saveSubscribedChannelIds(ids: string[]): void {
  writeJson(STORAGE_KEYS.subscriptions, Array.from(new Set(ids)));
}

export function loadWatchLaterVideos(): YouTubeVideoItem[] {
  return readJson<YouTubeVideoItem[]>(STORAGE_KEYS.watchLater, []).filter(isIslamicVideoSafe);
}

export function saveWatchLaterVideos(videos: YouTubeVideoItem[]): void {
  writeJson(STORAGE_KEYS.watchLater, videos.slice(0, 150));
}

export interface WatchHistoryEntry {
  video: YouTubeVideoItem;
  watchedAt: number;
}

export function loadWatchHistory(): WatchHistoryEntry[] {
  return readJson<WatchHistoryEntry[]>(STORAGE_KEYS.history, []).filter(
    (h) => h?.video && isIslamicVideoSafe(h.video)
  );
}

export function pushWatchHistory(video: YouTubeVideoItem): WatchHistoryEntry[] {
  const prev = loadWatchHistory().filter((item) => item.video.videoId !== video.videoId);
  const next: WatchHistoryEntry[] = [{ video, watchedAt: Date.now() }, ...prev].slice(0, 100);
  writeJson(STORAGE_KEYS.history, next);
  return next;
}

export function clearWatchHistory(): void {
  writeJson(STORAGE_KEYS.history, []);
}

function loadCachedFeed(): { savedAt: number; data: YouTubeFeedResponse } | null {
  const cached = readJson<{ savedAt: number; data: YouTubeFeedResponse } | null>(STORAGE_KEYS.feedCache, null);
  if (!cached?.data?.videos?.length) return null;
  return cached;
}

function saveCachedFeed(data: YouTubeFeedResponse): void {
  writeJson(STORAGE_KEYS.feedCache, {
    savedAt: Date.now(),
    data: {
      ...data,
      videos: data.videos.slice(0, 600),
    },
  });
}

function getIslamiyatApiBase(): string {
  const envBase = (import.meta.env.VITE_MEDIA_API_BASE || '').trim().replace(/\/+$/, '');
  if (envBase) return envBase;
  return '';
}

function canQuerySameOriginIslamiyatApi(): boolean {
  if (getIslamiyatApiBase()) return true;
  if (typeof window === 'undefined') return false;
  const { protocol, hostname, port } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return false;
  if (/\.github\.io$/i.test(hostname)) return false;
  // Capacitor Android/iOS serves assets on https://localhost (port === '') with no Express backend
  if (hostname === 'localhost' && port === '') return false;
  return true;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...init, signal: controller.signal } : init);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function classifyClientVideo(
  channelId: string,
  title: string,
  description: string,
  isShort: boolean
): string[] {
  const cats = new Set<string>();
  const ch = VERIFIED_CHANNEL_BY_ID.get(channelId);
  if (ch?.defaultCategory) cats.add(ch.defaultCategory);
  if (channelId === 'UCGQbOgvYf1sYCm4eIRCis5A') cats.add('zain');
  if (channelId === 'UC91r0dk-tkV_1S7NrE-W7aw') {
    cats.add('hesham');
    cats.add('seerah');
  }
  if (isShort) cats.add('shorts');
  const text = `${title} ${description.slice(0, 300)}`.toLowerCase();
  if (/خطبة|خطب\s+الجمعة|الجمعة|منبر|khutbah/i.test(text)) cats.add('khutab');
  if (/تفسير|تدبر|سورة|القرآن\s+الكريم|تجويد|قرآن|مخارج\s+الحروف/i.test(text)) cats.add('tafseer');
  if (/السيرة|النبي|صلى\s+الله\s+عليه\s+وسلم|الصحابة|غزوة|الرسول|الهجرة/i.test(text)) cats.add('seerah');
  if (/فتوى|فتاوى|سؤال|حكم\s+شرعي|ما\s+حكم|هل\s+يجوز|أحكام|استفتاء|فقه/i.test(text)) cats.add('fatwa');
  if (/تلاوة|تلاوات|قراءة\s+خاشعة|مصحف|بصوت\s+الشيخ/i.test(text)) cats.add('recitations');
  if (/بودكاست|بدون\s+ورق|وعي|حوار|لقاء|podcast/i.test(text)) cats.add('podcast');
  if (/درس|محاضرة|دروس|سلسلة|شرح|العقيدة|مقارنة\s+أديان|شبهات|مناظرة|رقائق|موعظة/i.test(text)) {
    cats.add('lessons');
  }
  return Array.from(cats);
}

async function fetchViaClientRssProxy(channelIds: string[]): Promise<YouTubeVideoItem[]> {
  const ids = channelIds.filter((id) => VERIFIED_CHANNEL_BY_ID.has(id)).slice(0, 8);
  if (ids.length === 0) return [];
  const results = await Promise.all(
    ids.map(async (channelId): Promise<YouTubeVideoItem[]> => {
      const ch = VERIFIED_CHANNEL_BY_ID.get(channelId);
      const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
      const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
      try {
        const resp = await fetchWithTimeout(
          proxyUrl,
          { headers: { Accept: 'application/json' } },
          7000
        );
        if (!resp.ok) return [];
        const data = (await resp.json()) as {
          status?: string;
          items?: Array<{
            guid?: string;
            link?: string;
            title?: string;
            pubDate?: string;
            description?: string;
            author?: string;
            thumbnail?: string;
          }>;
        };
        if (data.status !== 'ok' || !Array.isArray(data.items)) return [];
        return data.items
          .map((item): YouTubeVideoItem | null => {
            const rawLink = item.link || '';
            const idMatch =
              rawLink.match(/[?&]v=([A-Za-z0-9_-]{6,20})/) ||
              rawLink.match(/\/shorts\/([A-Za-z0-9_-]{6,20})/) ||
              (item.guid || '').match(/yt:video:([A-Za-z0-9_-]{6,20})/);
            const videoId = idMatch?.[1] || '';
            if (!videoId) return null;
            const title = (item.title || '').trim();
            const desc = (item.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
            const isShort =
              /\/shorts\//i.test(rawLink) ||
              /#shorts?\b|#شورتس\b|مقطع\s+قصير/i.test(`${title} ${desc.slice(0, 200)}`);
            const categories = classifyClientVideo(channelId, title, desc, isShort);
            const category = categories.find((c) => c !== 'shorts') || ch?.defaultCategory || 'lessons';
            const pubIso = (() => {
              const rawDate = (item.pubDate || '').trim();
              if (!rawDate) return '';
              const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDate)
                ? rawDate.replace(' ', 'T')
                : rawDate.replace(' ', 'T') + 'Z';
              const parsed = Date.parse(normalized);
              const fallback = Number.isFinite(parsed) ? parsed : Date.parse(rawDate);
              return Number.isFinite(fallback) ? new Date(fallback).toISOString() : '';
            })();
            const candidate: YouTubeVideoItem = {
              videoId,
              channelId,
              author: item.author || ch?.name || '',
              title,
              description: desc,
              publishedAt: pubIso && !isNaN(Date.parse(pubIso)) ? pubIso : '',
              updatedAt: pubIso && !isNaN(Date.parse(pubIso)) ? pubIso : '',
              thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
              views: 0,
              isShort,
              category,
              categories,
            };
            return isIslamicVideoSafe(candidate) ? candidate : null;
          })
          .filter((v): v is YouTubeVideoItem => v !== null);
      } catch (err) {
        console.warn('[islamiyatYouTube] RSS proxy failed for channel:', channelId, err);
        return [];
      }
    })
  );
  return results.flat();
}

async function loadBundledIslamiyatSnapshot(): Promise<YouTubeFeedResponse | null> {
  try {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
    const resp = await fetch(`${base}data/islamiyat-feed.json`, {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      videos?: YouTubeVideoItem[];
      syncedAt?: string;
      totalChannels?: number;
    };
    const videos = Array.isArray(json.videos) ? json.videos.filter(isIslamicVideoSafe) : [];
    if (videos.length === 0) return null;
    return {
      videos,
      syncedAt: json.syncedAt || '',
      totalChannels: json.totalChannels || VERIFIED_YOUTUBE_CHANNELS.length,
      source: 'snapshot',
      fromCache: true,
    };
  } catch {
    return null;
  }
}

export async function fetchYouTubeIslamiyatFeed(options?: {
  force?: boolean;
  channelIds?: string[];
}): Promise<YouTubeFeedResponse> {
  const force = Boolean(options?.force);
  const isFull = !options?.channelIds || options.channelIds.length === 0;
  const cached = isFull ? loadCachedFeed() : null;

  if (isFull && !force && cached && Date.now() - cached.savedAt < FEED_CACHE_MAX_AGE_MS) {
    return {
      ...cached.data,
      videos: cached.data.videos.filter(isIslamicVideoSafe),
      fromCache: true,
    };
  }

  // Tier 1: Same-origin Express RSS API (or configured VITE_MEDIA_API_BASE)
  if (canQuerySameOriginIslamiyatApi()) {
    const base = getIslamiyatApiBase();
    const params = new URLSearchParams();
    if (force) params.set('force', '1');
    if (options?.channelIds && options.channelIds.length > 0) {
      params.set('channelIds', options.channelIds.join(','));
    }
    const url = `${base}/api/islamiyat/feed${params.toString() ? `?${params.toString()}` : ''}`;

    try {
      const resp = await fetchWithTimeout(
        url,
        {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        },
        12000
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        videos?: YouTubeVideoItem[];
        syncedAt?: string;
        totalChannels?: number;
        source?: 'rss' | 'youtube-api';
      };
      const videos = Array.isArray(json.videos) ? json.videos.filter(isIslamicVideoSafe) : [];
      if (videos.length > 0) {
        let mergedVideos = videos;
        if (isFull) {
          const uniqueChannels = new Set(videos.map((v) => v.channelId));
          if (uniqueChannels.size < VERIFIED_YOUTUBE_CHANNELS.length) {
            const snap = await loadBundledIslamiyatSnapshot();
            if (snap?.videos?.length) {
              const byId = new Map<string, YouTubeVideoItem>();
              for (const v of videos) byId.set(v.videoId, v);
              for (const v of snap.videos) {
                if (!byId.has(v.videoId)) byId.set(v.videoId, v);
              }
              mergedVideos = Array.from(byId.values()).sort(
                (a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0)
              );
            }
          }
        }
        const payload: YouTubeFeedResponse = {
          videos: mergedVideos,
          syncedAt: json.syncedAt || new Date().toISOString(),
          totalChannels: Math.max(json.totalChannels || 0, VERIFIED_YOUTUBE_CHANNELS.length),
          source: json.source || 'rss',
          fromCache: false,
        };
        if (isFull) saveCachedFeed(payload);
        return payload;
      }
    } catch {
      // Fall through cleanly to client RSS proxy, cache, and bundled snapshot
    }
  }

  // Tier 2: Load bundled snapshot right away as base for static/APK origins
  const snapshot = isFull ? await loadBundledIslamiyatSnapshot() : null;

  // On static/APK origins, also attempt live free RSS updates for Sheikh Zain & subscribed channels
  const priorityIds = Array.from(
    new Set([
      ...(options?.channelIds || []),
      'UCGQbOgvYf1sYCm4eIRCis5A',
      'UC91r0dk-tkV_1S7NrE-W7aw',
      ...loadSubscribedChannelIds(),
      'UC_FFy2YxiElNMba-t-6VwTA',
      'UCKtLDrh3IgxwcZtxiTvOQAA',
      'UCmMcOjsVehVlEOteyrhjI2Q',
    ])
  );
  const shouldTryClientProxy = !canQuerySameOriginIslamiyatApi() || force || !snapshot;
  if (shouldTryClientProxy) {
    const liveItems = await fetchViaClientRssProxy(priorityIds);
    if (liveItems.length > 0) {
      const mergedMap = new Map<string, YouTubeVideoItem>();
      for (const v of liveItems) mergedMap.set(v.videoId, v);
      for (const v of cached?.data.videos || []) {
        if (!mergedMap.has(v.videoId)) mergedMap.set(v.videoId, v);
      }
      for (const v of snapshot?.videos || []) {
        if (!mergedMap.has(v.videoId)) mergedMap.set(v.videoId, v);
      }
      const merged = Array.from(mergedMap.values())
        .filter(isIslamicVideoSafe)
        .sort((a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0))
        .slice(0, 600);
      const payload: YouTubeFeedResponse = {
        videos: merged,
        syncedAt: new Date().toISOString(),
        totalChannels: VERIFIED_YOUTUBE_CHANNELS.length,
        source: 'rss',
        fromCache: false,
      };
      if (isFull) saveCachedFeed(payload);
      return payload;
    }
  }

  // Tier 3: Local cache
  if (cached && cached.data.videos.length > 0) {
    return {
      ...cached.data,
      videos: cached.data.videos.filter(isIslamicVideoSafe),
      source: 'cache',
      fromCache: true,
      offlineFallback: force,
    };
  }

  // Tier 4: Bundled snapshot (real verified videos baked into APK & GitHub Pages!)
  if (snapshot && snapshot.videos.length > 0) {
    if (isFull) saveCachedFeed(snapshot);
    return {
      ...snapshot,
      offlineFallback: false,
    };
  }

  return {
    videos: [],
    syncedAt: '',
    totalChannels: VERIFIED_YOUTUBE_CHANNELS.length,
    source: 'rss',
    offlineFallback: true,
  };
}

const ISLAMIC_DISCOVERY_SAFE_HINT_RE =
  /قر[آا]ن|تلاو|خطب|تفسير|سير[ةه]|حديث|فتو|شيخ|إسلام|اسلام|صلا[ةه]|ذكر|دعاء|فقه|عقيد[ةه]|رقائق|صحاب|رمضان|زكا|صوم|حج|الله|النبي|محمد|زين\s*خير|زين\s*نور|هشام\s*عصمت|أحمد\s*السيد|احمد\s*السيد|علاء\s*حامد|سمير\s*مصطفى|سعد\s*العتيق|عبد\s*الرحمن\s*ذاكر|فقه\s*النفس|السامرائي|لمسات\s*بيانية|مصطفى\s*العدوي|أحمد\s*عامر|احمد\s*عامر|عبد\s*الرزاق\s*البدر|نايف\s*نهار|الشعراوي|العثيمين|ابن\s*باز|النابلسي|المغامسي|العريفي|بديع|حسان|يعقوب|الشنقيطي|الكملي|عبد\s*الباسط|المنشاوي|الحصري|العفاسي|موعظ|درس\s+علمي|توب[ةه]|آخرة|الجنة|إيمان|ايمان|بودكاست/;

export function isDiscoveredIslamicVideoSafe(
  video: Pick<YouTubeVideoItem, 'videoId' | 'title' | 'author' | 'description'>
): boolean {
  if (!/^[A-Za-z0-9_-]{11}$/.test(video.videoId || '')) return false;
  if (!video.title?.trim()) return false;
  const hay = `${video.title} ${video.author || ''} ${(video.description || '').slice(0, 350)}`;
  if (CLIENT_BLOCKED_REGEX.test(hay)) return false;
  return ISLAMIC_DISCOVERY_SAFE_HINT_RE.test(hay);
}

export async function searchYouTubeIslamiyatRemote(query: string): Promise<YouTubeVideoItem[]> {
  const q = query.trim();
  if (q.length < 2 || !canQuerySameOriginIslamiyatApi()) return [];
  const base = getIslamiyatApiBase();
  try {
    const resp = await fetch(`${base}/api/islamiyat/search?q=${encodeURIComponent(q)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return [];
    const json = (await resp.json()) as { videos?: YouTubeVideoItem[] };
    return Array.isArray(json.videos)
      ? json.videos.filter((v) => isIslamicVideoSafe(v) || isDiscoveredIslamicVideoSafe(v))
      : [];
  } catch {
    return [];
  }
}

export async function discoverMoreIslamicVideos(round: number): Promise<YouTubeVideoItem[]> {
  if (!canQuerySameOriginIslamiyatApi()) return [];
  const base = getIslamiyatApiBase();
  const safeRound = Math.max(0, Math.floor(Number(round) || 0));
  try {
    const resp = await fetch(`${base}/api/islamiyat/discover?round=${safeRound}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return [];
    const json = (await resp.json()) as { videos?: YouTubeVideoItem[] };
    return Array.isArray(json.videos)
      ? json.videos.filter((v) => isIslamicVideoSafe(v) || isDiscoveredIslamicVideoSafe(v))
      : [];
  } catch {
    return [];
  }
}

export function matchesChannelOrVideoQuery(
  video: YouTubeVideoItem,
  query: string
): boolean {
  const norm = normalizeArabicForSearch(query);
  if (!norm) return true;
  const channel = VERIFIED_CHANNEL_BY_ID.get(video.channelId);
  if (normalizeArabicForSearch(video.title).includes(norm)) return true;
  if (normalizeArabicForSearch(video.author).includes(norm)) return true;
  if (normalizeArabicForSearch(video.description || '').includes(norm)) return true;
  if (channel) {
    if (normalizeArabicForSearch(channel.name).includes(norm)) return true;
    if (normalizeArabicForSearch(channel.origin).includes(norm)) return true;
    if (normalizeArabicForSearch(channel.specialty).includes(norm)) return true;
    if (channel.keywords.some((kw) => normalizeArabicForSearch(kw).includes(norm))) return true;
  }
  return false;
}

export function formatArabicViews(views: number, digitsMode: DigitsMode): string {
  if (!views || views <= 0) return 'مشاهدة جديدة';
  if (views >= 1_000_000) {
    return `${toArabicDigits((views / 1_000_000).toFixed(1), digitsMode)} مليون مشاهدة`;
  }
  if (views >= 1_000) {
    return `${toArabicDigits(Math.round(views / 1_000), digitsMode)} ألف مشاهدة`;
  }
  return `${toArabicDigits(views, digitsMode)} مشاهدة`;
}

export function formatArabicRelativeTime(isoDate: string, digitsMode: DigitsMode): string {
  const ms = Date.parse(isoDate || '');
  if (!Number.isFinite(ms)) return 'حديثاً';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'الآن';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `منذ ${toArabicDigits(mins, digitsMode)} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${toArabicDigits(hours, digitsMode)} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${toArabicDigits(days, digitsMode)} يوم`;
  const months = Math.floor(days / 30);
  if (months < 12) return `منذ ${toArabicDigits(months, digitsMode)} شهر`;
  const years = Math.floor(days / 365);
  return `منذ ${toArabicDigits(years, digitsMode)} سنة`;
}

export function formatSyncClockArabic(isoDate: string | null): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return '—';
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
