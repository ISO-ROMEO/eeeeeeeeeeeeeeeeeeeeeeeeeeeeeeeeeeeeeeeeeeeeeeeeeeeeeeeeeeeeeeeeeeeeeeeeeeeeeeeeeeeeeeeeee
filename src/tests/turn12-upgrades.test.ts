import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PRE_ADHAN_ACTION_TYPE_ID,
  PRE_ADHAN_LEAD_MS,
  buildSkipPrayerKey,
  isPrayerSkipped,
  markPrayerSkipped,
} from '../services/notificationPlanner';

describe('Turn 12 upgrades', () => {
  it('buildSkipPrayerKey matches native Android YYYY-M-D_prayerKey format', () => {
    const sample = new Date(2026, 11, 26, 12, 0, 0); // Dec 26, 2026
    expect(buildSkipPrayerKey(sample, 'dhuhr')).toBe('2026-12-26_dhuhr');
    expect(buildSkipPrayerKey(sample.getTime(), 'fajr')).toBe('2026-12-26_fajr');
    expect(buildSkipPrayerKey(sample, '')).toBe('');
    expect(PRE_ADHAN_LEAD_MS).toBe(10 * 60_000);
    expect(PRE_ADHAN_ACTION_TYPE_ID).toBe('PRE_ADHAN_ALERT');
  });

  it('markPrayerSkipped and isPrayerSkipped isolate individual prayer occurrences', () => {
    const store = new Map<string, string>();
    const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
    (globalThis as { localStorage?: Storage }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };

    try {
      const k1 = buildSkipPrayerKey(new Date(2026, 11, 26), 'asr');
      const k2 = buildSkipPrayerKey(new Date(2026, 11, 26), 'maghrib');
      expect(isPrayerSkipped(k1)).toBe(false);
      markPrayerSkipped(k1);
      expect(isPrayerSkipped(k1)).toBe(true);
      expect(isPrayerSkipped(k2)).toBe(false);
    } finally {
      if (prevStorage === undefined) {
        delete (globalThis as { localStorage?: Storage }).localStorage;
      } else {
        (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
      }
    }
  });

  it('download.html contains zero visible GitHub or جيت هاب references', () => {
    const html = fs.readFileSync(path.resolve('public/download.html'), 'utf8');
    expect(html).not.toMatch(/github/i);
    expect(html).not.toMatch(/جيت\s*ه[ا]?ب/);
    expect(html).toContain('تحديث تلقائي مباشر من داخل التطبيق');
  });

  it('Android release script configures install permission, keep-alive service, and FileProvider', () => {
    const script = fs.readFileSync(path.resolve('scripts/configure-android-release.mjs'), 'utf8');
    expect(script).toContain('REQUEST_INSTALL_PACKAGES');
    expect(script).toContain('MediaKeepAliveService');
    expect(script).toContain('androidx.core.content.FileProvider');
  });

  it('AppUpdatePublisherCard is removed and no longer referenced', () => {
    expect(fs.existsSync(path.resolve('src/components/AppUpdatePublisherCard.tsx'))).toBe(false);
    const owner = fs.readFileSync(path.resolve('src/pages/OwnerPage.tsx'), 'utf8');
    const more = fs.readFileSync(path.resolve('src/pages/MorePage.tsx'), 'utf8');
    expect(owner).not.toContain('AppUpdatePublisherCard');
    expect(owner).not.toContain('دليل النشر وFirebase');
    expect(more).not.toContain('مركز النشر والتحديثات وFirebase');
  });
});
