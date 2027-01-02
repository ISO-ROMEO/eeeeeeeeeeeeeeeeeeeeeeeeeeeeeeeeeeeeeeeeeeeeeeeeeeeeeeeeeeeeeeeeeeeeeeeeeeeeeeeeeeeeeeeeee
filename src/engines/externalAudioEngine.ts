import { resolveExternalPlayableUrl } from '../services/externalAudioCache';
import { setNativeMediaPlaying } from '../services/nativeAdhan';
import { clearMediaSession, updateMediaSession } from '../platform';
import { claimActiveAudioOwner, registerAudioOwner } from './audioCoordinator';

export type ExternalAudioKind = 'nasheed' | 'reciter' | 'archive' | 'shared';

export interface ExternalAudioTrack {
  id: string;
  kind: ExternalAudioKind;
  title: string;
  artist: string;
  subtitle?: string;
  url: string;
  sourceRoute: string;
  durationHintSec?: number;
  meta?: Record<string, string | number>;
}

export interface ExternalAudioSnapshot {
  track: ExternalAudioTrack | null;
  playlist: ExternalAudioTrack[];
  isPlaying: boolean;
  isBuffering: boolean;
  isOffline: boolean;
  duration: number;
  autoPlayNext: boolean;
  playbackRate: number;
  error: string | null;
}

type StateListener = (snap: ExternalAudioSnapshot) => void;
type TimeListener = (currentTime: number, duration: number) => void;

const DEFAULT_SNAPSHOT: ExternalAudioSnapshot = {
  track: null,
  playlist: [],
  isPlaying: false,
  isBuffering: false,
  isOffline: false,
  duration: 0,
  autoPlayNext: true,
  playbackRate: 1,
  error: null,
};

function getArtworkUrl(): string {
  try {
    const base = import.meta.env.BASE_URL || '/';
    return `${base}app-icon-512.png`;
  } catch {
    return '/app-icon-512.png';
  }
}

/**
 * Persistent singleton audio engine for Nasheeds, External Reciters, Islamiyat
 * archive audio, and shared audio links. Lives outside React routes so playback
 * continues seamlessly when returning to the Home screen or switching tabs.
 */
class ExternalAudioEngineSingleton {
  private audio: HTMLAudioElement | null = null;
  private state: ExternalAudioSnapshot = { ...DEFAULT_SNAPSHOT };
  private activeObjectUrl: string | null = null;
  private playRequestId = 0;
  private lastTimeEmitMs = 0;
  private stateListeners = new Set<StateListener>();
  private timeListeners = new Set<TimeListener>();

  constructor() {
    if (typeof Audio !== 'undefined') {
      const el = new Audio();
      el.preload = 'none';
      el.setAttribute('playsinline', '');
      this.audio = el;
      this.bindEvents(el);
    }

    registerAudioOwner('external', {
      pause: () => this.pause(),
      onMediaCommand: (cmd) => {
        if (cmd === 'toggle') {
          this.togglePlayPause();
        } else if (cmd === 'stop') {
          this.pause();
          setNativeMediaPlaying(false);
        } else if (cmd === 'play') {
          void this.resume();
        } else if (cmd === 'pause') {
          this.pause();
        }
      },
    });
  }

  private emitState(): void {
    const snap = this.getSnapshot();
    for (const cb of this.stateListeners) cb(snap);
  }

