export type IslamiyatCategory =
  | 'all'
  | 'tafseer'
  | 'khutab'
  | 'seerah'
  | 'tajweed'
  | 'series'
  | 'offline'
  | 'favorites';

export interface IslamicScholar {
  id: string;
  name: string;
  seriesTitle: string;
  category: 'tafseer' | 'khutab' | 'seerah' | 'tajweed' | 'series';
  description: string;
  badge?: string;
  letter: string;
  estimatedCount: number;
  identifiers: string[];
  accent: 'primary' | 'gold';
  /** Optional regex matched against raw filename/title to filter mixed archive collections */
  fileFilter?: string;
  /** Optional country/origin label shown softly in card metadata */
  origin?: string;
}

export interface VideoQualityOption {
  id: string;
  label: string;
  shortLabel: string;
  kind: 'video' | 'audio';
  height?: number;
  url: string;
  sizeBytes?: number;
  fileName: string;
}

export interface IslamicEpisode {
  id: string;
  title: string;
  scholarName: string;
  scholarId: string;
  identifier: string;
  thumbnailUrl: string;
  durationSec?: number;
  qualities: VideoQualityOption[];
}

export interface OnlineScholarSearchResult {
  identifier: string;
  title: string;
  creator?: string;
  downloads: number;
  thumbnailUrl?: string;
}

