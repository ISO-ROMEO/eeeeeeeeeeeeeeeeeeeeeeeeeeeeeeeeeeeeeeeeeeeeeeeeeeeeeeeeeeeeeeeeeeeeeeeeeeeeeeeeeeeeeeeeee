import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { cacheAudioFile, isVideoMediaUrl } from '../services/audioCache';
import {
  compressTextForStorage,
  decompressTextFromStorage,
  supportsGzipStreams,
} from '../utils/compression';

const root = process.cwd();

describe('Mishkat chunked streaming, zero local video cache, and compression', () => {
  it('identifies video URLs accurately and rejects audio URLs', () => {
    expect(isVideoMediaUrl('https://example.com/reel.mp4')).toBe(true);
    expect(isVideoMediaUrl('https://example.com/clip.webm?v=1')).toBe(true);
    expect(isVideoMediaUrl('https://example.com/video.mov#t=2')).toBe(true);
    expect(isVideoMediaUrl('/api/gdrive/stream/abc123?kind=video')).toBe(true);

    expect(isVideoMediaUrl('https://example.com/surah076.mp3')).toBe(false);
    expect(isVideoMediaUrl('https://example.com/recitation.m4a')).toBe(false);
    expect(isVideoMediaUrl('https://example.com/adhan.ogg')).toBe(false);
    expect(isVideoMediaUrl('')).toBe(false);
  });

  it('refuses to cache Mishkat/video URLs locally in cacheAudioFile', async () => {
    expect(await cacheAudioFile('https://example.com/reel.mp4')).toBe(false);
    expect(await cacheAudioFile('/api/gdrive/stream/xyz123?kind=video')).toBe(false);
  });

  it('compresses and round-trips repetitive JSON/text payloads via gzip when supported', async () => {
    const sample = JSON.stringify(
      Array.from({ length: 60 }, (_, i) => ({
        id: `ayah-${i}`,
        surah: 'الإنسان',
        text: 'إِنَّا هَدَيْنَاهُ السَّبِيلَ إِمَّا شَاكِرًا وَإِمَّا كَفُورًا',
      }))
    );
    const packed = await compressTextForStorage(sample);
    if (supportsGzipStreams()) {
      expect(packed.startsWith('gz1:')).toBe(true);
      expect(packed.length).toBeLessThan(sample.length);
      expect(await decompressTextFromStorage(packed)).toBe(sample);
    } else {
      expect(packed).toBe(sample);
    }
    // Plain unprefixed strings pass through cleanly
    expect(await decompressTextFromStorage('{"ok":true}')).toBe('{"ok":true}');
  });

  it('enforces HTTP 206 chunked streaming, no-store video headers, and SW NetworkOnly rules', () => {
    const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
    const viteSrc = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
    const reelCardSrc = fs.readFileSync(
      path.join(root, 'src/features/reels/SingleReelCard.tsx'),
      'utf8'
    );

    expect(serverSrc).toContain('VIDEO_CHUNK_BYTES');
    expect(serverSrc).toContain("no-store, no-cache, must-revalidate, no-transform");
    expect(serverSrc).toContain("res.status(410)");
    expect(serverSrc).not.toContain("execFileAsync('ffmpeg'");
    expect(viteSrc).toContain("handler: 'NetworkOnly'");
    expect(viteSrc).toContain('\\/uploads\\/(?!reels\\/)');
    expect(reelCardSrc).toContain("preload={isActive ? 'metadata' : 'none'}");
    expect(reelCardSrc).not.toContain('tryAuthenticatedVideoFallback');
  });

  it('ships lightweight showcase WebP assets and references all 4 studio montages in download.html', () => {
    const downloadHtml = fs.readFileSync(path.join(root, 'public/download.html'), 'utf8');
    const expectedShowcase = [
      '01-quran.webp',
      '02-audio.webp',
      '03-nasheeds.webp',
      '04-islamiyat.webp',
      '05-reels.webp',
      '06-prayer.webp',
      '07-azkar.webp',
      '08-desktop.webp',
    ];
    let showcaseBytes = 0;
    for (const file of expectedShowcase) {
      const full = path.join(root, 'public/assets/images/showcase', file);
      expect(fs.existsSync(full)).toBe(true);
      showcaseBytes += fs.statSync(full).size;
    }
    // Keep showcase fast & lightweight (< 450 KB total)
    expect(showcaseBytes).toBeLessThan(450 * 1024);

    const expectedMontages = [
      'montage-ecosystem.webp',
      'montage-themes.webp',
      'montage-quran-suite.webp',
      'montage-worship-media.webp',
    ];
    let montageBytes = 0;
    for (const file of expectedMontages) {
      const full = path.join(root, 'public/assets/images/gallery/montages', file);
      expect(fs.existsSync(full)).toBe(true);
      montageBytes += fs.statSync(full).size;
      expect(downloadHtml).toContain(`./assets/images/gallery/montages/${file}`);
    }
    // Keep hero & studio montages crisp yet lightweight (< 350 KB total)
    expect(montageBytes).toBeLessThan(350 * 1024);
  });
});
