import { setNativeMediaPlaying } from '../services/nativeAdhan';
import { claimActiveAudioOwner, registerAudioOwner } from './audioCoordinator';

export interface AudioEngineCallbacks {
  onPlayStateChange?: (isPlaying: boolean) => void;
  onDurationChange?: (durationSec: number) => void;
  onEnded?: () => void;
  onError?: (message: string) => void;
  onBlobRecovery?: (info: {
    resumeAtSec: number;
    autoPlay: boolean;
    failedUrl: string;
  }) => Promise<boolean> | boolean;
}

class AudioEngineSingleton {
  private audio: HTMLAudioElement | null = null;
  private currentUrl = '';
  private fallbackUrls: string[] = [];
  private fallbackIndex = 0;
  private targetVolume = 1;
  private fadeMultiplier = 1;
  private fadeRafId: number | null = null;
  private fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private pendingSeekSec: number | null = null;
  private pendingAutoPlay = false;

  private abLoopEnabled = false;
  private abStartSec: number | null = null;
  private abEndSec: number | null = null;

  private timeListeners = new Set<(sec: number, durationSec: number) => void>();
  private callbacks: AudioEngineCallbacks = {};
  private lastEmitMs = 0;
  private lastValidTimeSec = 0;
  private blobRecoveryAttemptedForUrl = '';
  private trackTitle = 'القارئ فريد حسين';
  private trackArtist = 'تلاوة قرآنية';

  constructor() {
    if (typeof Audio !== 'undefined') {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      this.audio = el;
      this.bindEvents(el);
    }
    registerAudioOwner('primary', {
      pause: () => this.pause(),
      onMediaCommand: (cmd) => {
        if (cmd === 'toggle') {
          void this.togglePlayPause();
        } else if (cmd === 'stop') {
          this.pause();
          setNativeMediaPlaying(false);
        } else if (cmd === 'play') {
          void this.play();
        } else if (cmd === 'pause') {
          this.pause();
        }
      },
    });
  }

  setTrackMeta(meta: { title?: string; artist?: string }) {
    if (meta.title && meta.title.trim()) this.trackTitle = meta.title.trim();
    if (meta.artist && meta.artist.trim()) this.trackArtist = meta.artist.trim();
    if (this.isPlaying()) {
      setNativeMediaPlaying(true, {
        title: this.trackTitle,
        artist: this.trackArtist,
      });
    }
  }

  private bindEvents(el: HTMLAudioElement) {
    el.addEventListener('play', () => {
      claimActiveAudioOwner('primary');
      this.callbacks.onPlayStateChange?.(true);
      setNativeMediaPlaying(true, {
        title: this.trackTitle,
        artist: this.trackArtist,
      });
    });

    el.addEventListener('pause', () => {
      this.callbacks.onPlayStateChange?.(false);
      // Battery saver: immediately stop foreground keep-alive & release wake locks when paused
      setNativeMediaPlaying(false);
    });

    el.addEventListener('loadedmetadata', () => {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0) {
        this.callbacks.onDurationChange?.(d);
      }
      if (this.pendingSeekSec !== null) {
        const target = this.pendingSeekSec;
        this.pendingSeekSec = null;
        try {
          const maxSeek = Number.isFinite(d) && d > 0 ? Math.max(0, d - 0.1) : target;
          el.currentTime = Math.min(Math.max(0, target), maxSeek);
        } catch {
          // Ignore InvalidStateError on strict WebViews
        }
      }
      if (this.pendingAutoPlay) {
        this.pendingAutoPlay = false;
        void this.play();
      }
      this.emitTimeNow(true);
    });

    el.addEventListener('canplay', () => {
      if (this.pendingAutoPlay) {
        this.pendingAutoPlay = false;
        void this.play();
      }
    });

    el.addEventListener('timeupdate', () => {
      // Enforce A-B loop outside React
      if (
        this.abLoopEnabled &&
        this.abStartSec !== null &&
        this.abEndSec !== null &&
        this.abEndSec > this.abStartSec
      ) {
        if (el.currentTime >= this.abEndSec || el.currentTime < this.abStartSec - 0.5) {
          try {
            el.currentTime = this.abStartSec;
          } catch {
            // Ignore InvalidStateError while buffering on strict WebViews
          }
        }
      }

      if (Number.isFinite(el.currentTime) && el.currentTime > 0) {
        this.lastValidTimeSec = el.currentTime;
      }

      const now = performance.now();
      if (now - this.lastEmitMs >= 220) {
        this.lastEmitMs = now;
        this.emitTimeNow(false);
      }
    });

