import {
  getHadithBookOffline,
  getHadithDetail,
  saveHadithBookOffline,
  saveHadithDetail,
  type StoredHadithDetail,
} from './islamicLibraryStore';

const HADEETH_ENC_BASE = 'https://hadeethenc.com/api/v1';
const HADITH_BOOK_CDN_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@df57907be35291c91ad6a6691180e22ca9920784/editions';

async function fetchWithTimeout(url: string, timeoutMs = 15000): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export interface HadeethEncCategory {
  id: string;
  title: string;
  hadeethsCount: number;
}

export interface HadeethEncListItem {
  id: string;
  title: string;
}

export interface HadithBookCatalogItem {
  slug: string;
  title: string;
  author: string;
  description: string;
  approxCount: string;
}

export const HADITH_CLASSICAL_BOOKS: HadithBookCatalogItem[] = [
  {
    slug: 'ara-nawawi',
    title: 'الأربعون النووية',
    author: 'الإمام يحيى بن شرف النووي',
    description: 'أجمع الأحاديث في أصول الدين وقواعد الإسلام الخالدة.',
    approxCount: '42 حديثًا',
  },
  {
    slug: 'ara-bukhari',
    title: 'صحيح البخاري',
    author: 'الإمام محمد بن إسماعيل البخاري',
    description: 'أصح كتاب بعد كتاب الله تعالى، جامع الأحاديث الصحيحة المسندة.',
    approxCount: '7,500+ حديث',
  },
  {
    slug: 'ara-muslim',
    title: 'صحيح مسلم',
    author: 'الإمام مسلم بن الحجاج النيسابوري',
    description: 'ثاني الصحيحين وأدقهما ترتيبًا وسياقًا للمتون والأسانيد.',
    approxCount: '7,400+ حديث',
  },
  {
    slug: 'ara-abudawud',
    title: 'سنن أبي داود',
    author: 'الإمام سليمان بن الأشعث السجستاني',
    description: 'أبرز دواوين أحاديث الأحكام والفقه والعبادات والمعاملات.',
    approxCount: '5,200+ حديث',
  },
  {
    slug: 'ara-tirmidhi',
    title: 'جامع الترمذي',
    author: 'الإمام محمد بن عيسى الترمذي',
    description: 'يتميز ببيان درجة الحديث ومذاهب الفقهاء وفوائد الأبواب.',
    approxCount: '3,900+ حديث',
  },
  {
    slug: 'ara-nasai',
    title: 'سنن النسائي',
    author: 'الإمام أحمد بن شعيب النسائي',
    description: 'السنن الصغرى المعروفة بدقة شروطها وجودة أسانيدها.',
    approxCount: '5,700+ حديث',
  },
  {
    slug: 'ara-ibnmajah',
    title: 'سنن ابن ماجه',
    author: 'الإمام محمد بن يزيد بن ماجه القزويني',
    description: 'سادس الكتب الستة بحسن تبويبه وسهولة مراجعة أبوابه.',
    approxCount: '4,300+ حديث',
  },
];

export async function fetchHadeethEncCategories(): Promise<HadeethEncCategory[]> {
  const resp = await fetchWithTimeout(`${HADEETH_ENC_BASE}/categories/list/?language=ar`, 15000);
  if (!resp.ok) throw new Error('تعذّر تحميل أقسام موسوعة الحديث.');
  const raw = await resp.json();
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => ({
      id: String(item?.id || ''),
      title: String(item?.title || '').trim(),
      hadeethsCount: Number(item?.hadeeths_count || 0),
    }))
    .filter((c) => c.id && c.title);
}

export async function fetchHadeethEncByCategory(
  categoryId: string,
  page = 1,
  perPage = 24
): Promise<{ items: HadeethEncListItem[]; lastPage: number; total: number }> {
  const url = `${HADEETH_ENC_BASE}/hadeeths/list/?language=ar&category_id=${encodeURIComponent(categoryId)}&page=${page}&per_page=${perPage}`;
  const resp = await fetchWithTimeout(url, 15000);
  if (!resp.ok) throw new Error('تعذّر تحميل الأحاديث.');
  const raw = await resp.json();
  const dataArr = Array.isArray(raw?.data) ? raw.data : [];
  const meta = raw?.meta || {};
  return {
    items: dataArr
      .map((item: { id?: unknown; title?: unknown }) => ({
        id: String(item?.id || ''),
        title: String(item?.title || '').trim(),
      }))
      .filter((x: HadeethEncListItem) => x.id && x.title),
    lastPage: Number(meta.last_page || 1),
    total: Number(meta.total_items || dataArr.length),
  };
}

