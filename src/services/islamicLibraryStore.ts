const DB_NAME = 'fh_islamic_library_v1';
const DB_VERSION = 1;

const STORE_TAFSIR = 'tafsir_surahs';
const STORE_HADITH_DETAIL = 'hadith_details';
const STORE_HADITH_BOOKS = 'hadith_books';
const STORE_SAVED_BOOKS = 'saved_books';

export interface StoredTafsirSurah {
  key: string; // `${editionSlug}:${surahNumber}`
  editionSlug: string;
  surahNumber: number;
  ayahs: Array<{ ayah: number; text: string }>;
  savedAt: number;
  bytes: number;
}

export interface StoredHadithDetail {
  id: string;
  title: string;
  hadeeth: string;
  attribution: string;
  grade: string;
  explanation: string;
  hints: string[];
  wordsMeanings: Array<{ word: string; meaning: string }>;
  categories?: string[];
  savedAt: number;
}

export interface StoredHadithBook {
  slug: string;
  title: string;
  author: string;
  hadiths: Array<{ number: number; text: string; grade?: string }>;
  totalCount: number;
  savedAt: number;
  bytes: number;
}

export interface SavedIslamicBook {
  id: string;
  title: string;
  description: string;
  author: string;
  type: 'book' | 'article' | 'video' | 'audio';
  downloadUrl?: string;
  pageUrl?: string;
  fileSizeText?: string;
  mimeType?: string;
  cachedLocally?: boolean;
  cachedBytes?: number;
  savedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openLibraryDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_TAFSIR)) {
          const store = db.createObjectStore(STORE_TAFSIR, { keyPath: 'key' });
          store.createIndex('editionSlug', 'editionSlug', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_HADITH_DETAIL)) {
          db.createObjectStore(STORE_HADITH_DETAIL, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_HADITH_BOOKS)) {
          db.createObjectStore(STORE_HADITH_BOOKS, { keyPath: 'slug' });
        }
        if (!db.objectStoreNames.contains(STORE_SAVED_BOOKS)) {
          db.createObjectStore(STORE_SAVED_BOOKS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function txRun<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openLibraryDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        try {
          const tx = db.transaction(storeName, mode);
          const store = tx.objectStore(storeName);
          const req = fn(store);
          req.onsuccess = () => resolve(req.result ?? null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

function estimateBytes(value: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(value)).byteLength;
  } catch {
    return 0;
  }
}

// ---------- Tafsir ----------

export async function saveTafsirSurah(
  editionSlug: string,
  surahNumber: number,
  ayahs: Array<{ ayah: number; text: string }>
): Promise<void> {
  const key = `${editionSlug}:${surahNumber}`;
  const entry: StoredTafsirSurah = {
    key,
    editionSlug,
    surahNumber,
    ayahs,
    savedAt: Date.now(),
    bytes: estimateBytes(ayahs),
  };
  await txRun(STORE_TAFSIR, 'readwrite', (store) => store.put(entry));
}

export async function getTafsirSurah(
  editionSlug: string,
  surahNumber: number
): Promise<StoredTafsirSurah | null> {
  return txRun<StoredTafsirSurah>(STORE_TAFSIR, 'readonly', (store) =>
    store.get(`${editionSlug}:${surahNumber}`)
  );
}

export async function listDownloadedTafsirSummary(): Promise<
  Record<string, { surahs: number[]; bytes: number }>
> {
  const all = await txRun<StoredTafsirSurah[]>(STORE_TAFSIR, 'readonly', (store) =>
    store.getAll()
  );
  const summary: Record<string, { surahs: number[]; bytes: number }> = {};
  if (!Array.isArray(all)) return summary;
  for (const item of all) {
    if (!summary[item.editionSlug]) {
      summary[item.editionSlug] = { surahs: [], bytes: 0 };
    }
    summary[item.editionSlug].surahs.push(item.surahNumber);
    summary[item.editionSlug].bytes += item.bytes || 0;
  }
  return summary;
}

export async function deleteTafsirEdition(editionSlug: string): Promise<void> {
  const db = await openLibraryDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_TAFSIR, 'readwrite');
      const store = tx.objectStore(STORE_TAFSIR);
      const index = store.index('editionSlug');
      const req = index.getAllKeys(editionSlug);
      req.onsuccess = () => {
        for (const k of req.result || []) {
          store.delete(k);
        }
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ---------- Hadith details (HadeethEnc) ----------

export async function saveHadithDetail(detail: StoredHadithDetail): Promise<void> {
  await txRun(STORE_HADITH_DETAIL, 'readwrite', (store) => store.put(detail));
}

export async function getHadithDetail(id: string): Promise<StoredHadithDetail | null> {
  return txRun<StoredHadithDetail>(STORE_HADITH_DETAIL, 'readonly', (store) => store.get(id));
}

export async function listCachedHadithDetails(): Promise<StoredHadithDetail[]> {
  const all = await txRun<StoredHadithDetail[]>(STORE_HADITH_DETAIL, 'readonly', (store) =>
    store.getAll()
  );
  return Array.isArray(all) ? all.sort((a, b) => b.savedAt - a.savedAt) : [];
}

// ---------- Hadith books (Kutub al-Sittah + 40 Nawawi) ----------

export async function saveHadithBookOffline(
  slug: string,
  title: string,
  author: string,
  hadiths: Array<{ number: number; text: string; grade?: string }>
): Promise<number> {
  const bytes = estimateBytes(hadiths);
  const entry: StoredHadithBook = {
    slug,
    title,
    author,
    hadiths,
    totalCount: hadiths.length,
    savedAt: Date.now(),
    bytes,
  };
  await txRun(STORE_HADITH_BOOKS, 'readwrite', (store) => store.put(entry));
  return bytes;
}

export async function getHadithBookOffline(slug: string): Promise<StoredHadithBook | null> {
  return txRun<StoredHadithBook>(STORE_HADITH_BOOKS, 'readonly', (store) => store.get(slug));
}

export async function listDownloadedHadithBooksMeta(): Promise<
  Record<string, { totalCount: number; bytes: number; savedAt: number }>
> {
  const all = await txRun<StoredHadithBook[]>(STORE_HADITH_BOOKS, 'readonly', (store) =>
    store.getAll()
  );
  const map: Record<string, { totalCount: number; bytes: number; savedAt: number }> = {};
  if (!Array.isArray(all)) return map;
  for (const item of all) {
    map[item.slug] = {
      totalCount: item.totalCount,
      bytes: item.bytes || 0,
      savedAt: item.savedAt,
    };
  }
  return map;
}

export async function deleteHadithBookOffline(slug: string): Promise<void> {
  await txRun(STORE_HADITH_BOOKS, 'readwrite', (store) => store.delete(slug));
}

// ---------- Saved Islamic Books (IslamHouse + Cache Storage) ----------

export const BOOKS_CACHE_NAME = 'fh-islamic-books-v1';

export async function saveBookMeta(book: SavedIslamicBook): Promise<void> {
  await txRun(STORE_SAVED_BOOKS, 'readwrite', (store) => store.put(book));
}

export async function listSavedBooks(): Promise<SavedIslamicBook[]> {
  const all = await txRun<SavedIslamicBook[]>(STORE_SAVED_BOOKS, 'readonly', (store) =>
    store.getAll()
  );
  return Array.isArray(all) ? all.sort((a, b) => b.savedAt - a.savedAt) : [];
}

export async function deleteSavedBook(id: string, downloadUrl?: string): Promise<void> {
  await txRun(STORE_SAVED_BOOKS, 'readwrite', (store) => store.delete(id));
  if (downloadUrl && typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(BOOKS_CACHE_NAME);
      await cache.delete(downloadUrl);
    } catch {
      // ignore
    }
  }
}

export async function cacheBookFileLocally(url: string): Promise<{ ok: boolean; bytes: number }> {
  if (!url || typeof caches === 'undefined') {
    return { ok: false, bytes: 0 };
  }
  try {
    const resp = await fetch(url);
    if (!resp.ok) return { ok: false, bytes: 0 };
    const clone = resp.clone();
    const blob = await resp.blob();
    const cache = await caches.open(BOOKS_CACHE_NAME);
    await cache.put(url, clone);
    return { ok: true, bytes: blob.size };
  } catch {
    return { ok: false, bytes: 0 };
  }
}

export async function getCachedBookBlobUrl(url: string): Promise<string | null> {
  if (!url || typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(BOOKS_CACHE_NAME);
    const match = await cache.match(url);
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function formatBytesArabic(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 ك.ب';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}
