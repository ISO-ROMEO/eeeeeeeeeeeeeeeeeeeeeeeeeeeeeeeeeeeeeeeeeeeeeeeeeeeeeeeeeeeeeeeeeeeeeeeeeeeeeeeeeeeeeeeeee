import { getShareableAppUrl, shareContent } from '../platform';
import { toArabicDigits } from './arabicNumbers';

export const APP_SCHEME = 'com.isoromeo.faridhussain.reader';
export const APP_DOWNLOAD_PATH = `${import.meta.env.BASE_URL || '/'}download.html`;

const YT_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

export type UniversalSharePayload =
  | {
      type: 'ayah';
      surahNumber: number;
      ayahNumber: number;
      surahName?: string;
      text?: string;
    }
  | {
      type: 'surah';
      surahNumber: number;
      surahName?: string;
    }
  | {
      type: 'video';
      videoId?: string;
      url?: string;
      title?: string;
      author?: string;
    }
  | {
      type: 'nasheed';
      title?: string;
      author?: string;
      videoId?: string;
      audioUrl?: string;
      identifier?: string;
    }
  | {
      type: 'reel';
      id: string;
      title?: string;
      author?: string;
    }
  | {
      type: 'dua';
      id?: string;
      title?: string;
      text?: string;
      source?: string;
      categoryLabel?: string;
    }
  | {
      type: 'azkar';
      id?: string;
      categoryId?: string;
      title?: string;
      text?: string;
      source?: string;
    }
  | {
      type: 'link';
      url: string;
      title?: string;
      description?: string;
    };

export function clampShareText(raw: string | undefined, maxLen = 600): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

export function isValidYouTubeId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return YT_ID_RE.test(trimmed) ? trimmed : null;
}

export function extractYouTubeId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const direct = isValidYouTubeId(raw);
  if (direct) return direct;
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      return isValidYouTubeId(parsed.pathname.replace(/^\/+/, '').split('/')[0]);
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v) return isValidYouTubeId(v);
      const parts = parsed.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live' || p === 'v');
      if (idx >= 0 && parts[idx + 1]) return isValidYouTubeId(parts[idx + 1]);
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Strictly accepts only valid HTTPS URLs to prevent javascript:, data:, or unsafe redirects.
 */
export function sanitizeSafeHttpsUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatShareHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function toSafeQueryParams(item: UniversalSharePayload): URLSearchParams {
  const params = new URLSearchParams();
  switch (item.type) {
    case 'ayah': {
      params.set('surah', String(Math.min(114, Math.max(1, Math.floor(item.surahNumber)))));
      params.set('ayah', String(Math.max(1, Math.floor(item.ayahNumber))));
      return params;
    }
    case 'surah': {
      params.set('type', 'surah');
      params.set('surah', String(Math.min(114, Math.max(1, Math.floor(item.surahNumber)))));
      return params;
    }
    case 'video': {
      params.set('type', 'video');
      const ytId = extractYouTubeId(item.videoId) || extractYouTubeId(item.url);
      if (ytId) {
        params.set('v', ytId);
      } else {
        const safeUrl = sanitizeSafeHttpsUrl(item.url);
        if (safeUrl) params.set('u', safeUrl);
      }
      const title = clampShareText(item.title, 160);
      const author = clampShareText(item.author, 100);
      if (title) params.set('t', title);
      if (author) params.set('a', author);
      return params;
    }
    case 'nasheed': {
      params.set('type', 'nasheed');
      const ytId = extractYouTubeId(item.videoId);
      if (ytId) params.set('v', ytId);
      const safeAudio = sanitizeSafeHttpsUrl(item.audioUrl);
      if (safeAudio) params.set('u', safeAudio);
      if (item.identifier?.trim()) params.set('id', clampShareText(item.identifier, 120));
      const title = clampShareText(item.title, 160);
      const author = clampShareText(item.author, 100);
      if (title) params.set('t', title);
      if (author) params.set('a', author);
      return params;
    }
    case 'reel': {
      params.set('type', 'reel');
      params.set('id', item.id.trim());
      return params;
    }
    case 'dua': {
      params.set('type', 'dua');
      if (item.id?.trim()) params.set('id', clampShareText(item.id, 100));
      const title = clampShareText(item.title, 120);
      const text = clampShareText(item.text, 520);
      const source = clampShareText(item.source, 120);
      if (title) params.set('t', title);
      // Include text fallback for dynamically generated / custom duas
      if (text && !item.id?.trim()) params.set('txt', text);
      else if (text && item.id?.startsWith('custom_')) params.set('txt', text);
      if (source && (!item.id?.trim() || item.id?.startsWith('custom_'))) {
        params.set('s', source);
      }
      return params;
    }
    case 'azkar': {
      params.set('type', 'azkar');
      if (item.categoryId?.trim()) params.set('cat', clampShareText(item.categoryId, 60));
      if (item.id?.trim()) params.set('id', clampShareText(item.id, 100));
      const title = clampShareText(item.title, 120);
      const text = clampShareText(item.text, 520);
      const source = clampShareText(item.source, 120);
      if (title) params.set('t', title);
      // Only embed full text when ID might be custom / not bundled locally
      if (text && (!item.id?.trim() || item.id?.startsWith('custom_'))) {
        params.set('txt', text);
      }
      if (source && (!item.id?.trim() || item.id?.startsWith('custom_'))) {
        params.set('s', source);
      }
      return params;
    }
    case 'link': {
      params.set('type', 'link');
      const safeUrl = sanitizeSafeHttpsUrl(item.url);
      if (safeUrl) params.set('u', safeUrl);
      const title = clampShareText(item.title, 160);
      const desc = clampShareText(item.description, 260);
      if (title) params.set('t', title);
      if (desc) params.set('d', desc);
      return params;
    }
  }
}