  private emitTime(force = false): void {
    if (!this.audio) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - this.lastTimeEmitMs < 220) return;
    this.lastTimeEmitMs = now;
    const cur = Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
    const dur =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? this.audio.duration
        : this.state.duration;
    for (const cb of this.timeListeners) cb(cur, dur);
  }

  private syncMediaSession(isPlaying: boolean): void {
    const track = this.state.track;
    if (!track) return;
    updateMediaSession({
      owner: 'external',
      title: track.title,
      artist: track.artist,
      album:
        track.subtitle ||
        (track.kind === 'nasheed'
          ? 'الأناشيد الإسلامية'
          : track.kind === 'reciter'
            ? 'قُرّاء القرآن الكريم'
            : 'تطبيق القارئ فريد حسين'),
      artworkUrl: getArtworkUrl(),
      isPlaying,
      durationSec: this.getDuration(),
      currentSec: this.getCurrentTime(),
      playbackRate: this.state.playbackRate,
      onPlay: () => void this.resume(),
      onPause: () => this.pause(),
      onStop: () => this.stopAndClose(),
      onPrev: this.canStep(-1) ? () => this.step(-1) : undefined,
      onNext: this.canStep(1) ? () => this.step(1) : undefined,
      onSeekTo: (sec) => this.seek(sec),
    });
  }

  private revokeObjectUrl(): void {
    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // ignore
      }
      this.activeObjectUrl = null;
    }
  }

  private bindEvents(el: HTMLAudioElement): void {
    el.addEventListener('play', () => {
      const track = this.state.track;
      if (!track) return;
      claimActiveAudioOwner('external');
      this.state = { ...this.state, isPlaying: true, isBuffering: false, error: null };
      this.emitState();
      setNativeMediaPlaying(true, {
        title: track.title,
        artist: track.artist,
      });
      this.syncMediaSession(true);
    });

    el.addEventListener('pause', () => {
      this.state = { ...this.state, isPlaying: false };
      this.emitState();
      // Battery saver: immediately release wake locks & stop foreground service on pause
      setNativeMediaPlaying(false);
      this.syncMediaSession(false);
    });

    el.addEventListener('waiting', () => {
      if (!this.state.track) return;
      this.state = { ...this.state, isBuffering: true };
      this.emitState();
    });

    el.addEventListener('canplay', () => {
      if (!this.state.track) return;
      if (this.state.isBuffering) {
        this.state = { ...this.state, isBuffering: false };
        this.emitState();
      }
    });

    el.addEventListener('loadedmetadata', () => {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0) {
        this.state = { ...this.state, duration: d };
        this.emitState();
      }
      this.emitTime(true);
    });

    el.addEventListener('timeupdate', () => {
      this.emitTime(false);
    });

    el.addEventListener('seeked', () => {
      this.emitTime(true);
    });

    el.addEventListener('ended', () => {
      this.state = { ...this.state, isPlaying: false, isBuffering: false };
      this.emitState();
      this.emitTime(true);
      if (this.state.autoPlayNext && this.canStep(1)) {
        this.step(1);
        return;
      }
      setNativeMediaPlaying(false);
      this.syncMediaSession(false);
    });

    el.addEventListener('error', () => {
      if (!this.state.track) return;
      const errMsg = 'تعذّر بث هذا الملف الصوتي الآن. تحقق من الاتصال أو نزّله أولًا.';
      this.state = { ...this.state, isPlaying: false, isBuffering: false, error: errMsg };
      this.emitState();
      // Release foreground service and wake locks immediately on error
      setNativeMediaPlaying(false);
    });
  }

  subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  subscribeTime(listener: TimeListener): () => void {
    this.timeListeners.add(listener);
    listener(this.getCurrentTime(), this.getDuration());
    return () => {
      this.timeListeners.delete(listener);
    };
  }

  getSnapshot(): ExternalAudioSnapshot {
    return { ...this.state };
  }

  getCurrentTime(): number {
    return this.audio && Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
  }

  getDuration(): number {
    if (this.audio && Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
      return this.audio.duration;
    }
    return this.state.duration || 0;
  }

  canStep(direction: 1 | -1): boolean {
    const { track, playlist } = this.state;
    if (!track || playlist.length === 0) return false;
    const idx = playlist.findIndex((t) => t.url === track.url);
    if (idx < 0) return false;
    const nextIdx = idx + direction;
    return nextIdx >= 0 && nextIdx < playlist.length;
  }

  async playTrack(
    track: ExternalAudioTrack,
    playlistContext?: ExternalAudioTrack[],
    options?: { toggleIfSame?: boolean; onError?: (message: string) => void }
  ): Promise<void> {
    const el = this.audio;
    if (!el || !track.url) return;

    const toggleIfSame = options?.toggleIfSame !== false;
    if (toggleIfSame && this.state.track?.url === track.url) {
      if (el.paused) {
        await this.resume(options?.onError);
      } else {
        this.pause();
      }
      return;
    }

    claimActiveAudioOwner('external');
    const reqId = ++this.playRequestId;
    const nextPlaylist =
      playlistContext && playlistContext.length > 0 ? playlistContext : this.state.playlist;

    this.state = {
      ...this.state,
      track,
      playlist: nextPlaylist,
      isBuffering: true,
      duration: track.durationHintSec || 0,
      error: null,
    };
    this.emitState();
    this.emitTime(true);

    let playableUrl = track.url;
    try {
      playableUrl = await resolveExternalPlayableUrl(track.url);
    } catch (err) {
      console.warn('[externalAudioEngine] cache lookup failed; streaming directly:', err instanceof Error ? err.message : String(err));
      playableUrl = track.url;
    }

    if (reqId !== this.playRequestId) {
      if (playableUrl.startsWith('blob:') && playableUrl !== this.activeObjectUrl) {
        try {
          URL.revokeObjectURL(playableUrl);
        } catch {
          // ignore
        }
      }
      return;
    }

    if (this.activeObjectUrl && this.activeObjectUrl !== playableUrl) {
      this.revokeObjectUrl();
    }
    if (playableUrl.startsWith('blob:')) {
      this.activeObjectUrl = playableUrl;
    }

    this.state = {
      ...this.state,
      isOffline: playableUrl !== track.url,
    };
    this.emitState();

    el.src = playableUrl;
    el.playbackRate = this.state.playbackRate;
    el.load();

    try {
      await el.play();
    } catch (err) {
      if (reqId !== this.playRequestId) return;
      const name = (err as { name?: string } | null)?.name;
      if (name === 'AbortError') return;
      console.warn('[externalAudioEngine] playTrack failed:', name || (err instanceof Error ? err.message : String(err)));
      const errMsg = this.state.isOffline
        ? 'تعذّر تشغيل الملف المحفوظ.'
        : 'تعذّر تشغيل المقطع الآن. تحقق من الاتصال أو نزّله أولًا.';
      this.state = { ...this.state, isPlaying: false, isBuffering: false, error: errMsg };
      this.emitState();
      setNativeMediaPlaying(false);
      options?.onError?.(errMsg);
    }
  }

  async resume(onError?: (message: string) => void): Promise<void> {
    const el = this.audio;
    if (!el || !this.state.track) return;
    claimActiveAudioOwner('external');
    try {
      await el.play();
    } catch (err) {
      const name = (err as { name?: string } | null)?.name;
      if (name === 'AbortError') return;
      console.warn('[externalAudioEngine] resume failed:', name || (err instanceof Error ? err.message : String(err)));
      this.state = { ...this.state, isPlaying: false, isBuffering: false };
      this.emitState();
      setNativeMediaPlaying(false);
      onError?.('تعذّر استئناف التشغيل. اضغط مرة أخرى.');
    }
  }

  pause(): void {
    this.audio?.pause();
  }

  togglePlayPause(): void {
    const el = this.audio;
    if (!el || !this.state.track) return;
    if (el.paused) {
      void this.resume();
    } else {
      this.pause();
    }
  }

  step(direction: 1 | -1): void {
    const { track, playlist } = this.state;
    if (!track || playlist.length === 0) return;
    const idx = playlist.findIndex((t) => t.url === track.url);
    if (idx < 0) return;
    const nextIdx = idx + direction;
    if (nextIdx >= 0 && nextIdx < playlist.length) {
      void this.playTrack(playlist[nextIdx], playlist, { toggleIfSame: false });
    }
  }

  seek(nextSec: number): void {
    const el = this.audio;
    if (!el || !Number.isFinite(nextSec)) return;
    const total = this.getDuration();
    const clamped = total > 0 ? Math.min(total, Math.max(0, nextSec)) : Math.max(0, nextSec);
    try {
      el.currentTime = clamped;
    } catch {
      // ignore InvalidStateError on strict WebViews
    }
    this.emitTime(true);
  }

  jumpBy(deltaSec: number): void {
    this.seek(this.getCurrentTime() + deltaSec);
  }

  setAutoPlayNext(enabled: boolean): void {
    this.state = { ...this.state, autoPlayNext: enabled };
    this.emitState();
  }

  setPlaybackRate(rate: number): void {
    const safe = Math.min(2, Math.max(0.5, rate || 1));
    if (this.audio) {
      this.audio.playbackRate = safe;
    }
    this.state = { ...this.state, playbackRate: safe };
    this.emitState();
  }

  stopAndClose(): void {
    this.playRequestId += 1;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.revokeObjectUrl();
    this.state = {
      ...DEFAULT_SNAPSHOT,
      autoPlayNext: this.state.autoPlayNext,
      playbackRate: this.state.playbackRate,
    };
    this.emitState();
    this.emitTime(true);
    clearMediaSession('external');
    setNativeMediaPlaying(false);
  }
}

export const externalAudioEngine = new ExternalAudioEngineSingleton();
