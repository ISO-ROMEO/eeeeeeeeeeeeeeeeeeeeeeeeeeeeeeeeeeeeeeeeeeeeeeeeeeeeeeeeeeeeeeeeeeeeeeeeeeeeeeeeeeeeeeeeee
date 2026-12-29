import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHUNK_SIZE_BYTES,
  MAX_AUDIO_BYTES,
  MAX_AUDIO_CHUNKS,
  base64ToBytes,
  bytesToBase64,
  extractFirestoreAudioId,
  formatChunkDocId,
  isFirestoreAudioUrl,
  makeFirestoreAudioUrl,
  normalizeAudioMimeType,
  parseFirestoreAudioUrl,
  sliceAudioIntoChunks,
} from '../services/firestoreAudioStore';
import { isSafeAudioUrl } from '../services/offlineLibrary';

describe('Firestore Chunked Audio Store (WhatsApp-style direct upload)', () => {
  it('parses and formats firestore-audio:// URLs safely', () => {
    const versioned = makeFirestoreAudioUrl('rec_abc123', 1766320000123);
    expect(versioned).toBe('firestore-audio://rec_abc123/1766320000123');
    expect(isFirestoreAudioUrl(versioned)).toBe(true);
    expect(parseFirestoreAudioUrl(versioned)).toEqual({
      recitationId: 'rec_abc123',
      version: 1766320000123,
    });
    expect(extractFirestoreAudioId(versioned)).toBe('rec_abc123');

    const unversioned = makeFirestoreAudioUrl('rec-xyz');
    expect(unversioned).toBe('firestore-audio://rec-xyz');
    expect(parseFirestoreAudioUrl(unversioned)).toEqual({
      recitationId: 'rec-xyz',
      version: null,
    });

    expect(isFirestoreAudioUrl('https://example.com/a.mp3')).toBe(false);
    expect(parseFirestoreAudioUrl('firestore-audio://bad/../../x')).toBeNull();
    expect(formatChunkDocId(0, 12345)).toBe('12345_0000');
    expect(formatChunkDocId(12)).toBe('0012');
  });

  it('keeps chunk Base64 payload safely under Firestore 1 MiB limit and rule cap', () => {
    const maxRaw = new Uint8Array(CHUNK_SIZE_BYTES);
    maxRaw.fill(0xab);
    const b64 = bytesToBase64(maxRaw);
    expect(b64.length).toBeLessThan(850_000);
    expect(CHUNK_SIZE_BYTES).toBeLessThan(600_000);
    expect(MAX_AUDIO_CHUNKS).toBe(500);
    expect(MAX_AUDIO_BYTES).toBe(100 * 1024 * 1024);
    expect(Math.ceil(MAX_AUDIO_BYTES / CHUNK_SIZE_BYTES)).toBeLessThan(MAX_AUDIO_CHUNKS);
  });

  it('slices and round-trips binary data across chunk and Base64 boundaries without loss', () => {
    const size = 25000;
    const original = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      original[i] = (i * 37 + 13) & 0xff;
    }

    const chunks = sliceAudioIntoChunks(original, 8192);
    expect(chunks.length).toBe(4);
    expect(chunks[0].byteLength).toBe(8192);
    expect(chunks[3].byteLength).toBe(size - 8192 * 3);

    const rebuilt = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      const encoded = bytesToBase64(chunk);
      const decoded = base64ToBytes(encoded);
      rebuilt.set(decoded, offset);
      offset += decoded.byteLength;
    }
    expect(offset).toBe(size);
    expect(rebuilt).toEqual(original);
  });

  it('accepts valid firestore-audio:// URLs in isSafeAudioUrl and rejects traversal', () => {
    expect(isSafeAudioUrl('firestore-audio://rec_123')).toBe(true);
    expect(isSafeAudioUrl('firestore-audio://rec_123/1766320000123')).toBe(true);
    expect(isSafeAudioUrl('firestore-audio://rec_123/../../etc')).toBe(false);
    expect(isSafeAudioUrl('javascript:alert(1)')).toBe(false);
  });

  it('normalizes legacy and ambiguous audio MIME types consistently', () => {
    expect(normalizeAudioMimeType('audio/mp3')).toBe('audio/mpeg');
    expect(normalizeAudioMimeType('audio/x-m4a')).toBe('audio/mp4');
    expect(normalizeAudioMimeType('audio/octet-stream', 'surah.m4a')).toBe('audio/mp4');
    expect(normalizeAudioMimeType('', 'surah.opus')).toBe('audio/ogg');
    expect(normalizeAudioMimeType('')).toBe('audio/mpeg');
  });
});

describe('audioEngine stale blob recovery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('attempts onBlobRecovery once per failing blob URL and preserves position/autoPlay', async () => {
    const listeners = new Map<string, Array<() => void>>();
    const mockAudio = {
      src: '',
      preload: '',
      currentTime: 0,
      duration: 120,
      paused: false,
      ended: false,
      readyState: 2,
      volume: 1,
      playbackRate: 1,
      error: { code: 3 },
      setAttribute: vi.fn(),
      removeAttribute: vi.fn(),
      addEventListener: vi.fn((event: string, cb: () => void) => {
        const list = listeners.get(event) || [];
        list.push(cb);
        listeners.set(event, list);
      }),
      load: vi.fn(),
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(() => {
        mockAudio.paused = true;
      }),
    };

    vi.stubGlobal(
      'Audio',
      class {
        constructor() {
          return mockAudio;
        }
      }
    );

    const { audioEngine } = await import('../engines/audioEngine');
    const onBlobRecovery = vi.fn().mockResolvedValue(true);
    const onError = vi.fn();

    audioEngine.setCallbacks({ onBlobRecovery, onError });
    audioEngine.loadTrack('blob:https://app.local/dead-1', { autoPlay: true });

    mockAudio.currentTime = 42.5;
    listeners.get('seeked')?.forEach((cb) => cb());

    // First failure triggers recovery silently (no error toast/report)
    listeners.get('error')?.forEach((cb) => cb());
    await new Promise((r) => setTimeout(r, 0));

    expect(onBlobRecovery).toHaveBeenCalledTimes(1);
    expect(onBlobRecovery).toHaveBeenCalledWith({
      resumeAtSec: 42.5,
      autoPlay: true,
      failedUrl: 'blob:https://app.local/dead-1',
    });
    expect(onError).not.toHaveBeenCalled();

    // Repeated failure on the same blob URL does NOT loop; it emits onError
    listeners.get('error')?.forEach((cb) => cb());
    expect(onBlobRecovery).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);

    // If recovery returns false on a new blob URL, onError fires after the single attempt
    onBlobRecovery.mockResolvedValueOnce(false);
    onError.mockClear();
    audioEngine.loadTrack('blob:https://app.local/dead-2', { autoPlay: false });
    mockAudio.paused = true;
    listeners.get('error')?.forEach((cb) => cb());
    await new Promise((r) => setTimeout(r, 0));

    expect(onBlobRecovery).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
