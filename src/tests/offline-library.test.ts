import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BUNDLED_RECITATIONS, mergeRecitations } from '../data/bundledRecitations';
import {
  buildShareableLibraryPack,
  parseShareableLibraryPack,
} from '../services/offlineLibrary';
import { buildUpdateManifest } from '../../scripts/build-update-pack.mjs';

const root = process.cwd();

describe('Bundled Recitations, Offline Shareable Library & Delta Update Pack', () => {
  it('no longer bundles surah-076.mp3 locally per F3 size budget', () => {
    const filePath = path.join(root, 'public/audio/recitations/surah-076.mp3');
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('keeps BUNDLED_RECITATIONS empty per F3 while preserving published cloud recordings', () => {
    expect(BUNDLED_RECITATIONS).toHaveLength(0);
    expect(mergeRecitations([])).toHaveLength(0);

    const publishedOverrideMerged = mergeRecitations([
      {
        id: 'cloud-76-live',
        surahNumber: 76,
        surahName: 'الإنسان',
        rewaya: 'حفص عن عاصم',
        audioUrl: 'https://example.com/surah-76-new.mp3',
        duration: 345,
        status: 'published',
      },
    ]);
    expect(publishedOverrideMerged.some((r) => r.id === 'cloud-76-live')).toBe(true);
    expect(publishedOverrideMerged.some((r) => r.id === 'bundled-surah-076')).toBe(false);
  });

  it('exports shareable library packs strictly without user accounts and rejects unsafe URLs', () => {
    const pack = buildShareableLibraryPack([
      {
        id: 'safe-cloud-76',
        surahNumber: 76,
        surahName: 'الإنسان',
        rewaya: 'حفص عن عاصم',
        audioUrl: 'https://example.com/76.mp3',
        duration: 331,
        status: 'published',
      },
      {
        id: 'unsafe-http',
        surahNumber: 1,
        surahName: 'الفاتحة',
        rewaya: 'حفص عن عاصم',
        audioUrl: 'http://insecure.example.com/1.mp3',
        duration: 60,
        status: 'published',
      },
    ]);
    expect(pack.includesUserAccount).toBe(false);
    expect(pack.entries.some((e) => e.surahNumber === 76)).toBe(true);
    expect(pack.entries.some((e) => e.id === 'unsafe-http')).toBe(false);

    const raw = JSON.stringify(pack);
    expect(raw).not.toContain('email');
    expect(raw).not.toContain('uid');
    expect(raw).not.toContain('role');

    const roundTrip = parseShareableLibraryPack(
      JSON.stringify({
        ...pack,
        entries: [
          ...pack.entries,
          {
            id: 'bad-js',
            surahNumber: 2,
            surahName: 'البقرة',
            rewaya: 'حفص عن عاصم',
            audioUrl: 'javascript:alert(1)',
            duration: 100,
          },
        ],
      })
    );
    expect(roundTrip.includesUserAccount).toBe(false);
    expect(roundTrip.entries.some((e) => e.id === 'bad-js')).toBe(false);
  });

  it('builds update manifests with zero account data and audio excluded from delta packs', () => {
    const manifest = buildUpdateManifest({
      rootDir: root,
      signedForInPlaceUpdate: true,
    });
    expect(manifest.includesUserAccounts).toBe(false);
    expect(manifest.signedForInPlaceUpdate).toBe(true);
    expect(manifest.updateStrategy.deltaUiOnly.excludes).toContain('audio/**');
    expect(manifest.updateStrategy.deltaUiOnly.excludes).toContain('assets/aistudio/**');
    expect(manifest.bundledSurahs).toHaveLength(0);
  });
});