const EPISODES_CACHE_PREFIX = 'fareed_islamiyat_eps_v2_';
const FAVORITES_KEY = 'fareed_islamiyat_favs_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export function getArchiveThumbnailUrl(identifier: string): string {
  return `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
}

/**
 * Curated & live-verified Internet Archive Arabic Islamic video lectures,
 * tafsir, khutab, tajweed, and religious series with real multi-resolution MP4/MP3 derivatives.
 */
export const SCHOLARS_CATALOG: IslamicScholar[] = [
  {
    id: 'amjad-samir',
    name: 'الشيخ أمجد سمير',
    seriesTitle: 'رقائق وتأملات ودروس الفقه والقرآن',
    category: 'series',
    description: 'أكثر من 80 حلقة مرئية وصوتية بجودتين عالية ومتوسطة وMP3 في تزكية النفوس وتدبر السور',
    badge: 'فيديو HD + MP3',
    letter: 'أ',
    estimatedCount: 82,
    identifiers: [
      'media-way2allah-_3375_202512',
      'media-way2allah-_3376_202512',
      'media-way2allah-_3377_202512',
      'media-way2allah-_3378_20251226',
      'media-way2allah-_3379',
      'media-way2allah-_3381_202512',
      'media-way2allah-_3383',
    ],
    accent: 'gold',
  },
  {
    id: 'nour-eldin-misallati',
    name: 'الشيخ نور الدين المسلاتي',
    seriesTitle: 'المكتبة الليبية — قالون عن نافع',
    category: 'tafseer',
    description: '70 تلاوة خاشعة ومقاطع مختارة لإمام وخطيب جامع حركات في طرابلس بليبيا',
    badge: 'ليبيا · قالون',
    letter: 'ن',
    origin: 'ليبيا',
    estimatedCount: 70,
    identifiers: ['20230827_20230827_0937'],
    accent: 'primary',
  },
  {
    id: 'amr-nour-eldin',
    name: 'د. عمرو نور الدين',
    seriesTitle: 'حكمة رسول الله ودلائل النبوة',
    category: 'khutab',
    description: 'حلقات مرئية منتقاة في السيرة النبوية ودلائل النبوة والردود العلمية',
    badge: 'فيديو + صوت',
    letter: 'ع',
    estimatedCount: 12,
    identifiers: ['media-way2allah-_199', 'media-way2allah-59347'],
    fileFilter: '(3mrw|amr|نور\\s*الدين|nwr_alden)',
    accent: 'gold',
  },
  {
    id: 'shaarawi',
    name: 'الشيخ محمد متولي الشعراوي',
    seriesTitle: 'خواطر وتفسير الشعراوي كاملًا',
    category: 'tafseer',
    description: 'أكثر من ألف حلقة مرئية كاملة لتفسير القرآن الكريم بصوت إمام الدعاة',
    badge: 'الأكثر مشاهدة',
    letter: 'ش',
    estimatedCount: 1111,
    identifiers: ['movie-tafseer-alsha3rawi-video-full'],
    accent: 'gold',
  },
  {
    id: 'samarrai',
    name: 'أ.د. فاضل السامرائي',
    seriesTitle: 'لمسات بيانية (FHD)',
    category: 'tafseer',
    description: 'حلقات برنامج لمسات بيانية مرتبة بجودات متعددة تصل إلى 1080p وMP3',
    badge: 'جودة 1080p',
    letter: 'س',
    estimatedCount: 390,
    identifiers: ['LmsatEpisodes'],
    accent: 'primary',
  },
  {
    id: 'nabulsi',
    name: 'د. محمد راتب النابلسي',
    seriesTitle: 'أسماء الله الحسنى',
    category: 'tafseer',
    description: 'سلسلة كاملة من الحلقات المرئية والصوتية في شرح أسماء الله الحسنى',
    badge: 'فيديو + صوت',
    letter: 'ن',
    estimatedCount: 200,
    identifiers: ['Asma2o_LLAHI_L7osna'],
    accent: 'gold',
  },
  {
    id: 'ayman-suwaid',
    name: 'د. أيمن رشدي سويد',
    seriesTitle: 'أحكام تجويد القرآن كاملًا',
    category: 'tajweed',
    description: 'شرح مرئي منهجي ومصور لمخارج الحروف وأحكام التجويد كاملة',
    badge: 'تجويد وإتقان',
    letter: 'أ',
    estimatedCount: 108,
    identifiers: ['tagweed_713'],
    accent: 'primary',
  },
  {
    id: 'omar-abdulkafi',
    name: 'د. عمر عبد الكافي',
    seriesTitle: 'سلسلة الوعد الحق',
    category: 'series',
    description: 'حلقات مرئية مؤثرة حول الدار الآخرة وحسن الخاتمة والإيمانيات',
    badge: 'سلسلة كاملة',
    letter: 'ع',
    estimatedCount: 40,
    identifiers: ['Al_Waad_Hak'],
    accent: 'primary',
  },
  {
    id: 'nabil-awadi',
    name: 'الشيخ نبيل العوضي',
    seriesTitle: 'السيرة النبوية',
    category: 'seerah',
    description: 'سلسلة السيرة النبوية العطرة بأسلوب قصصي مؤثر ومشوق',
    badge: 'سيرة نبوية',
    letter: 'ع',
    estimatedCount: 30,
    identifiers: ['way2sona_20160209_2252'],
    accent: 'gold',
  },
  {
    id: 'khamis',
    name: 'الشيخ عثمان الخميس',
    seriesTitle: 'فقه ودروس من القلب إلى القلب',
    category: 'khutab',
    description: 'محاضرات وفتاوى مرئية وصوتية في العقيدة والفقه وأحكام الأسرة',
    letter: 'خ',
    estimatedCount: 62,
    identifiers: ['all-islamic-106'],
    accent: 'primary',
  },
  {
    id: 'kishk',
    name: 'الشيخ عبد الحميد كشك',
    seriesTitle: 'المكتبة الكاملة للخطب والمواعظ',
    category: 'khutab',
    description: 'مئات الخطب والمواعظ الخالدة لأسد المنابر رحمه الله (فيديو وصوت)',
    badge: 'تراث الخطب',
    letter: 'ك',
    estimatedCount: 254,
    identifiers: ['Kichek_uP_bY_mUSLEm'],
    accent: 'gold',
  },
  {
    id: 'khalid-rashed',
    name: 'الشيخ خالد الراشد',
    seriesTitle: 'موسوعة المحاضرات والخطب',
    category: 'khutab',
    description: '200 محاضرة وخطبة مؤثرة ومواعظ خاشعة للشيخ خالد الراشد',
    badge: 'خطب مؤثرة',
    letter: 'ر',
    estimatedCount: 200,
    identifiers: ['Khalid.Al-Rashid.01'],
    accent: 'primary',
  },
  {
    id: 'yaqoub',
    name: 'الشيخ محمد حسين يعقوب',
    seriesTitle: 'مقاطع ومحاضرات دعوية',
    category: 'khutab',
    description: 'دروس ومقاطع مرئية إيمانية وتزكية للنفوس',
    letter: 'ي',
    estimatedCount: 6,
    identifiers: ['Islamic_Tape-882_uP_bY_mUSLEm'],
    accent: 'primary',
  },
  {
    id: 'arifi',
    name: 'الشيخ محمد العريفي',
    seriesTitle: 'سلسلة نهاية العالم',
    category: 'series',
    description: 'حلقات مرئية ومسموعة في أشراط الساعة وعلامات القيامة',
    letter: 'ع',
    estimatedCount: 3,
    identifiers: ['xboxgamer-433'],
    accent: 'primary',
  },
  {
    id: 'qarni',
    name: 'د. عائض القرني',
    seriesTitle: 'تاريخنا وسيرة الصحابة',
    category: 'seerah',
    description: 'حلقات مرئية في تاريخ الصحابة الكرام وسيرة الصديق رضي الله عنه',
    letter: 'ق',
    estimatedCount: 3,
    identifiers: ['xboxgamer-221'],
    accent: 'gold',
  },
  {
    id: 'hosny',
    name: 'مصطفى حسني',
    seriesTitle: 'برنامج الكنز المفقود',
    category: 'series',
    description: 'حلقات مرئية وصوتية في الأخلاق وتطوير النفس والقرب من الله',
    badge: 'فيديو + صوت',
    letter: 'م',
    estimatedCount: 28,
    identifiers: ['Alkanz_Almaf9od'],
    accent: 'gold',
  },
  {
    id: 'khawater',
    name: 'أحمد الشقيري',
    seriesTitle: 'سلسلة خواطر (الموسم الخامس)',
    category: 'series',
    description: '30 حلقة مرئية وصوتية ملهمة حول الإحسان وبناء الأمة',
    badge: 'فيديو + صوت',
    letter: 'ش',
    estimatedCount: 30,
    identifiers: ['Khawater_5'],
    accent: 'primary',
  },
  {
    id: 'qisas-anbiya',
    name: 'قصص الأنبياء',
    seriesTitle: 'السلسلة المرئية الكاملة',
    category: 'seerah',
    description: 'حلقات مرئية ممتعة تحكي قصص الأنبياء والرسل عليهم السلام',
    badge: 'قصص الأنبياء',
    letter: 'ق',
    estimatedCount: 10,
    identifiers: ['alaqsa_01_201605'],
    accent: 'gold',
  },
  {
    id: 'afasy-video',
    name: 'الشيخ مشاري راشد العفاسي',
    seriesTitle: 'الختمة المرئية الكاملة (30 جزء)',
    category: 'tafseer',
    description: 'الختمة المرئية الكاملة لكتاب الله من قناة المجد الفضائية',
    badge: 'ختمة مرئية',
    letter: 'م',
    estimatedCount: 30,
    identifiers: ['mashary-al3afasy---30--part-by-almagd-chanal--video-reeding-quran-____telawat-'],
    accent: 'primary',
  },
  {
    id: 'shouman',
    name: 'د. حازم شومان',
    seriesTitle: 'محاضرات وفضفضة إيمانية',
    category: 'khutab',
    description: 'دروس مرئية مؤثرة للشباب والثبات على الطاعة',
    letter: 'ش',
    estimatedCount: 2,
    identifiers: ['all-islamic-398'],
    accent: 'primary',
  },
];

export const ISLAMIYAT_CATEGORY_LABELS: Record<IslamiyatCategory, string> = {
  all: 'الكل',
  tafseer: 'تفسير وتدبر',
  khutab: 'خطب ودروس',
  seerah: 'سيرة وقصص الأنبياء',
  tajweed: 'تجويد القرآن',
  series: 'برامج وحلقات',
  offline: 'المحفوظة بدون نت',
  favorites: 'المفضلة',
};

function toArabicNum(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)] || d);
}

function parseDurationSec(raw?: string | number): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw);
  const s = String(raw).trim();
  if (!s) return undefined;
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return n > 0 ? Math.round(n) : undefined;
  }
  const parts = s.split(':').map((p) => Number(p));
  if (parts.some((p) => !Number.isFinite(p))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

function buildArchiveUrl(identifier: string, fileName: string): string {
  const encoded = fileName
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${encoded}`;
}