    el.addEventListener('seeked', () => {
      if (Number.isFinite(el.currentTime) && el.currentTime > 0) {
        this.lastValidTimeSec = el.currentTime;
      }
      this.emitTimeNow(true);
    });

    el.addEventListener('ended', () => {
      this.callbacks.onPlayStateChange?.(false);
      setNativeMediaPlaying(false);
      this.emitTimeNow(true);
      this.callbacks.onEnded?.();
    });

    el.addEventListener('error', () => {
      if (!this.currentUrl) return;
      // Auto-recover across ordered fallback URLs (e.g. cached blob -> proxy stream -> direct Drive URL)
      if (this.tryNextFallback(el)) {
        return;
      }

      const failedUrl = this.currentUrl;
      const shouldResume = this.pendingAutoPlay || !el.paused;
      this.pendingAutoPlay = false;
      this.callbacks.onPlayStateChange?.(false);
      setNativeMediaPlaying(false);
      const code = el.error?.code;
      const isBlobSrc = failedUrl.startsWith('blob:');
      const isDriveSrc = /drive\.google\.com|drive\.usercontent\.google\.com|\/api\/gdrive\/stream\//i.test(
        failedUrl
      );
      const isLocalUpload = /\/uploads\//i.test(failedUrl);
      const msg = isBlobSrc
        ? 'تعذّر تشغيل الملف الصوتي المحفوظ مؤقتًا — جارٍ إعادة التحميل، أو احذف التنزيل وأعد تشغيله.'
        : isLocalUpload
          ? 'الملف الصوتي المرفوع محليًا غير متوفر على هذا الخادم. أعد رفعه عبر التخزين السحابي أو المساحة السحابية.'
          : isDriveSrc
            ? 'تعذّر تشغيل الملف من المساحة السحابية. تأكد من ضبط صلاحية المشاركة للرابط أو أعد المحاولة.'
            : code === 2
              ? 'تعذّر تحميل الملف الصوتي بسبب الشبكة. تحقق من الاتصال أو نزّل التلاوة للاستماع دون إنترنت.'
              : code === 3
                ? 'حدث خطأ أثناء فك ترميز الملف الصوتي. يرجى إعادة رفع التلاوة بصيغة MP3 أو M4A.'
                : code === 4
                  ? 'الرابط الصوتي غير صالح أو الصيغة غير مدعومة على هذا الجهاز.'
                  : 'تعذّر تشغيل الملف الصوتي لهذه التلاوة.';
      if (this.tryBlobRecovery(failedUrl, shouldResume, msg)) {
        return;
      }
      this.callbacks.onError?.(msg);
    });
  }

  private tryBlobRecovery(
    failedUrl: string,
    autoPlay: boolean,
    fallbackErrorMsg: string
  ): boolean {
    if (
      !failedUrl.startsWith('blob:') ||
      !this.callbacks.onBlobRecovery ||
      this.blobRecoveryAttemptedForUrl === failedUrl
    ) {
      return false;
    }
    this.blobRecoveryAttemptedForUrl = failedUrl;
    const resumeAtSec = this.lastValidTimeSec;
    Promise.resolve()
      .then(() => this.callbacks.onBlobRecovery?.({ resumeAtSec, autoPlay, failedUrl }))
      .then((recovered) => {
        if (!recovered && this.currentUrl === failedUrl) {
          this.callbacks.onError?.(fallbackErrorMsg);
        }
      })
      .catch(() => {
        if (this.currentUrl === failedUrl) {
          this.callbacks.onError?.(fallbackErrorMsg);
        }
      });
    return true;
  }

  private tryNextFallback(el: HTMLAudioElement, forceAutoPlay = false): boolean {
    while (this.fallbackIndex < this.fallbackUrls.length) {
      const nextUrl = this.fallbackUrls[this.fallbackIndex++];
      if (!nextUrl || nextUrl === this.currentUrl) continue;
      const shouldResume = forceAutoPlay || this.pendingAutoPlay || !el.paused;
      this.currentUrl = nextUrl;
      el.src = nextUrl;
      el.load();
      if (shouldResume) {
        this.pendingAutoPlay = true;
        el.play().catch((err) => {
          const name = (err as { name?: string } | null)?.name;
          if (name === 'NotAllowedError') {
            this.pendingAutoPlay = false;
            this.callbacks.onPlayStateChange?.(false);
          } else if (name !== 'AbortError') {
            console.warn('[audioEngine] fallback autoplay failed:', err instanceof Error ? err.message : String(err));
          }
        });
      }
      return true;
    }
    return false;
  }

  private emitTimeNow(force: boolean) {
    if (!this.audio) return;
    if (force) this.lastEmitMs = performance.now();
    const cur = Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
    const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
    for (const cb of this.timeListeners) {
      cb(cur, dur);
    }
  }

  setCallbacks(callbacks: AudioEngineCallbacks) {
    this.callbacks = callbacks;
  }

  subscribeTime(cb: (sec: number, durationSec: number) => void): () => void {
    this.timeListeners.add(cb);
    cb(this.getCurrentTimeSec(), this.getDurationSec());
    return () => {
      this.timeListeners.delete(cb);
    };
  }

  loadTrack(
    url: string,
    opts?: {
      autoPlay?: boolean;
      initialSeekSec?: number | null;
      durationHintSec?: number;
      fallbackUrl?: string;
      fallbackUrls?: string[];
    }
  ) {
    if (!this.audio) return;
    this.resetFade();

    if (!url) {
      this.currentUrl = '';
      this.fallbackUrls = [];
      this.fallbackIndex = 0;
      this.lastValidTimeSec = 0;
      this.blobRecoveryAttemptedForUrl = '';
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      setNativeMediaPlaying(false);
      this.callbacks.onPlayStateChange?.(false);
      this.emitTimeNow(true);
      return;
    }

    const sameUrl = this.currentUrl === url && Boolean(this.audio.src);
    const mergedFallbacks: string[] = [];
    if (opts?.fallbackUrls?.length) {
      for (const u of opts.fallbackUrls) {
        if (u && u !== url && !mergedFallbacks.includes(u)) mergedFallbacks.push(u);
      }
    }
    if (opts?.fallbackUrl && opts.fallbackUrl !== url && !mergedFallbacks.includes(opts.fallbackUrl)) {
      mergedFallbacks.push(opts.fallbackUrl);
    }
    this.fallbackUrls = mergedFallbacks;
    this.fallbackIndex = 0;
    this.pendingSeekSec = opts?.initialSeekSec ?? null;
    this.pendingAutoPlay = Boolean(opts?.autoPlay);

    if (sameUrl) {
      if (this.pendingSeekSec !== null && this.audio.readyState >= 1) {
        try {
          this.audio.currentTime = this.pendingSeekSec;
        } catch {
          // Ignore InvalidStateError on strict WebViews
        }
        this.pendingSeekSec = null;
      }
      if (this.pendingAutoPlay) {
        this.pendingAutoPlay = false;
        void this.play();
      }
      return;
    }

    this.currentUrl = url;
    this.lastValidTimeSec =
      typeof opts?.initialSeekSec === 'number' && Number.isFinite(opts.initialSeekSec) && opts.initialSeekSec > 0
        ? opts.initialSeekSec
        : 0;
    this.audio.src = url;
    this.audio.load();
    if (opts?.durationHintSec && opts.durationHintSec > 0) {
      this.callbacks.onDurationChange?.(opts.durationHintSec);
    }
    if (this.pendingAutoPlay) {
      // Trigger play synchronously inside user gesture when possible
      this.audio.play().then(
        () => {
          this.pendingAutoPlay = false;
        },
        (err) => {
          const name = (err as { name?: string })?.name;
          if (name === 'NotAllowedError') {
            this.pendingAutoPlay = false;
            this.callbacks.onPlayStateChange?.(false);
          }
          // Otherwise wait for loadedmetadata/canplay retry
        }
      );
    }
  }

  async play(): Promise<boolean> {
    if (!this.audio || !this.currentUrl) return false;
    try {
      await this.audio.play();
      return true;
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === 'AbortError') {
        return false;
      }
      this.callbacks.onPlayStateChange?.(false);
      if (name === 'NotAllowedError') {
        this.callbacks.onError?.('اضغط زر التشغيل مرة أخرى لبدء الصوت (المتصفح منع التشغيل التلقائي).');
      } else if (name === 'NotSupportedError') {
        if (this.audio && this.tryNextFallback(this.audio, true)) {
          return false;
        }
        const unsupportedMsg = 'تعذّر تشغيل هذا الرابط أو صيغة الصوت على جهازك.';
        if (this.tryBlobRecovery(this.currentUrl, true, unsupportedMsg)) {
          return false;
        }
        this.callbacks.onError?.(unsupportedMsg);
      }
      return false;
    }
  }

  pause() {
    this.audio?.pause();
  }

  async togglePlayPause(): Promise<boolean> {
    if (!this.audio || !this.currentUrl) return false;
    if (this.audio.paused) {
      return this.play();
    }
    this.pause();
    return false;
  }

  seek(sec: number) {
    if (!Number.isFinite(sec)) return;
    const clamped = Math.max(0, sec);
    if (!this.audio) return;
    if (this.audio.readyState >= 1) {
      this.pendingSeekSec = null;
      try {
        const d = this.audio.duration;
        const maxSeek = Number.isFinite(d) && d > 0 ? Math.max(0, d - 0.1) : clamped;
        this.audio.currentTime = Math.min(clamped, maxSeek);
      } catch {
        // Ignore InvalidStateError on strict WebViews
      }
      this.emitTimeNow(true);
    } else {
      this.pendingSeekSec = clamped;
    }
  }

  setPlaybackRate(rate: number) {
    if (!this.audio) return;
    this.audio.playbackRate = Math.min(2, Math.max(0.5, rate || 1));
  }

  setVolume(vol: number) {
    this.targetVolume = Math.min(1, Math.max(0, vol));
    if (this.audio) {
      this.audio.volume = this.targetVolume * this.fadeMultiplier;
    }
  }

  setAbLoop(enabled: boolean, startSec: number | null, endSec: number | null) {
    this.abLoopEnabled = enabled;
    this.abStartSec = startSec;
    this.abEndSec = endSec;
  }

  startFadeOut(durationMs: number, onComplete?: () => void) {
    this.clearFadeTimers();
    const safeDuration = Math.max(200, durationMs);
    const startAt = Date.now();
    const startMul = this.fadeMultiplier;
    let completed = false;

    const finish = () => {
      if (completed) return;
      completed = true;
      this.clearFadeTimers();
      this.pause();
      this.resetFade();
      onComplete?.();
    };

    const step = () => {
      const elapsed = Date.now() - startAt;
      const progress = Math.min(1, elapsed / safeDuration);
      this.fadeMultiplier = Math.max(0, startMul * (1 - progress));
      if (this.audio) {
        this.audio.volume = this.targetVolume * this.fadeMultiplier;
      }
      if (progress < 1 && !completed) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        finish();
      }
    };

    // Safety timer guarantees completion even when requestAnimationFrame pauses in background tabs
    this.fadeTimeoutId = setTimeout(finish, safeDuration + 150);
    this.fadeRafId = requestAnimationFrame(step);
  }

  private clearFadeTimers() {
    if (this.fadeRafId !== null) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
    if (this.fadeTimeoutId !== null) {
      clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
  }

  resetFade() {
    this.clearFadeTimers();
    this.fadeMultiplier = 1;
    if (this.audio) {
      this.audio.volume = this.targetVolume;
    }
  }

  isPlaying(): boolean {
    return Boolean(this.audio && !this.audio.paused && !this.audio.ended);
  }

  getCurrentTimeSec(): number {
    return this.audio && Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0;
  }

  getCurrentTimeMs(): number {
    return Math.round(this.getCurrentTimeSec() * 1000);
  }

  getDurationSec(): number {
    return this.audio && Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
  }
}

export const audioEngine = new AudioEngineSingleton();
