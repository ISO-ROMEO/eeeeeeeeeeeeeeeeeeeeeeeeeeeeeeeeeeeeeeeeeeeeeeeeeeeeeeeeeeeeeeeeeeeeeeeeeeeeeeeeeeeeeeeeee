const ISLAMHOUSE_BASE = 'https://api3.islamhouse.com/v3/paV29H2gm56kvLP/main';

async function fetchWithTimeout(url: string, timeoutMs = 15000): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export type IslamicMediaType = 'books' | 'videos' | 'articles' | 'audios';

export interface IslamicLibraryAttachment {
  size: string;
  extensionType: string;
  description: string;
  url: string;
}

export interface IslamicLibraryAuthor {
  id: number;
  title: string;
}

export interface IslamicLibraryItem {
  id: string;
  title: string;
  description: string;
  fullDescription?: string;
  type: 'book' | 'article' | 'video' | 'audio';
  authors: IslamicLibraryAuthor[];
  attachments: IslamicLibraryAttachment[];
  pageUrl?: string;
  image?: string;
}

function normalizeAttachments(raw: unknown): IslamicLibraryAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((att) => {
      const a = att as {
        size?: unknown;
        extension_type?: unknown;
        description?: unknown;
        url?: unknown;
      };
      const url = typeof a?.url === 'string' && /^https:\/\//i.test(a.url) ? a.url : '';
      return {
        size: String(a?.size || '').trim(),
        extensionType: String(a?.extension_type || '').trim().toUpperCase(),
        description: String(a?.description || '').trim(),
        url,
      };
    })
    .filter((a) => Boolean(a.url));
}

function normalizeItem(raw: Record<string, unknown>, fallbackType: IslamicLibraryItem['type']): IslamicLibraryItem {
  const preparedBy = Array.isArray(raw.prepared_by) ? raw.prepared_by : [];
  const authors = preparedBy
    .map((p) => {
      const obj = p as { id?: unknown; title?: unknown };
      return {
        id: Number(obj?.id || 0),
        title: String(obj?.title || '').trim(),
      };
    })
    .filter((a) => a.title);

  const rawType = String(raw.type || '').toLowerCase();
  const type: IslamicLibraryItem['type'] =
    rawType.includes('book')
      ? 'book'
      : rawType.includes('video')
        ? 'video'
        : rawType.includes('audio')
          ? 'audio'
          : rawType.includes('article')
            ? 'article'
            : fallbackType;

  const img = typeof raw.image === 'string' && /^https:\/\//i.test(raw.image) ? raw.image : undefined;
  const pageUrl =
    typeof raw.url === 'string' && /^https:\/\//i.test(raw.url)
      ? raw.url
      : raw.id
        ? `https://islamhouse.com/ar/item/${encodeURIComponent(String(raw.id))}`
        : undefined;

  return {
    id: String(raw.id || ''),
    title: String(raw.title || '').trim(),
    description: String(raw.description || '').trim(),
    fullDescription: String(raw.full_description || '').trim() || undefined,
    type,
    authors,
    attachments: normalizeAttachments(raw.attachments),
    pageUrl,
    image: img,
  };
}

export async function fetchIslamHouseList(
  mediaType: IslamicMediaType,
  page = 1,
  limit = 20
): Promise<{ items: IslamicLibraryItem[]; totalPages: number; totalItems: number }> {
  const url = `${ISLAMHOUSE_BASE}/${mediaType}/ar/ar/${page}/${limit}/json`;
  const resp = await fetchWithTimeout(url, 15000);
  if (!resp.ok) {
    throw new Error('تعذّر تحميل محتوى المكتبة الإسلامية حاليًا.');
  }
  const raw = await resp.json();
  const dataArr = Array.isArray(raw?.data) ? raw.data : [];
  const fallbackType: IslamicLibraryItem['type'] =
    mediaType === 'books'
      ? 'book'
      : mediaType === 'videos'
        ? 'video'
        : mediaType === 'audios'
          ? 'audio'
          : 'article';

  const items = dataArr
    .filter((x: unknown): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map((row: Record<string, unknown>) => normalizeItem(row, fallbackType))
    .filter((item: IslamicLibraryItem) => item.id && item.title);

  const links = raw?.links || {};
  return {
    items,
    totalPages: Number(links.pages_number || 1),
    totalItems: Number(links.total_items || items.length),
  };
}

export async function fetchIslamHouseItemDetail(
  id: string,
  fallbackType: IslamicLibraryItem['type'] = 'book'
): Promise<IslamicLibraryItem | null> {
  const url = `${ISLAMHOUSE_BASE}/get-item/${encodeURIComponent(id)}/ar/json`;
  const resp = await fetchWithTimeout(url, 15000);
  if (!resp.ok) return null;
  const raw = await resp.json();
  if (!raw || typeof raw !== 'object') return null;
  return normalizeItem(raw as Record<string, unknown>, fallbackType);
}

let cachedLibrarySnapshot: Partial<Record<IslamicMediaType, IslamicLibraryItem[]>> | null = null;

export async function loadIslamicLibrarySnapshot(
  mediaType: IslamicMediaType
): Promise<IslamicLibraryItem[]> {
  if (!cachedLibrarySnapshot) {
    try {
      const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
      const resp = await fetch(`${base}data/islamic-library-snapshot.json`, {
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) return [];
      const json = (await resp.json()) as Partial<Record<IslamicMediaType, IslamicLibraryItem[]>>;
      cachedLibrarySnapshot = json || {};
    } catch (err) {
      console.warn('[islamicBooksService] loadIslamicLibrarySnapshot failed:', err);
      return [];
    }
  }
  const items = cachedLibrarySnapshot?.[mediaType];
  return Array.isArray(items) ? items : [];
}

