import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ARABIC_TAFSIR_EDITIONS } from '../services/tafsirService';
import { HADITH_CLASSICAL_BOOKS } from '../services/hadithEncService';
import { formatBytesArabic } from '../services/islamicLibraryStore';

describe('Islamic library catalogs & promo gallery', () => {
  it('defines 7 unique Arabic Tafsir editions with valid slugs', () => {
    expect(ARABIC_TAFSIR_EDITIONS.length).toBe(7);
    const slugs = new Set(ARABIC_TAFSIR_EDITIONS.map((e) => e.slug));
    expect(slugs.size).toBe(7);
    for (const ed of ARABIC_TAFSIR_EDITIONS) {
      expect(ed.slug).toMatch(/^ar-[a-z0-9-]+$/);
      expect(ed.name.length).toBeGreaterThan(3);
      expect(ed.author.length).toBeGreaterThan(3);
    }
  });

  it('defines 7 unique classical Hadith books starting with 40 Nawawi and Sahih al-Bukhari', () => {
    expect(HADITH_CLASSICAL_BOOKS.length).toBe(7);
    const slugs = new Set(HADITH_CLASSICAL_BOOKS.map((b) => b.slug));
    expect(slugs.size).toBe(7);
    expect(HADITH_CLASSICAL_BOOKS[0].slug).toBe('ara-nawawi40');
    expect(HADITH_CLASSICAL_BOOKS[1].slug).toBe('ara-bukhari');
  });

  it('formats offline storage sizes in Arabic cleanly', () => {
    expect(formatBytesArabic(0)).toBe('0 ك.ب');
    expect(formatBytesArabic(2048)).toBe('2 ك.ب');
    expect(formatBytesArabic(2 * 1024 * 1024)).toBe('2.0 م.ب');
  });

  it('includes at least 13 unique promo showcase images referenced by download.html', () => {
    const promoDir = path.resolve(process.cwd(), 'public/assets/images/promo');
    const files = fs.readdirSync(promoDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
    expect(files.length).toBeGreaterThanOrEqual(13);

    const downloadHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public/download.html'),
      'utf8'
    );
    for (const file of files) {
      expect(downloadHtml).toContain(`./assets/images/promo/${file}`);
    }
  });
});
