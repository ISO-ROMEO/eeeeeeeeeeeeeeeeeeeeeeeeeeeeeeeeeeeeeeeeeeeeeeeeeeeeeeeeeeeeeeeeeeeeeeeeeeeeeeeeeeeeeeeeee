import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import type { DigitsMode } from '../types';

export type IslamiyatYTCategory =
  | 'all'
  | 'zain'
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
  source: 'rss' | 'youtube-api' | 'cache';
  fromCache?: boolean;
  offlineFallback?: boolean;
}

export const ISLAMIYAT_YT_CATEGORY_META: Array<{ id: IslamiyatYTCategory; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'zain', label: 'الشيخ زين خير الله' },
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
 * 21 verified official Islamic YouTube channels tested live via Atom RSS (HTTP 200).
 * Starts with Sheikh Zain Khairallah (Libya) as requested.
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
    // Sensible initial subscriptions featuring Sheikh Zain Khairallah and major scholars
    return [
      'UCGQbOgvYf1sYCm4eIRCis5A',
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
      videos: data.videos.slice(0, 320),
    },
  });
}

function getIslamiyatApiBase(): string {
  const envBase = (import.meta.env.VITE_MEDIA_API_BASE || '').trim().replace(/\/+$/, '');
  if (envBase) return envBase;
  return '';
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

  const base = getIslamiyatApiBase();
  const params = new URLSearchParams();
  if (force) params.set('force', '1');
  if (options?.channelIds && options.channelIds.length > 0) {
    params.set('channelIds', options.channelIds.join(','));
  }
  const url = `${base}/api/islamiyat/feed${params.toString() ? `?${params.toString()}` : ''}`;

  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      videos?: YouTubeVideoItem[];
      syncedAt?: string;
      totalChannels?: number;
      source?: 'rss' | 'youtube-api';
    };
    const videos = Array.isArray(json.videos) ? json.videos.filter(isIslamicVideoSafe) : [];
    const payload: YouTubeFeedResponse = {
      videos,
      syncedAt: json.syncedAt || new Date().toISOString(),
      totalChannels: json.totalChannels || VERIFIED_YOUTUBE_CHANNELS.length,
      source: json.source || 'rss',
      fromCache: false,
    };
    if (isFull && videos.length > 0) {
      saveCachedFeed(payload);
    }
    return payload;
  } catch {
    if (cached) {
      return {
        ...cached.data,
        videos: cached.data.videos.filter(isIslamicVideoSafe),
        source: 'cache',
        fromCache: true,
        offlineFallback: true,
      };
    }
    return {
      videos: [],
      syncedAt: new Date().toISOString(),
      totalChannels: VERIFIED_YOUTUBE_CHANNELS.length,
      source: 'rss',
      offlineFallback: true,
    };
  }
}

export async function searchYouTubeIslamiyatRemote(query: string): Promise<YouTubeVideoItem[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const base = getIslamiyatApiBase();
  try {
    const resp = await fetch(`${base}/api/islamiyat/search?q=${encodeURIComponent(q)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return [];
    const json = (await resp.json()) as { videos?: YouTubeVideoItem[] };
    return Array.isArray(json.videos) ? json.videos.filter(isIslamicVideoSafe) : [];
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
