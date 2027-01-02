import { getTafsirSurah, saveTafsirSurah } from './islamicLibraryStore';

export interface TafsirEdition {
  slug: string;
  name: string;
  author: string;
  description: string;
  style: string;
}

export interface TafsirAyahEntry {
  ayah: number;
  text: string;
}

const TAFSIR_CDN_BASE = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@3dc9adbd08e899343a55ae1883fb32dc6fa2e480/tafsir';

export const ARABIC_TAFSIR_EDITIONS: TafsirEdition[] = [
  {
    slug: 'ar-tafsir-muyassar',
    name: 'التفسير الميسّر',
    author: 'نخبة من علماء التفسير — مجمع الملك فهد',
    description: 'تفسير واضح ومختصر ومناسب للقراءة اليومية والتدبر السريع.',
    style: 'مختصر وميسّر',
  },
  {
    slug: 'ar-tafseer-al-saddi',
    name: 'تفسير السعدي',
    author: 'الشيخ عبد الرحمن بن ناصر السعدي',
    description: 'تيسير الكريم الرحمن؛ يتميز بأسلوبه الروحاني الواضح وفوائده التربوية.',
    style: 'تربوي وإيماني',
  },
  {
    slug: 'ar-tafsir-ibn-kathir',
    name: 'تفسير ابن كثير',
    author: 'الحافظ إسماعيل بن كثير الدمشقي',
    description: 'تفسير القرآن العظيم؛ عمدة التفسير بالمأثور والحديث وأقوال السلف.',
    style: 'بالمأثور والحديث',
  },
  {
    slug: 'ar-tafsir-al-baghawi',
    name: 'تفسير البغوي',
    author: 'الإمام الحسين بن مسعود البغوي',
    description: 'معالم التنزيل؛ تفسير محرر يجمع بين صفاء العقيدة وسهولة العبارة.',
    style: 'مأثور محرّر',
  },
  {
    slug: 'ar-tafseer-al-qurtubi',
    name: 'تفسير القرطبي',
    author: 'الإمام محمد بن أحمد القرطبي',
    description: 'الجامع لأحكام القرآن؛ موسوعة الفقه والأحكام والاستنباطات الشرعية.',
    style: 'فقهي وأحكام',
  },
  {
    slug: 'ar-tafsir-al-tabari',
    name: 'تفسير الطبري',
    author: 'إمام المفسرين محمد بن جرير الطبري',
    description: 'جامع البيان عن تأويل آي القرآن؛ أصل التفاسير الجامعة واللغة والروايات.',
    style: 'موسوعي جامع',
  },
  {
    slug: 'ar-tafsir-al-wasit',
    name: 'التفسير الوسيط',
    author: 'الشيخ محمد سيد طنطاوي',
    description: 'عرض معاصر ميسر لمقاصد السور ومعاني الآيات واللطائف البيانية.',
    style: 'معاصر وبياني',
  },
];

function parseTafsirPayload(raw: unknown): TafsirAyahEntry[] {
  const rows: unknown[] | null = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { ayahs?: unknown }).ayahs)
      ? ((raw as { ayahs: unknown[] }).ayahs)
      : null;
  if (!rows) return [];
  const out: TafsirAyahEntry[] = [];
  for (const item of rows) {
    if (!item || typeof item !== 'object') continue;
    const row = item as { ayah?: unknown; text?: unknown };
    const ayahNum = Number(row.ayah);
    const text = typeof row.text === 'string' ? row.text.trim() : '';
    if (Number.isInteger(ayahNum) && ayahNum >= 1 && text) {
      out.push({ ayah: ayahNum, text });
    }
  }
  return out.sort((a, b) => a.ayah - b.ayah);
}

/**
 * Loads a surah's Tafsir preferring the local IndexedDB offline cache first.
 * When fetched online, automatically caches it for instant offline reading next time.
 */
export async function fetchSurahTafsir(
  editionSlug: string,
  surahNumber: number
): Promise<{ ayahs: TafsirAyahEntry[]; fromCache: boolean }> {
  const cached = await getTafsirSurah(editionSlug, surahNumber);
  if (cached && cached.ayahs.length > 0) {
    return { ayahs: cached.ayahs, fromCache: true };
  }

  const url = `${TAFSIR_CDN_BASE}/${encodeURIComponent(editionSlug)}/${surahNumber}.json`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
  let resp: Response;
  try {
    resp = await fetch(url, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
  if (!resp.ok) {
    throw new Error('تعذّر تحميل تفسير السورة حاليًا.');
  }
  const data = await resp.json();
  const ayahs = parseTafsirPayload(data);
  if (ayahs.length === 0) {
    throw new Error('لا تتوفر بيانات تفسير لهذه السورة.');
  }

  await saveTafsirSurah(editionSlug, surahNumber, ayahs);
  return { ayahs, fromCache: false };
}

/**
 * Downloads all 114 surahs of a Tafsir edition into IndexedDB for full offline reading.
 */
export async function downloadFullTafsirEdition(
  editionSlug: string,
  existingSurahs: Set<number>,
  onProgress: (completed: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ completed: number; failed: number }> {
  const total = 114;
  let completed = 0;
  let failed = 0;
  const todo: number[] = [];
  for (let s = 1; s <= total; s++) {
    if (existingSurahs.has(s)) {
      completed++;
    } else {
      todo.push(s);
    }
  }
  onProgress(completed, total);

  const concurrency = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < todo.length) {
      if (signal?.aborted) return;
      const idx = cursor++;
      const surahNum = todo[idx];
      try {
        const url = `${TAFSIR_CDN_BASE}/${encodeURIComponent(editionSlug)}/${surahNum}.json`;
        const resp = await fetch(url, { signal });
        if (!resp.ok) {
          failed++;
        } else {
          const data = await resp.json();
          const ayahs = parseTafsirPayload(data);
          if (ayahs.length > 0) {
            await saveTafsirSurah(editionSlug, surahNum, ayahs);
          } else {
            failed++;
          }
        }
      } catch {
        if (signal?.aborted) return;
        failed++;
      } finally {
        completed++;
        onProgress(completed, total);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, () => worker()));
  return { completed, failed };
}
