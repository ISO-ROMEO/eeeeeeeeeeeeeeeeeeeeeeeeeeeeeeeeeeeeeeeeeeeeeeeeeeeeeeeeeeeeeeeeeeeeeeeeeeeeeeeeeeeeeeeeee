import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ISLAMIYAT_YT_CATEGORY_META,
  VERIFIED_YOUTUBE_CHANNELS,
  isIslamicVideoSafe,
  type YouTubeVideoItem,
} from '../services/islamiyatYouTube';

function extractChannelIds(source: string, blockRegex: RegExp): string[] {
  const match = source.match(blockRegex);
  expect(match, 'channel list block should exist').not.toBeNull();
  return [...(match?.[1] || '').matchAll(/id:\s*'(UC[A-Za-z0-9_-]{22})'/g)].map((m) => m[1]);
}

describe('Islamiyat verified scholars & Dr. Hesham Esmat feed parity', () => {
  it('keeps verified channel lists identical across server.ts, client service, and sync script', () => {
    const root = process.cwd();
    const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
    const syncSrc = fs.readFileSync(path.join(root, 'scripts/sync-islamiyat-feed.mjs'), 'utf8');

    const serverIds = extractChannelIds(serverSrc, /VERIFIED_ISLAMIYAT_CHANNELS\s*=\s*\[([\s\S]*?)\]\s*as const/);
    const syncIds = extractChannelIds(syncSrc, /VERIFIED_CHANNELS\s*=\s*\[([\s\S]*?)\];/);
    const clientIds = VERIFIED_YOUTUBE_CHANNELS.map((c) => c.id);

    expect(new Set(clientIds).size).toBe(clientIds.length);
    expect(clientIds.length).toBeGreaterThanOrEqual(35);
    expect([...serverIds].sort()).toEqual([...clientIds].sort());
    expect([...syncIds].sort()).toEqual([...clientIds].sort());
  });

  it('includes Dr. Hesham Esmat with dedicated category and live synced episodes', () => {
    const heshamId = 'UC91r0dk-tkV_1S7NrE-W7aw';
    const hesham = VERIFIED_YOUTUBE_CHANNELS.find((c) => c.id === heshamId);
    expect(hesham).toBeDefined();
    expect(hesham?.defaultCategory).toBe('hesham');
    expect(ISLAMIYAT_YT_CATEGORY_META.some((c) => c.id === 'hesham')).toBe(true);

    const feedPath = path.join(process.cwd(), 'public/data/islamiyat-feed.json');
    const raw = JSON.parse(fs.readFileSync(feedPath, 'utf8')) as {
      videos: YouTubeVideoItem[];
      totalChannels: number;
    };
    expect(raw.totalChannels).toBe(VERIFIED_YOUTUBE_CHANNELS.length);
    expect(raw.videos.length).toBeGreaterThanOrEqual(400);

    const heshamVideos = raw.videos.filter((v) => v.channelId === heshamId);
    expect(heshamVideos.length).toBeGreaterThanOrEqual(10);
    expect(heshamVideos.every((v) => v.categories.includes('hesham'))).toBe(true);
    expect(heshamVideos.every((v) => v.categories.includes('seerah'))).toBe(true);
    expect(raw.videos.every((v) => isIslamicVideoSafe(v))).toBe(true);
  });
});
