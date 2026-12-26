import { describe, expect, it, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getNativeFilePath, inferMediaMimeType } from '../services/audioCache';
import { resolveArabicTrackTitle } from '../services/nasheedsApi';
import {
  fetchRecitationsVersionManifest,
  resetVersionPollingState,
} from '../services/mediaUpload';
import { PRIMARY_NAV_ROUTES } from '../components/layout/BottomNav';

const root = process.cwd();

describe('Full-project audit regression safeguards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetVersionPollingState();
  });

  it('preserves video MIME types and mp4 extensions for offline Islamiyat caching', () => {
    expect(
      inferMediaMimeType('video/mp4; charset=binary', 'https://archive.org/download/x/ep1.mp4')
    ).toBe('video/mp4');
    expect(
      inferMediaMimeType('application/octet-stream', 'https://archive.org/download/x/ep1.mp4?dl=1')
    ).toBe('video/mp4');
    expect(
      inferMediaMimeType('application/octet-stream', 'https://archive.org/download/x/ep1.m4v')
    ).toBe('video/mp4');
    expect(
      inferMediaMimeType('application/octet-stream', 'https://archive.org/download/x/ep1.m4a')
    ).toBe('audio/mp4');

    const mp4Path = getNativeFilePath('https://archive.org/download/x/ep1.mp4');
    const mp3Path = getNativeFilePath('https://archive.org/download/x/ep1.mp3');
    expect(mp4Path.endsWith('.mp4')).toBe(true);
    expect(mp3Path.endsWith('.mp3')).toBe(true);
    expect(mp4Path).not.toBe(mp3Path);
  });

  it('keeps Arabic nasheeds tagged with YouTube and strips stray Latin tags while dropping foreign-only songs', () => {
    const arabicWithYoutube = resolveArabicTrackTitle(
      'طلع_البدر_علينا_youtube.mp3',
      undefined,
      'مشاري العفاسي',
      'classic',
      0
    );
    expect(arabicWithYoutube).toBe('طلع البدر علينا');

    const bilingualArabic = resolveArabicTrackTitle(
      'open_your_eyes.mp3',
      'يا رحمن (Open Your Eyes)',
      'ماهر زين',
      'classic',
      1
    );
    expect(bilingualArabic).toContain('يا رحمن');

    const foreignOnly = resolveArabicTrackTitle(
      'Open Your Eyes.mp3',
      'Open Your Eyes',
      'ماهر زين',
      'classic',
      2
    );
    expect(foreignOnly).toBeNull();
  });

  it('keeps /reciters, /nasheeds, /islamiyat, and /duas separate from the More navigation tab', () => {
    const moreRoute = PRIMARY_NAV_ROUTES.find((r) => r.to === '/more');
    expect(moreRoute).toBeDefined();
    expect(moreRoute!.match('/more')).toBe(true);
    expect(moreRoute!.match('/reciters')).toBe(false);
    expect(moreRoute!.match('/nasheeds')).toBe(false);
    expect(moreRoute!.match('/islamiyat')).toBe(false);
    expect(moreRoute!.match('/duas')).toBe(false);
  });

  it('recovers manifest polling after transient network failure rather than disabling permanently', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ version: 123, count: 1, files: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );

    expect(await fetchRecitationsVersionManifest()).toBeNull();
    expect(await fetchRecitationsVersionManifest()).toBeNull();
    expect(await fetchRecitationsVersionManifest()).toBeNull();
    // During cooldown, returns null without hitting fetch
    expect(await fetchRecitationsVersionManifest()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // After resetting cooldown (or 60s passing), polling resumes cleanly
    resetVersionPollingState();
    const manifest = await fetchRecitationsVersionManifest();
    expect(manifest).toEqual({ version: 123, count: 1, files: [] });
  });

  it('enforces server, audioEngine, and downloadManager hardening invariants', () => {
    const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
    const engineSrc = fs.readFileSync(path.join(root, 'src/engines/audioEngine.ts'), 'utf8');
    const dlSrc = fs.readFileSync(path.join(root, 'src/services/downloadManager.ts'), 'utf8');

    // Server hardening
    const alignProcessSlice = serverSrc.slice(serverSrc.indexOf("app.post('/api/alignment/process'"));
    expect(alignProcessSlice.slice(0, 400)).toContain('verifyAdminCaller(req)');
    expect(serverSrc).toContain('AbortSignal.timeout(');
    expect(serverSrc).toContain("parsed.hostname === 'drive.usercontent.google.com'");
    expect(serverSrc).toContain("app.all(['/api/*', '/uploads/*', '/audio/*']");
    expect(serverSrc).toContain('entity.too.large');

    // Audio engine hardening
    expect(engineSrc).toContain('if (!this.currentUrl) return;');
    expect(engineSrc).toContain('this.tryNextFallback(this.audio, true)');
    expect(engineSrc).toContain('this.fadeTimeoutId = setTimeout(finish,');

    // Download manager identity guard
    expect(dlSrc).toContain('this.activeControllers.get(recitation.id) === controller');
  });

  it('includes Sheikh Amjad Samir, Libyan Sheikh Nour El-Din Al-Misallati, and Dr. Amr Nour El-Din with YouTube-style watch safeguards', async () => {
    const { SCHOLARS_CATALOG, getArchiveThumbnailUrl } = await import('../services/islamiyatApi');
    const amjad = SCHOLARS_CATALOG.find((s) => s.id === 'amjad-samir');
    const misallati = SCHOLARS_CATALOG.find((s) => s.id === 'nour-eldin-misallati');
    const amr = SCHOLARS_CATALOG.find((s) => s.id === 'amr-nour-eldin');

    expect(amjad).toBeDefined();
    expect(amjad!.identifiers.length).toBeGreaterThanOrEqual(7);
    expect(misallati).toBeDefined();
    expect(misallati!.origin).toBe('ليبيا');
    expect(amr).toBeDefined();
    expect(amr!.fileFilter).toBeTruthy();
    expect(getArchiveThumbnailUrl('LmsatEpisodes')).toBe('https://archive.org/services/img/LmsatEpisodes');

    const islamiyatFeatureDir = path.join(root, 'src/features/islamiyat');
    const islamiyatFeatureSrc = fs.existsSync(islamiyatFeatureDir)
      ? fs
          .readdirSync(islamiyatFeatureDir)
          .filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'))
          .map((f) => fs.readFileSync(path.join(islamiyatFeatureDir, f), 'utf8'))
          .join('\n')
      : '';
    const islamiyatPageSrc =
      fs.readFileSync(path.join(root, 'src/pages/IslamiyatPage.tsx'), 'utf8') +
      '\n' +
      islamiyatFeatureSrc;
    expect(islamiyatPageSrc).toContain('triedFallbackIdsRef');
    expect(islamiyatPageSrc).toContain('مقترح لك');
    expect(islamiyatPageSrc).toContain('onError={() => setImgFailed(true)}');
    expect(islamiyatPageSrc).toContain('sanitizeDownloadName');
  });
});
