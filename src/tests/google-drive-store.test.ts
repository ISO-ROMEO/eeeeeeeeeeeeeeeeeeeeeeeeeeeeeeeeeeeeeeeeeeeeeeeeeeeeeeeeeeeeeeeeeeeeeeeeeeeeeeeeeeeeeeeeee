import { describe, expect, it } from 'vitest';
import {
  buildGoogleDriveLegacyStreamUrl,
  buildGoogleDriveProxyStreamUrl,
  buildGoogleDriveStreamUrl,
  disconnectGoogleDrive,
  DRIVE_RESUMABLE_CHUNK_BYTES,
  extractGoogleDriveFileId,
  formatByteLimitArabic,
  getGoogleDriveConnectionState,
  getGoogleDrivePlaybackCandidates,
  GOOGLE_DRIVE_SCOPES,
  isGoogleDriveAudio,
  makeGoogleDriveStoragePath,
  MAX_DRIVE_AUDIO_BYTES,
  MAX_DRIVE_IMAGE_BYTES,
  MAX_DRIVE_VIDEO_BYTES,
  parseDriveRangeHeaderOffset,
  sanitizeDriveAudioFilename,
} from '../services/googleDriveStore';
import { normalizeAudioMimeType } from '../services/firestoreAudioStore';
import { PUBLIC_RELEASES_BASE_URL } from '../services/appUpdateChecker';
import { isSafeAudioUrl } from '../services/offlineLibrary';

describe('Google Drive recitation audio helpers', () => {
  it('uses minimal drive.file scope only', () => {
    expect(GOOGLE_DRIVE_SCOPES).toEqual(['https://www.googleapis.com/auth/drive.file']);
  });

  it('extracts file IDs from storage paths and all Drive URL shapes', () => {
    const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz12345';
    expect(extractGoogleDriveFileId(makeGoogleDriveStoragePath(id))).toBe(id);
    expect(extractGoogleDriveFileId(buildGoogleDriveStreamUrl(id))).toBe(id);
    expect(extractGoogleDriveFileId(`https://drive.google.com/file/d/${id}/view?usp=sharing`)).toBe(id);
    expect(extractGoogleDriveFileId(`https://drive.google.com/uc?export=download&id=${id}`)).toBe(id);
    expect(isGoogleDriveAudio(makeGoogleDriveStoragePath(id))).toBe(true);
    expect(isGoogleDriveAudio('firestore-audio://abc/1')).toBe(false);
    expect(isGoogleDriveAudio('https://example.com/surah-001.mp3')).toBe(false);
  });

  it('generates HTTPS Drive stream URLs accepted by offlineLibrary safety check', () => {
    const url = buildGoogleDriveStreamUrl('1AbCdEfGhIjKlMnOpQrStUvWxYz12345');
    expect(url.startsWith('https://drive.usercontent.google.com/download?id=')).toBe(true);
    expect(url.includes('confirm=t')).toBe(true);
    expect(isSafeAudioUrl(url)).toBe(true);
  });

  it('sanitizes filenames with padded surah number and safe audio extension', () => {
    const mp3 = sanitizeDriveAudioFilename(76, 'AUD-20261220-WA0020.mp3');
    expect(mp3).toMatch(/^surah-076-\d+\.mp3$/);
    const m4a = sanitizeDriveAudioFilename(2, 'تلاوة البقرة.M4A');
    expect(m4a).toMatch(/^surah-002-\d+\.m4a$/);
  });

  it('exposes rememberedEmail/needsReconnect state shape and clears cleanly on disconnect', () => {
    disconnectGoogleDrive();
    const state = getGoogleDriveConnectionState();
    expect(state.connected).toBe(false);
    expect(state.email).toBeNull();
    expect(state.rememberedEmail).toBeNull();
    expect(state.needsReconnect).toBe(false);
    expect(state.expiresAt).toBeNull();
  });

  it('points app updater to the active ISO-ROMEO/FARIED-DOWNLOADER-APP releases repo', () => {
    expect(PUBLIC_RELEASES_BASE_URL).toBe(
      'https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/latest/download'
    );
  });

  it('builds ordered Drive playback fallback URLs and normalizes non-standard audio MIME types', () => {
    const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz12345';
    expect(buildGoogleDriveProxyStreamUrl(id)).toBe(`/api/gdrive/stream/${id}`);
    const list = getGoogleDrivePlaybackCandidates(buildGoogleDriveLegacyStreamUrl(id));
    expect(list).toContain(buildGoogleDriveStreamUrl(id));
    expect(list).toContain(buildGoogleDriveLegacyStreamUrl(id));
    expect(normalizeAudioMimeType('audio/mp3')).toBe('audio/mpeg');
    expect(normalizeAudioMimeType('audio/x-m4a')).toBe('audio/mp4');
    expect(normalizeAudioMimeType('application/octet-stream', 'surah-087.m4a')).toBe('audio/mp4');
  });

  it('enforces Drive v3 256 KiB chunk alignment, raised 2 GB/50 MB caps, and Range offset parsing', () => {
    expect(DRIVE_RESUMABLE_CHUNK_BYTES % (256 * 1024)).toBe(0);
    expect(DRIVE_RESUMABLE_CHUNK_BYTES).toBe(8 * 1024 * 1024);
    expect(MAX_DRIVE_AUDIO_BYTES).toBe(2 * 1024 * 1024 * 1024);
    expect(MAX_DRIVE_VIDEO_BYTES).toBe(2 * 1024 * 1024 * 1024);
    expect(MAX_DRIVE_IMAGE_BYTES).toBe(50 * 1024 * 1024);
    expect(formatByteLimitArabic(MAX_DRIVE_AUDIO_BYTES)).toBe('2 جيجابايت');
    expect(formatByteLimitArabic(MAX_DRIVE_IMAGE_BYTES)).toBe('50 ميجابايت');
    expect(parseDriveRangeHeaderOffset('bytes=0-8388607')).toBe(8388608);
    expect(parseDriveRangeHeaderOffset('bytes=0-0')).toBe(1);
    expect(parseDriveRangeHeaderOffset(null)).toBeNull();
    expect(parseDriveRangeHeaderOffset('invalid')).toBeNull();
  });
});