function stripExtensionAndDerivative(name: string): { baseKey: string; tier?: 'high' | 'med' | 'low' } {
  let tier: 'high' | 'med' | 'low' | undefined;
  let s = name
    .replace(/\.(mp4|mp3|ogv|mkv|webm)$/i, '')
    .replace(/\.ia$/i, '');

  if (/[_-]high$/i.test(s)) {
    tier = 'high';
    s = s.replace(/[_-]high$/i, '');
  } else if (/[_-]med$/i.test(s)) {
    tier = 'med';
    s = s.replace(/[_-]med$/i, '');
  } else if (/[_-]low$/i.test(s)) {
    tier = 'low';
    s = s.replace(/[_-]low$/i, '');
  }

  s = s
    .replace(/[_-]?(1080|720|480|360|240)p?$/i, '')
    .replace(/[_-]?(512|256|128)kb?$/i, '')
    .trim();
  return { baseKey: s, tier };
}

/**
 * Extracts readable Arabic episode names from HTML descriptions like way2allah archives.
 */
function extractArabicTitlesFromDescription(description?: string | string[]): string[] {
  if (!description) return [];
  const raw = Array.isArray(description) ? description.join('\n') : description;
  const plain = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|tr|p|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&');
  const lines = plain.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const titles: string[] = [];
  for (const line of lines) {
    if (!/\.mp4|\.mp3/i.test(line)) continue;
    const match = line.match(/(.+?)\.(mp4|mp3)/i);
    if (!match) continue;
    const candidate = match[1]
      .replace(/^\\+/, '')
      .replace(/\s*[_-](high|med|low)\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (/[\u0600-\u06FF]/.test(candidate) && candidate.length >= 4 && candidate.length <= 130) {
      titles.push(candidate);
    }
  }
  return titles;
}

function cleanEpisodeTitle(
  baseKey: string,
  scholarName: string,
  index: number,
  metaTitle?: string,
  descHint?: string
): string {
  const candidates = [metaTitle || '', baseKey];
  for (const raw of candidates) {
    let decoded = raw;
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // keep raw
    }
    const cleaned = decoded
      .replace(/y2mate\.com\s*[-_–]?\s*/gi, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/[-–]+\s*$/, '')
      .replace(/Listen to this/gi, '')
      .trim();

    if (/[\u0600-\u06FF]/.test(cleaned) && !cleaned.includes('\uFFFD') && cleaned.length >= 3) {
      return cleaned;
    }
  }

  if (descHint) {
    return descHint;
  }

  // Readable Arabic fallback for transliterated filenames
  const epMatch = baseKey.match(/(\d{1,4})/);
  if (epMatch) {
    return `الحلقة ${toArabicNum(Number(epMatch[1]))} — ${scholarName}`;
  }
  return `درس ${toArabicNum(index + 1)} — ${scholarName}`;
}