export function buildUniversalShareQuery(item: UniversalSharePayload): string {
  return toSafeQueryParams(item).toString();
}

export function buildUniversalShareUrl(item: UniversalSharePayload): string {
  return getShareableAppUrl(buildUniversalShareQuery(item));
}

export function buildUniversalShareRoute(item: UniversalSharePayload): string {
  if (item.type === 'ayah') {
    const s = Math.min(114, Math.max(1, Math.floor(item.surahNumber)));
    const a = Math.max(1, Math.floor(item.ayahNumber));
    return `/ayah/${s}/${a}`;
  }
  if (item.type === 'reel') {
    return `/reels?id=${encodeURIComponent(item.id.trim())}`;
  }
  return `/shared?${buildUniversalShareQuery(item)}`;
}

export function buildUniversalAppSchemeUrl(item: UniversalSharePayload): string {
  if (item.type === 'ayah') {
    const s = Math.min(114, Math.max(1, Math.floor(item.surahNumber)));
    const a = Math.max(1, Math.floor(item.ayahNumber));
    return `${APP_SCHEME}://ayah/${s}/${a}`;
  }
  if (item.type === 'reel') {
    return `${APP_SCHEME}://reels?id=${encodeURIComponent(item.id.trim())}`;
  }
  return `${APP_SCHEME}://shared?${buildUniversalShareQuery(item)}`;
}

export function parseUniversalShareParams(searchParams: URLSearchParams): UniversalSharePayload | null {
  const rawType = (searchParams.get('type') || searchParams.get('share') || '').trim().toLowerCase();

  // Backward compatible ?surah=X&ayah=Y links
  if (!rawType) {
    const s = Number(searchParams.get('surah'));
    const a = Number(searchParams.get('ayah'));
    if (Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(a) && a >= 1) {
      return { type: 'ayah', surahNumber: s, ayahNumber: a };
    }
    return null;
  }

  switch (rawType) {
    case 'ayah': {
      const s = Number(searchParams.get('surah'));
      const a = Number(searchParams.get('ayah'));
      if (Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(a) && a >= 1) {
        return { type: 'ayah', surahNumber: s, ayahNumber: a };
      }
      return null;
    }
    case 'surah': {
      const s = Number(searchParams.get('surah'));
      if (Number.isInteger(s) && s >= 1 && s <= 114) {
        return {
          type: 'surah',
          surahNumber: s,
          surahName: clampShareText(searchParams.get('t') || undefined, 80) || undefined,
        };
      }
      return null;
    }
    case 'video':
    case 'islamiyat': {
      const videoId =
        isValidYouTubeId(searchParams.get('v')) || extractYouTubeId(searchParams.get('u')) || undefined;
      const safeUrl = sanitizeSafeHttpsUrl(searchParams.get('u')) || undefined;
      if (!videoId && !safeUrl) return null;
      return {
        type: 'video',
        videoId,
        url: safeUrl,
        title: clampShareText(searchParams.get('t') || undefined, 160) || undefined,
        author: clampShareText(searchParams.get('a') || undefined, 100) || undefined,
      };
    }
    case 'nasheed': {
      const videoId =
        isValidYouTubeId(searchParams.get('v')) || extractYouTubeId(searchParams.get('u')) || undefined;
      const audioUrl = sanitizeSafeHttpsUrl(searchParams.get('u')) || undefined;
      const identifier = clampShareText(searchParams.get('id') || undefined, 120) || undefined;
      const title = clampShareText(searchParams.get('t') || undefined, 160) || undefined;
      const author = clampShareText(searchParams.get('a') || undefined, 100) || undefined;
      if (!videoId && !audioUrl && !identifier && !title) return null;
      return { type: 'nasheed', videoId, audioUrl, identifier, title, author };
    }
    case 'reel': {
      const id = (searchParams.get('id') || '').trim();
      if (!id || id.length > 160) return null;
      return { type: 'reel', id };
    }
    case 'dua': {
      const id = clampShareText(searchParams.get('id') || undefined, 100) || undefined;
      const title = clampShareText(searchParams.get('t') || undefined, 120) || undefined;
      const text = clampShareText(searchParams.get('txt') || undefined, 600) || undefined;
      const source = clampShareText(searchParams.get('s') || undefined, 140) || undefined;
      if (!id && !text && !title) return null;
      return { type: 'dua', id, title, text, source };
    }
    case 'azkar': {
      const id = clampShareText(searchParams.get('id') || undefined, 100) || undefined;
      const categoryId = clampShareText(searchParams.get('cat') || undefined, 60) || undefined;
      const title = clampShareText(searchParams.get('t') || undefined, 120) || undefined;
      const text = clampShareText(searchParams.get('txt') || undefined, 600) || undefined;
      const source = clampShareText(searchParams.get('s') || undefined, 140) || undefined;
      if (!id && !text && !categoryId) return null;
      return { type: 'azkar', id, categoryId, title, text, source };
    }
    case 'link': {
      const url = sanitizeSafeHttpsUrl(searchParams.get('u'));
      if (!url) return null;
      return {
        type: 'link',
        url,
        title: clampShareText(searchParams.get('t') || undefined, 160) || undefined,
        description: clampShareText(searchParams.get('d') || undefined, 260) || undefined,
      };
    }
    default:
      return null;
  }
}

