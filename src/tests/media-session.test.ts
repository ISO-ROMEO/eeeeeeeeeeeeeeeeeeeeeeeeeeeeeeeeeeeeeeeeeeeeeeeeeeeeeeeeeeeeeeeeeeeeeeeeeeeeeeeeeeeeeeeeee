import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearMediaSession,
  getMediaSessionOwner,
  updateMediaSession,
} from '../platform';

describe('MediaSession ownership and cleanup (B3)', () => {
  let metadata: unknown = null;
  let playbackState = 'none';
  const handlers = new Map<string, unknown>();

  beforeEach(() => {
    metadata = null;
    playbackState = 'none';
    handlers.clear();

    class FakeMediaMetadata {
      constructor(public init: Record<string, unknown>) {}
    }

    vi.stubGlobal('MediaMetadata', FakeMediaMetadata);
    Object.defineProperty(navigator, 'mediaSession', {
      configurable: true,
      value: {
        get metadata() {
          return metadata;
        },
        set metadata(v: unknown) {
          metadata = v;
        },
        get playbackState() {
          return playbackState;
        },
        set playbackState(v: string) {
          playbackState = v;
        },
        setActionHandler(action: string, cb: unknown) {
          handlers.set(action, cb);
        },
        setPositionState: vi.fn(),
      },
    });
    clearMediaSession();
  });

  afterEach(() => {
    clearMediaSession();
    vi.unstubAllGlobals();
  });

  it('prevents idle primary updates from overwriting active external or adhan metadata', () => {
    updateMediaSession({
      owner: 'external',
      title: 'نشيد',
      artist: 'منشد',
      album: 'الأناشيد',
      artworkUrl: '/icon.svg',
      isPlaying: true,
      durationSec: 120,
      currentSec: 5,
      playbackRate: 1,
      onPlay: vi.fn(),
      onPause: vi.fn(),
    });
    expect(getMediaSessionOwner()).toBe('external');

    updateMediaSession({
      owner: 'primary',
      title: 'سورة الفاتحة',
      artist: 'فريد حسين',
      album: 'المصحف',
      artworkUrl: '/icon.svg',
      isPlaying: false,
      durationSec: 60,
      currentSec: 0,
      playbackRate: 1,
      onPlay: vi.fn(),
      onPause: vi.fn(),
    });

    expect(getMediaSessionOwner()).toBe('external');
    expect((metadata as { init: { title: string } }).init.title).toBe('نشيد');
  });

  it('clears metadata, playbackState, and all action handlers when the active owner stops', () => {
    updateMediaSession({
      owner: 'adhan',
      title: 'أذان الفجر',
      artist: 'مكة',
      album: 'التنبيهات',
      artworkUrl: '/icon.svg',
      isPlaying: true,
      durationSec: 180,
      currentSec: 10,
      playbackRate: 1,
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onStop: vi.fn(),
    });

    // Wrong owner cannot clear active adhan session
    clearMediaSession('primary');
    expect(getMediaSessionOwner()).toBe('adhan');
    expect(metadata).not.toBeNull();

    // Active owner clears everything completely
    clearMediaSession('adhan');
    expect(getMediaSessionOwner()).toBeNull();
    expect(metadata).toBeNull();
    expect(playbackState).toBe('none');
    expect(handlers.get('play')).toBeNull();
    expect(handlers.get('pause')).toBeNull();
    expect(handlers.get('stop')).toBeNull();
    expect(handlers.get('nexttrack')).toBeNull();
    expect(handlers.get('previoustrack')).toBeNull();
    expect(handlers.get('seekto')).toBeNull();
  });
});