interface ArchiveFileEntry {
  name?: string;
  title?: string;
  format?: string;
  height?: string | number;
  width?: string | number;
  length?: string | number;
  size?: string | number;
}

interface CachedEpisodesPayload {
  savedAt: number;
  episodes: IslamicEpisode[];
}

function readCachedEpisodes(cacheId: string): IslamicEpisode[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${EPISODES_CACHE_PREFIX}${cacheId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEpisodesPayload;
    if (!parsed || !Array.isArray(parsed.episodes) || parsed.episodes.length === 0) return null;
    if (Date.now() - (parsed.savedAt || 0) > CACHE_TTL_MS) return null;
    return parsed.episodes;
  } catch {
    return null;
  }
}

function writeCachedEpisodes(cacheId: string, episodes: IslamicEpisode[]): void {
  if (typeof window === 'undefined' || episodes.length === 0) return;
  try {
    const payload: CachedEpisodesPayload = {
      savedAt: Date.now(),
      episodes: episodes.slice(0, 350),
    };
    window.localStorage.setItem(`${EPISODES_CACHE_PREFIX}${cacheId}`, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

function qualityLabel(
  kind: 'video' | 'audio',
  height?: number,
  tier?: 'high' | 'med' | 'low'
): { label: string; shortLabel: string; rankHeight: number } {
  if (kind === 'audio') {
    return { label: 'صوت فقط (MP3)', shortLabel: 'MP3', rankHeight: 0 };
  }
  if (height && height >= 1000) {
    return { label: 'جودة فائقة (1080p HD)', shortLabel: '1080p', rankHeight: height };
  }
  if (height && height >= 700) {
    return { label: 'جودة عالية (720p HD)', shortLabel: '720p', rankHeight: height };
  }
  if (height && height >= 450) {
    return { label: 'جودة متوسطة (480p SD)', shortLabel: '480p', rankHeight: height };
  }
  if (height && height >= 320) {
    return { label: 'جودة اقتصادية (360p)', shortLabel: '360p', rankHeight: height };
  }
  if (height && height > 0) {
    return { label: `توفير البيانات (${height}p)`, shortLabel: `${height}p`, rankHeight: height };
  }
  if (tier === 'high') {
    return { label: 'فيديو جودة عالية (HD)', shortLabel: 'HD', rankHeight: 720 };
  }
  if (tier === 'med') {
    return { label: 'فيديو جودة متوسطة (SD)', shortLabel: 'SD', rankHeight: 480 };
  }
  if (tier === 'low') {
    return { label: 'فيديو لتوفير البيانات', shortLabel: '360p', rankHeight: 360 };
  }
  return { label: 'فيديو (MP4)', shortLabel: 'MP4', rankHeight: 480 };
}

async function fetchWithTimeout(
  url: string,
  callerSignal?: AbortSignal,
  timeoutMs = 15000
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  if (!controller) {
    return fetch(url, callerSignal ? { signal: callerSignal } : undefined);
  }
  const onAbort = () => controller.abort();
  if (callerSignal?.aborted) {
    controller.abort();
  } else if (callerSignal) {
    callerSignal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onAbort);
  }
}

async function fetchIdentifierEpisodes(
  identifier: string,
  scholarName: string,
  scholarId: string,
  options: { signal?: AbortSignal; fileFilter?: string } = {}
): Promise<IslamicEpisode[]> {
  const res = await fetchWithTimeout(
    `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
    options.signal,
    15000
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as {
    metadata?: { description?: string | string[] };
    files?: ArchiveFileEntry[];
  };
  const files = Array.isArray(data?.files) ? data.files : [];
  const descTitles = extractArabicTitlesFromDescription(data?.metadata?.description);
  const filterRe = options.fileFilter ? new RegExp(options.fileFilter, 'i') : null;

  const mediaFiles = files.filter((f) => {
    const name = String(f.name || '').toLowerCase();
    if (!((name.endsWith('.mp4') || name.endsWith('.mp3')) && !name.startsWith('__'))) {
      return false;
    }
    if (filterRe) {
      const hay = `${f.name || ''} ${f.title || ''}`;
      return filterRe.test(hay);
    }
    return true;
  });

  // Group derivatives (1080p, 720p, high, med, low, MP3) by normalized episode base key
  const grouped = new Map<
    string,
    { durationSec?: number; metaTitle?: string; qualities: Array<VideoQualityOption & { isIa?: boolean; rankHeight: number }> }
  >();

  for (const f of mediaFiles) {
    const fileName = String(f.name || '');
    const lower = fileName.toLowerCase();
    const isMp4 = lower.endsWith('.mp4');
    const isIa = lower.endsWith('.ia.mp4');
    const { baseKey, tier } = stripExtensionAndDerivative(fileName);
    const heightNum = Number(f.height || 0);
    const height = isMp4 && Number.isFinite(heightNum) && heightNum > 0 ? heightNum : undefined;
    const sizeNum = Number(f.size || 0);
    const sizeBytes = Number.isFinite(sizeNum) && sizeNum > 0 ? sizeNum : undefined;
    const durationSec = parseDurationSec(f.length);
    const { label, shortLabel, rankHeight } = qualityLabel(isMp4 ? 'video' : 'audio', height, tier);

    const entry = grouped.get(baseKey) || { durationSec: undefined, metaTitle: undefined, qualities: [] };
    if (!entry.durationSec && durationSec) entry.durationSec = durationSec;
    if (!entry.metaTitle && f.title && /[\u0600-\u06FF]/.test(String(f.title))) {
      entry.metaTitle = String(f.title);
    }

    const dupKey = isMp4 ? `v-${shortLabel}` : 'a-mp3';
    const existingIdx = entry.qualities.findIndex((q) => q.id === dupKey);
    const candidate = {
      id: dupKey,
      label,
      shortLabel,
      kind: (isMp4 ? 'video' : 'audio') as 'video' | 'audio',
      height: height ?? (isMp4 ? rankHeight : undefined),
      url: buildArchiveUrl(identifier, fileName),
      sizeBytes,
      fileName,
      isIa,
      rankHeight,
    };

    if (existingIdx < 0) {
      entry.qualities.push(candidate);
    } else if (entry.qualities[existingIdx].isIa && !isIa) {
      // Prefer canonical .mp4 over duplicate .ia.mp4 derivative
      entry.qualities[existingIdx] = candidate;
    }
    grouped.set(baseKey, entry);
  }

  const thumbUrl = getArchiveThumbnailUrl(identifier);
  const episodes: IslamicEpisode[] = [];
  let idx = 0;
  for (const [baseKey, info] of grouped.entries()) {
    if (info.qualities.length === 0) continue;
    // Sort highest video resolution first, audio MP3 last
    info.qualities.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'video' ? -1 : 1;
      return b.rankHeight - a.rankHeight;
    });
    const cleanQualities: VideoQualityOption[] = info.qualities.map(
      ({ isIa: _isIa, rankHeight: _rh, ...rest }) => rest
    );
    const descHint = descTitles[idx];
    episodes.push({
      id: `${identifier}::${idx}::${baseKey}`,
      title: cleanEpisodeTitle(baseKey, scholarName, idx, info.metaTitle, descHint),
      scholarName,
      scholarId,
      identifier,
      thumbnailUrl: thumbUrl,
      durationSec: info.durationSec,
      qualities: cleanQualities,
    });
    idx++;
  }

  return episodes;
}

export async function fetchScholarEpisodes(
  scholar: IslamicScholar,
  options: { force?: boolean; signal?: AbortSignal } = {}
): Promise<{ episodes: IslamicEpisode[]; fromCache: boolean }> {
  if (!options.force) {
    const cached = readCachedEpisodes(scholar.id);
    if (cached && cached.length > 0) return { episodes: cached, fromCache: true };
  }

  const all: IslamicEpisode[] = [];
  const settled = await Promise.allSettled(
    scholar.identifiers.map(async (ident) => {
      const eps = await fetchIdentifierEpisodes(ident, scholar.name, scholar.id, {
        signal: options.signal,
        fileFilter: scholar.fileFilter,
      });
      return eps;
    })
  );

  for (let i = 0; i < settled.length; i++) {
    const r = settled[i];
    if (r.status === 'fulfilled') {
      all.push(...r.value);
    } else if (!options.signal?.aborted) {
      console.warn('[islamiyatApi] identifier failed:', scholar.identifiers[i], r.reason);
    }
  }

  if (options.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (all.length === 0) {
    const fallback = readCachedEpisodes(scholar.id);
    if (fallback && fallback.length > 0) return { episodes: fallback, fromCache: true };
    throw new Error('لم يتم العثور على حلقات أو محاضرات متاحة الآن.');
  }

  writeCachedEpisodes(scholar.id, all);
  return { episodes: all, fromCache: false };
}

export async function fetchCustomVideoCollection(
  identifier: string,
  title: string,
  creator?: string,
  signal?: AbortSignal
): Promise<IslamicEpisode[]> {
  const cached = readCachedEpisodes(`ext_${identifier}`);
  if (cached && cached.length > 0) return cached;
  const eps = await fetchIdentifierEpisodes(identifier, creator || title, `ext_${identifier}`, {
    signal,
  });
  if (eps.length > 0) writeCachedEpisodes(`ext_${identifier}`, eps);
  return eps;
}

/**
 * Live deep search across archive.org for Arabic Islamic video lectures, khutab, and series.
 */
export async function searchArchiveIslamicVideos(
  rawQuery: string,
  signal?: AbortSignal
): Promise<OnlineScholarSearchResult[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  const safe = q.replace(/["'()]/g, ' ').trim();
  const query = `mediatype:movies AND (${safe}) AND (الشيخ OR خطبة OR درس OR تفسير OR السيرة OR محاضرة OR إسلامي OR اسلامي OR حلقات OR فتاوى OR تدبر OR رقائق)`;
  const params = new URLSearchParams();
  params.set('q', query);
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.append('fl[]', 'downloads');
  params.append('sort[]', 'downloads desc');
  params.set('rows', '20');
  params.set('output', 'json');

  const res = await fetchWithTimeout(
    `https://archive.org/advancedsearch.php?${params.toString()}`,
    signal,
    15000
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as {
    response?: {
      docs?: Array<{
        identifier?: string;
        title?: string;
        creator?: string | string[];
        downloads?: number;
      }>;
    };
  };
  const docs = data?.response?.docs || [];
  return docs
    .filter((d) => Boolean(d.identifier && d.title))
    .map((d) => {
      const id = String(d.identifier);
      return {
        identifier: id,
        title: String(d.title),
        creator: Array.isArray(d.creator) ? d.creator[0] : d.creator,
        downloads: Number(d.downloads || 0),
        thumbnailUrl: getArchiveThumbnailUrl(id),
      };
    });
}

export function loadFavoriteScholarIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteScholarIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}