export async function searchHadeethEnc(phrase: string): Promise<HadeethEncListItem[]> {
  const clean = phrase.trim();
  if (!clean) return [];
  const url = `${HADEETH_ENC_BASE}/hadeeths/search/?phrase=${encodeURIComponent(clean)}&language=ar`;
  const resp = await fetchWithTimeout(url, 15000);
  if (!resp.ok) throw new Error('تعذّر البحث في موسوعة الحديث.');
  const raw = await resp.json();
  const dataArr = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
  return dataArr
    .map((item: { id?: unknown; title?: unknown }) => ({
      id: String(item?.id || ''),
      title: String(item?.title || '').trim(),
    }))
    .filter((x: HadeethEncListItem) => x.id && x.title);
}

/**
 * Fetches full Hadith text, explanation (الشرح), practical hints (الفوائد),
 * word meanings (معاني الكلمات), grade, and attribution — cached in IndexedDB for offline reading.
 */
export async function fetchHadeethEncDetail(id: string): Promise<{
  detail: StoredHadithDetail;
  fromCache: boolean;
}> {
  const cached = await getHadithDetail(id);
  if (cached) {
    return { detail: cached, fromCache: true };
  }

  const url = `${HADEETH_ENC_BASE}/hadeeths/one/?id=${encodeURIComponent(id)}&language=ar`;
  const resp = await fetchWithTimeout(url, 15000);
  if (!resp.ok) throw new Error('تعذّر تحميل شرح الحديث.');
  const raw = await resp.json();

  const detail: StoredHadithDetail = {
    id: String(raw?.id || id),
    title: String(raw?.title || '').trim(),
    hadeeth: String(raw?.hadeeth || '').trim(),
    attribution: String(raw?.attribution || '').trim(),
    grade: String(raw?.grade || '').trim(),
    explanation: String(raw?.explanation || '').trim(),
    hints: Array.isArray(raw?.hints)
      ? raw.hints.map((h: unknown) => String(h || '').trim()).filter(Boolean)
      : [],
    wordsMeanings: Array.isArray(raw?.words_meanings)
      ? raw.words_meanings
          .map((w: { word?: unknown; meaning?: unknown }) => ({
            word: String(w?.word || '').trim(),
            meaning: String(w?.meaning || '').trim(),
          }))
          .filter((w: { word: string; meaning: string }) => w.word && w.meaning)
      : [],
    categories: Array.isArray(raw?.categories)
      ? raw.categories.map((c: unknown) => String(c || ''))
      : [],
    savedAt: Date.now(),
  };

  if (detail.hadeeth) {
    await saveHadithDetail(detail);
  }
  return { detail, fromCache: false };
}

/**
 * Downloads an entire classical Hadith book (e.g. Sahih al-Bukhari, Muslim, 40 Nawawi)
 * from fawazahmed0/hadith-api CDN and stores it offline in IndexedDB.
 */
export async function downloadClassicalHadithBook(
  book: HadithBookCatalogItem
): Promise<{ totalCount: number; bytes: number }> {
  const url = `${HADITH_BOOK_CDN_BASE}/${encodeURIComponent(book.slug)}.min.json`;
  const resp = await fetchWithTimeout(url, 45000);
  if (!resp.ok) {
    throw new Error(`تعذّر تنزيل ${book.title} حاليًا.`);
  }
  const raw = await resp.json();
  const list = Array.isArray(raw?.hadiths) ? raw.hadiths : [];
  const parsed: Array<{ number: number; text: string; grade?: string }> = [];
  for (const item of list) {
    const text = typeof item?.text === 'string' ? item.text.trim() : '';
    if (!text) continue;
    const gradesArr = Array.isArray(item?.grades) ? item.grades : [];
    const firstGrade = gradesArr[0]?.grade ? String(gradesArr[0].grade) : undefined;
    parsed.push({
      number: Number(item?.hadithnumber || parsed.length + 1),
      text,
      grade: firstGrade,
    });
  }
  if (parsed.length === 0) {
    throw new Error('لم يتم العثور على نصوص أحاديث داخل الكتاب.');
  }
  const bytes = await saveHadithBookOffline(book.slug, book.title, book.author, parsed);
  return { totalCount: parsed.length, bytes };
}

export async function openOfflineHadithBook(slug: string) {
  return getHadithBookOffline(slug);
}
