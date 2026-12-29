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
    expect(HADITH_CLASSICAL_BOOKS[0].slug).toBe('ara-nawawi');
    expect(HADITH_CLASSICAL_BOOKS[1].slug).toBe('ara-bukhari');
  });

  it('formats offline storage sizes in Arabic cleanly', () => {
    expect(formatBytesArabic(0)).toBe('0 ك.ب');
    expect(formatBytesArabic(2048)).toBe('2 ك.ب');
    expect(formatBytesArabic(2 * 1024 * 1024)).toBe('2.0 م.ب');
  });

  it('uses only real app screenshots and studio montages (125 device shots) in download.html without fake promo images', () => {
    const montagesDir = path.resolve(process.cwd(), 'public/assets/images/gallery/montages');
    const devicesDir = path.resolve(process.cwd(), 'public/assets/images/gallery/devices');
    const montageFiles = fs
      .readdirSync(montagesDir)
      .filter((f) => /\.(webp|png|jpe?g|avif)$/i.test(f));
    expect(montageFiles.length).toBeGreaterThanOrEqual(4);

    const downloadHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public/download.html'),
      'utf8'
    );
    expect(downloadHtml).not.toContain('./assets/images/promo/');

    for (const file of montageFiles) {
      expect(downloadHtml).toContain(`./assets/images/gallery/montages/${file}`);
    }

    const expectedDevices = ['android', 'ios', 'tablet', 'desktop', 'macos'];
    let totalDeviceShots = 0;
    for (const dev of expectedDevices) {
      const devDir = path.join(devicesDir, dev);
      expect(fs.existsSync(devDir)).toBe(true);
      const files = fs
        .readdirSync(devDir)
        .filter((f) => /\.(webp|png|jpe?g|avif)$/i.test(f));
      expect(files.length).toBe(25);
      totalDeviceShots += files.length;
      expect(downloadHtml).toContain(`id: '${dev}'`);
      for (const file of files) {
        const match = /^(\d{2})-(.+)\.(webp|png|jpe?g|avif)$/i.exec(file);
        expect(match).not.toBeNull();
        if (match) {
          expect(downloadHtml).toContain(`num: '${match[1]}', slug: '${match[2]}'`);
        }
      }
    }
    expect(totalDeviceShots).toBe(125);
    expect(downloadHtml).toContain('./assets/images/gallery/devices/');
  });
});