export function openInInstalledApp(item: UniversalSharePayload): void {
  if (typeof window === 'undefined') return;
  const schemeUrl = buildUniversalAppSchemeUrl(item);
  const start = Date.now();
  window.location.href = schemeUrl;
  window.setTimeout(() => {
    // If browser stayed visible, the app is likely not installed; offer download hub
    if (!document.hidden && Date.now() - start < 2400) {
      window.location.href = APP_DOWNLOAD_PATH;
    }
  }, 1500);
}

export function formatUniversalShareMessage(item: UniversalSharePayload): {
  title: string;
  text: string;
  url: string;
} {
  const url = buildUniversalShareUrl(item);
  switch (item.type) {
    case 'ayah': {
      const ref = item.surahName
        ? `سورة ${item.surahName} · الآية ${toArabicDigits(item.ayahNumber)}`
        : `سورة ${toArabicDigits(item.surahNumber)} · الآية ${toArabicDigits(item.ayahNumber)}`;
      const body = item.text ? `﴿ ${item.text.trim()} ﴾\n[${ref}]` : ref;
      return {
        title: ref,
        text: `${body}\nافتح الآية في تطبيق القارئ فريد حسين:`,
        url,
      };
    }
    case 'surah': {
      const label = item.surahName ? `سورة ${item.surahName}` : `سورة رقم ${toArabicDigits(item.surahNumber)}`;
      return {
        title: label,
        text: `استمع إلى ${label} وتصفحها في تطبيق القارئ فريد حسين:`,
        url,
      };
    }
    case 'video': {
      const title = item.title || 'مقطع إسلامي';
      const authorLine = item.author ? ` — ${item.author}` : '';
      return {
        title,
        text: `${title}${authorLine}\nشاهد المقطع داخل تطبيق القارئ فريد حسين:`,
        url,
      };
    }
    case 'nasheed': {
      const title = item.title || 'نشيد إسلامي';
      const authorLine = item.author ? ` — ${item.author}` : '';
      return {
        title,
        text: `${title}${authorLine}\nاستمع إلى النشيد داخل تطبيق القارئ فريد حسين:`,
        url,
      };
    }
    case 'reel': {
      const title = item.title || 'مقطع مِشكاة';
      const authorLine = item.author ? ` — ${item.author}` : '';
      return {
        title,
        text: `${title}${authorLine}\nشاهد المقطع في مِشكاة داخل تطبيق القارئ فريد حسين:`,
        url,
      };
    }
    case 'dua': {
      const title = item.title || 'دعاء مأثور';
      const parts = [title];
      if (item.text) parts.push(item.text.trim());
      if (item.source) parts.push(`(${item.source})`);
      parts.push('افتح الدعاء في تطبيق القارئ فريد حسين:');
      return {
        title,
        text: parts.join('\n\n'),
        url,
      };
    }
    case 'azkar': {
      const title = item.title || 'ذكر مأثور';
      const parts = [title];
      if (item.text) parts.push(item.text.trim());
      if (item.source) parts.push(`(${item.source})`);
      parts.push('افتح الذكر في تطبيق القارئ فريد حسين:');
      return {
        title,
        text: parts.join('\n\n'),
        url,
      };
    }
    case 'link': {
      const title = item.title || 'محتوى مشارك';
      const desc = item.description ? `\n${item.description}` : '';
      return {
        title,
        text: `${title}${desc}\nافتحه في تطبيق القارئ فريد حسين:`,
        url,
      };
    }
  }
}

export async function shareUniversalItem(
  item: UniversalSharePayload
): Promise<'shared' | 'copied' | 'failed'> {
  const payload = formatUniversalShareMessage(item);
  return shareContent(payload);
}
