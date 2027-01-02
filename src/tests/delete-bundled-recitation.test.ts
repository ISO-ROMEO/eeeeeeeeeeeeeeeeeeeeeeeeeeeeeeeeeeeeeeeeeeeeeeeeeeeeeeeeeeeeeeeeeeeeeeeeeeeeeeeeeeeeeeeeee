import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BUNDLED_RECITATIONS,
  isDeletedBundledTombstone,
  mergeRecitations,
} from '../data/bundledRecitations';
import type { Recitation } from '../types';

const root = process.cwd();

describe('Deletable bundled recitations (Surah Al-Insan #76)', () => {
  const tombstone: Recitation = {
    id: 'bundled-surah-076',
    surahNumber: 76,
    surahName: 'الإنسان',
    rewaya: 'حفص عن عاصم',
    audioUrl: 'deleted://bundled-surah-076',
    duration: 331,
    status: 'draft',
    isBundled: true,
    hiddenBundled: true,
    deletedAt: Date.now(),
  };

  it('detects deletion tombstones and excludes bundled Surah 76 from merged recitations', () => {
    expect(isDeletedBundledTombstone(tombstone)).toBe(true);
    expect(
      isDeletedBundledTombstone({
        id: 'cloud-76',
        surahNumber: 76,
        surahName: 'الإنسان',
        rewaya: 'حفص عن عاصم',
        audioUrl: 'https://example.com/76.mp3',
        duration: 331,
        status: 'published',
      })
    ).toBe(false);
    expect(BUNDLED_RECITATIONS).toHaveLength(0);

    const merged = mergeRecitations([tombstone]);
    expect(merged.some((r) => r.id === 'bundled-surah-076')).toBe(false);
    expect(merged.some((r) => r.surahNumber === 76)).toBe(false);
  });

  it('still allows a newly uploaded cloud Surah 76 to appear even when bundled Surah 76 is deleted', () => {
    const newCloud76: Recitation = {
      id: 'cloud-surah-76-v2',
      surahNumber: 76,
      surahName: 'الإنسان',
      rewaya: 'حفص عن عاصم',
      audioUrl: 'https://example.com/uploads/surah-76-new.mp3',
      duration: 340,
      status: 'published',
    };

    const merged = mergeRecitations([tombstone, newCloud76]);
    expect(merged.some((r) => r.id === 'bundled-surah-076')).toBe(false);
    expect(merged.some((r) => r.id === 'cloud-surah-76-v2')).toBe(true);
  });

  it('shows delete button for bundled recitations in StudioPage and supports restore', () => {
    const studioSrc = fs.readFileSync(path.join(root, 'src/pages/StudioPage.tsx'), 'utf8');
    expect(studioSrc).toContain('restoreBundledRecitation');
    expect(studioSrc).toContain('استعادة السورة');
    expect(studioSrc).toContain('onClick={() => setDeleteTarget(rec)}');

    const actionsSrc = fs.readFileSync(path.join(root, 'src/services/studioActions.ts'), 'utf8');
    expect(actionsSrc).toContain('hiddenBundled: true');
    expect(actionsSrc).toContain('DELETE_BUNDLED_RECITATION');
    expect(actionsSrc).toContain('RESTORE_BUNDLED_RECITATION');
  });
});
