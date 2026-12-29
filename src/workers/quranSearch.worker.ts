import { normalizeArabicForSearch } from '../utils/arabicNumbers';

type SearchTuple = [number, number, string];

let cachedIndexPromise: Promise<SearchTuple[]> | null = null;

function loadSearchIndex(): Promise<SearchTuple[]> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = import('../data/quran/search-index.json').then(
      (mod) => (mod.default ?? mod) as SearchTuple[]
    );
  }
  return cachedIndexPromise;
}

export interface RawWorkerSearchHit {
  surahNumber: number;
  ayahNumber: number;
}

self.onmessage = async (event: MessageEvent<{ id: number; query: string; limit?: number }>) => {
  const { id, query, limit = 24 } = event.data;
  const normQuery = normalizeArabicForSearch(query);

  if (normQuery.length < 2) {
    self.postMessage({ id, hits: [] });
    return;
  }

  try {
    const index = await loadSearchIndex();
    const terms = normQuery.split(' ').filter(Boolean);
    const hits: RawWorkerSearchHit[] = [];

    for (let i = 0; i < index.length; i++) {
      const [surahNumber, ayahNumber, normText] = index[i];
      let matches = true;
      for (let t = 0; t < terms.length; t++) {
        if (!normText.includes(terms[t])) {
          matches = false;
          break;
        }
      }
      if (matches) {
        hits.push({ surahNumber, ayahNumber });
        if (hits.length >= limit) break;
      }
    }

    self.postMessage({ id, hits });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'search-index-load-failed';
    self.postMessage({ id, hits: [], error: message });
  }
};
