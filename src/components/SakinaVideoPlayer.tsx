import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  LogIn,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Share2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  isSubscribedLocally,
  toggleAppLocalSubscription,
} from '../services/appSubscriptions';
import { useUiStore, useUserDataStore } from '../stores';
import { useBodyScrollLock } from '../utils/scrollLock';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    const timeoutId = window.setTimeout(() => {
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        console.warn('[SakinaVideoPlayer] YouTube IFrame API timed out');
        ytApiPromise = null;
        resolve(null);
      }
    }, 6500);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch (err) {
          console.warn('[SakinaVideoPlayer] Previous YouTube API ready callback failed:', err);
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        resolve(null);
      }
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        console.warn('[SakinaVideoPlayer] Failed to load YouTube IFrame API script');
        script.remove();
        ytApiPromise = null;
        resolve(null);
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function formatVideoClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const rounded = Math.floor(totalSeconds);
  const h = Math.floor(rounded / 3600);
  const m = Math.floor((rounded % 3600) / 60);
  const s = rounded % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

export interface SakinaVideoPlayerProps {
  videoId: string;
  title: string;
  author: string;
  channelKey?: string;
  kind?: 'nasheed' | 'islamiyat';
  thumbnailUrl?: string;
  watchUrl: string;
  onMinimize?: () => void;
}

export const SakinaVideoPlayer: React.FC<SakinaVideoPlayerProps> = ({
  videoId,
  title,
  author,
  channelKey,
  kind = 'islamiyat',
  thumbnailUrl,
  watchUrl,
  onMinimize,
}) => {
  const user = useUserDataStore((s) => s.user);
  const openShareSheet = useUiStore((s) => s.openShareSheet);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const showToast = useUiStore((s) => s.showToast);

  const resolvedChannelKey = (channelKey || `${kind}:${author}`).trim();
  const mountId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [apiReady, setApiReady] = useState(false);
  const [embedBlocked, setEmbedBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  const [startedOnce, setStartedOnce] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [isSub, setIsSub] = useState(() => isSubscribedLocally(resolvedChannelKey, user?.uid));

  useBodyScrollLock(pseudoFullscreen);

  useEffect(() => {
    setIsSub(isSubscribedLocally(resolvedChannelKey, user?.uid));
  }, [resolvedChannelKey, user?.uid]);

  const handleToggleAppSubscribe = () => {
    if (!user) {
      showToast('سجّل دخولك إلى التطبيق لحفظ اشتراكاتك داخل التطبيق فقط.', 'info');
      setAuthSheetOpen(true);
      return;
    }
    const result = toggleAppLocalSubscription(
      {
        channelKey: resolvedChannelKey,
        name: author,
        kind,
      },
      user.uid
    );
    setIsSub(result.subscribed);
    showToast(
      result.subscribed
        ? `تمت متابعة «${author}» داخل حسابك بالتطبيق.`
        : `تم إلغاء متابعة «${author}» من التطبيق.`,
      result.subscribed ? 'success' : 'info'
    );
  };

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const revealControls = useCallback(
    (autoHide = true) => {
      setControlsVisible(true);
      clearHideTimer();
      if (autoHide && playing) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, 3200);
      }
    },
    [clearHideTimer, playing]
  );

  // Mount YouTube IFrame API controller cleanly only when user is signed into the app
  useEffect(() => {
    if (!user) {
      setApiReady(false);
      setPlaying(false);
      setBuffering(false);
      setEmbedBlocked(false);
      return;
    }

    let cancelled = false;
    setApiReady(false);
    setEmbedBlocked(false);
    setPlaying(false);
    setBuffering(true);
    setCurrentSec(0);
    setDurationSec(0);
    setStartedOnce(false);
    setControlsVisible(true);

    const mountNode = playerMountRef.current;
    if (!mountNode || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

    let playbackStarted = false;
    let postReadyGuard: number | null = null;

    // Detect silent embedded bot-verification wall / blocked playback stall
    const stallGuard = window.setTimeout(() => {
      if (!cancelled && !playbackStarted) {
        setEmbedBlocked(true);
        setBuffering(false);
      }
    }, 8000);

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !playerMountRef.current) return;
      if (!YT?.Player) {
        setEmbedBlocked(true);
        setBuffering(false);
        return;
      }

      playerMountRef.current.innerHTML = '';
      const target = document.createElement('div');
      target.id = `sakina-yt-${mountId}-${videoId}-${retryToken}`;
      target.className = 'w-full h-full';
      playerMountRef.current.appendChild(target);

      try {
        playerRef.current = new YT.Player(target, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            playsinline: 1,
            fs: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              window.clearTimeout(stallGuard);
              setApiReady(true);
              setBuffering(false);
              try {
                const dur = playerRef.current?.getDuration() || 0;
                if (dur > 0) setDurationSec(dur);
                playerRef.current?.playVideo();
              } catch (err) {
                console.warn('[SakinaVideoPlayer] Initial playVideo/getDuration blocked:', err);
              }
              if (postReadyGuard !== null) window.clearTimeout(postReadyGuard);
              postReadyGuard = window.setTimeout(() => {
                if (!cancelled && !playbackStarted) {
                  setEmbedBlocked(true);
                  setBuffering(false);
                }
              }, 7000);
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              if (ev.data === 1) {
                playbackStarted = true;
                if (postReadyGuard !== null) {
                  window.clearTimeout(postReadyGuard);
                  postReadyGuard = null;
                }
                setPlaying(true);
                setStartedOnce(true);
                setBuffering(false);
                const dur = playerRef.current?.getDuration() || 0;
                if (dur > 0) setDurationSec(dur);
              } else if (ev.data === 2 || ev.data === 0) {
                setPlaying(false);
                setBuffering(false);
                setControlsVisible(true);
              } else if (ev.data === 3) {
                setBuffering(true);
              }
            },
            onError: () => {
              if (cancelled) return;
              window.clearTimeout(stallGuard);
              if (postReadyGuard !== null) {
                window.clearTimeout(postReadyGuard);
                postReadyGuard = null;
              }
              setEmbedBlocked(true);
              setBuffering(false);
            },
          },
        });
      } catch (err) {
        console.warn('[SakinaVideoPlayer] Failed to construct YouTube player:', err);
        setEmbedBlocked(true);
        setBuffering(false);
      }
    });

    return () => {
      cancelled = true;
      window.clearTimeout(stallGuard);
      if (postReadyGuard !== null) {
        window.clearTimeout(postReadyGuard);
        postReadyGuard = null;
      }
      clearHideTimer();
      try {
        playerRef.current?.destroy();
      } catch (err) {
        console.warn('[SakinaVideoPlayer] Failed to destroy YouTube player:', err);
      }
      playerRef.current = null;
    };
  }, [user, videoId, mountId, retryToken, clearHideTimer]);

  // Poll time smoothly while playing
  useEffect(() => {
    if (!apiReady || !playing) return;
    const id = window.setInterval(() => {
      try {
        const p = playerRef.current;
        if (!p) return;
        const cur = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(cur)) setCurrentSec(cur);
        if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
      } catch (err) {
        console.warn('[SakinaVideoPlayer] Playback time poll failed:', err);
      }
    }, 450);
    return () => window.clearInterval(id);
  }, [apiReady, playing]);

  useEffect(() => {
    const fsDoc = document as FullscreenDocument;
    const onFsChange = () => {
      const active = Boolean(fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement);
      if (active) {
        setPseudoFullscreen(false);
      }
      setNativeFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  useEffect(() => {
    if (!pseudoFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPseudoFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pseudoFullscreen]);

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (playing) {
        p.pauseVideo();
        setPlaying(false);
        setControlsVisible(true);
      } else {
        p.playVideo();
        setPlaying(true);
        setStartedOnce(true);
        revealControls(true);
      }
    } catch (err) {
      console.warn('[SakinaVideoPlayer] togglePlay failed:', err);
    }
  };

  const seekBy = (delta: number) => {
    const p = playerRef.current;
    if (!p) return;
    try {
      const target = Math.max(0, Math.min(durationSec || 0, currentSec + delta));
      p.seekTo(target, true);
      setCurrentSec(target);
      revealControls(true);
    } catch (err) {
      console.warn('[SakinaVideoPlayer] seekBy failed:', err);
    }
  };

  const handleScrub = (val: number) => {
    const p = playerRef.current;
    if (!p) return;
    try {
      p.seekTo(val, true);
      setCurrentSec(val);
      revealControls(true);
    } catch (err) {
      console.warn('[SakinaVideoPlayer] handleScrub failed:', err);
    }
  };

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (muted) {
        p.unMute();
        setMuted(false);
      } else {
        p.mute();
        setMuted(true);
      }
      revealControls(true);
    } catch (err) {
      console.warn('[SakinaVideoPlayer] toggleMute failed:', err);
    }
  };

  const cycleSpeed = () => {
    const p = playerRef.current;
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(next);
    try {
      p?.setPlaybackRate(next);
    } catch (err) {
      console.warn('[SakinaVideoPlayer] setPlaybackRate failed:', err);
    }
    revealControls(true);
  };

  const enterPseudoFullscreen = useCallback(() => {
    setPseudoFullscreen(true);
    revealControls(true);
  }, [revealControls]);

  const toggleFullscreen = () => {
    const el = containerRef.current as FullscreenElement | null;
    if (!el) return;

    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      revealControls(true);
      return;
    }

    const fsDoc = document as FullscreenDocument;
    const activeFsEl = fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement;
    if (activeFsEl) {
      try {
        const exitFn = fsDoc.exitFullscreen
          ? fsDoc.exitFullscreen.bind(fsDoc)
          : fsDoc.webkitExitFullscreen
            ? fsDoc.webkitExitFullscreen.bind(fsDoc)
            : null;
        const result = exitFn?.();
        if (result && typeof (result as Promise<void>).catch === 'function') {
          void (result as Promise<void>).catch((err) => {
            console.warn('[SakinaVideoPlayer] exitFullscreen rejected:', err);
            setNativeFullscreen(false);
          });
        }
      } catch (err) {
        console.warn('[SakinaVideoPlayer] exitFullscreen threw:', err);
        setNativeFullscreen(false);
      }
      return;
    }

    const nativeEnabled =
      fsDoc.fullscreenEnabled !== false && fsDoc.webkitFullscreenEnabled !== false;
    const requestFn = nativeEnabled
      ? el.requestFullscreen
        ? el.requestFullscreen.bind(el)
        : el.webkitRequestFullscreen
          ? el.webkitRequestFullscreen.bind(el)
          : null
      : null;

    if (!requestFn) {
      enterPseudoFullscreen();
      return;
    }

    try {
      const result = requestFn();
      if (result && typeof (result as Promise<void>).catch === 'function') {
        void (result as Promise<void>).catch((err) => {
          console.warn('[SakinaVideoPlayer] requestFullscreen rejected, using pseudo fullscreen:', err);
          enterPseudoFullscreen();
        });
      }
    } catch (err) {
      console.warn('[SakinaVideoPlayer] requestFullscreen threw, using pseudo fullscreen:', err);
      enterPseudoFullscreen();
    }
  };

  const progressPct = durationSec > 0 ? Math.min(100, (currentSec / durationSec) * 100) : 0;

  return (
    <div
      ref={containerRef}
      data-testid="sakina-video-theater"
      data-pseudo-fullscreen={pseudoFullscreen ? 'true' : undefined}
      onMouseMove={() => revealControls(true)}
      onTouchStart={() => revealControls(true)}
      className={
        pseudoFullscreen
          ? 'fixed inset-0 z-layer-fullscreen-sheet w-screen h-[100dvh] rounded-none border-0 overflow-hidden bg-[var(--sanctuary-bar)] shadow-2xl select-none group'
          : 'relative w-full aspect-video rounded-lg overflow-hidden border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] bg-[var(--sanctuary-bar)] shadow-2xl select-none group'
      }
    >
      {/* Top ornamental gold hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-30 bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent"
      />

      {/* Gate 1: Require in-app account login (prevents YouTube bot-wall confusion & keeps subscriptions app-only) */}
      {!user ? (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-5 text-center text-[var(--sanctuary-ink)]">
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-28"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[var(--sanctuary-bar)] via-[color-mix(in_srgb,var(--sanctuary-bg-mid)_88%,transparent)] to-[color-mix(in_srgb,var(--sanctuary-bar)_86%,transparent)]"
          />
          <div className="relative z-10 max-w-sm space-y-3">
            <div className="mx-auto w-12 h-12 rounded-lg bg-[color-mix(in_srgb,var(--gold)_20%,transparent)] border border-[color-mix(in_srgb,var(--gold-soft)_55%,transparent)] text-[var(--gold-soft)] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-amiri text-xl font-bold text-[var(--sanctuary-ink-bright)] leading-snug line-clamp-1">
                {title}
              </h3>
              <p className="text-xs text-[var(--sanctuary-ink-muted)] leading-relaxed">
                سجّل دخولك إلى <strong>حسابك في التطبيق</strong> للمشاهدة وحفظ اشتراكاتك ومتابعاتك داخل التطبيق فقط.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAuthSheetOpen(true)}
                className="min-h-[44px] px-5 rounded-md bg-gradient-to-l from-[var(--gold)] to-[var(--gold-soft)] text-[var(--sanctuary-bar)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-lg hover:opacity-95 transition-opacity"
              >
                <LogIn className="w-4 h-4" />
                <span>تسجيل الدخول في التطبيق</span>
              </button>
            </div>
          </div>
        </div>
      ) : embedBlocked ? (
        /* Gate 2: Clean recovery view whenever embedded playback is temporarily restricted */
        <div className="relative w-full h-full flex flex-col items-center justify-center p-5 text-center text-[var(--sanctuary-ink)]">
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[var(--sanctuary-bar)] via-[color-mix(in_srgb,var(--sanctuary-bg-mid)_88%,transparent)] to-[color-mix(in_srgb,var(--sanctuary-bar)_86%,transparent)]"
          />
          <div className="relative z-10 max-w-sm space-y-3">
            <h3 className="font-amiri text-xl font-bold text-[var(--sanctuary-ink-bright)] leading-snug line-clamp-2">
              {title}
            </h3>
            <p className="text-xs text-[var(--sanctuary-ink-muted)] leading-relaxed">
              قيّد المصدر تشغيل هذا المقطع داخل المشغّل مؤقتًا. يمكنك إعادة المحاولة، مع الاحتفاظ باشتراكك داخل التطبيق.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRetryToken((t) => t + 1)}
                className="min-h-[44px] px-4 rounded-md bg-[color-mix(in_srgb,var(--sanctuary-ink)_16%,transparent)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_28%,transparent)] text-[var(--sanctuary-ink)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>إعادة المحاولة</span>
              </button>
              <button
                type="button"
                onClick={handleToggleAppSubscribe}
                className={`min-h-[44px] px-3.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  isSub
                    ? 'bg-[color-mix(in_srgb,var(--gold)_24%,transparent)] border-[var(--gold-soft)] text-[var(--gold-soft)]'
                    : 'bg-[color-mix(in_srgb,var(--sanctuary-ink)_12%,transparent)] border-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)]'
                }`}
              >
                {isSub ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                <span>{isSub ? 'مشترك بالتطبيق' : 'متابعة بالتطبيق'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Live embedded player when signed in & unblocked */}
          <div
            ref={playerMountRef}
            className="w-full h-full pointer-events-none [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
          />

          {/* Branded loading backdrop covering initial frame */}
          {!startedOnce && thumbnailUrl ? (
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              <img
                src={thumbnailUrl}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--sanctuary-bar)] via-[color-mix(in_srgb,var(--sanctuary-bar)_55%,transparent)] to-[color-mix(in_srgb,var(--sanctuary-bar)_72%,transparent)]" />
            </div>
          ) : null}

          {/* Custom interactive Sakina overlay */}
          <div
            className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 ${
              controlsVisible || !playing ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Top Bar */}
            <div
              className={`flex items-center justify-between gap-2 px-3 bg-gradient-to-b from-[color-mix(in_srgb,var(--sanctuary-bar)_94%,transparent)] via-[color-mix(in_srgb,var(--sanctuary-bar)_60%,transparent)] to-transparent ${
                pseudoFullscreen
                  ? 'pt-[max(0.75rem,env(safe-area-inset-top))] pb-2'
                  : 'py-1.5'
              }`}
            >
              <div className="min-w-0 flex items-center gap-2">
                <span className="w-2 h-2 rotate-45 bg-[var(--gold-soft)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--sanctuary-ink-bright)] truncate">{title}</p>
                  <p className="text-xs text-[var(--gold-soft)] truncate">
                    {author} · اشتراك داخل التطبيق
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleAppSubscribe}
                  aria-label={isSub ? 'إلغاء الاشتراك المحلي' : 'متابعة داخل التطبيق'}
                  className={`min-h-[44px] min-w-[44px] px-3 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    isSub
                      ? 'bg-[color-mix(in_srgb,var(--gold)_28%,transparent)] border-[var(--gold-soft)] text-[var(--gold-soft)]'
                      : 'bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] border-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] text-[var(--sanctuary-ink)]'
                  }`}
                >
                  {isSub ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isSub ? 'متابع' : 'متابعة'}</span>
                </button>

                <button
                  type="button"
                  aria-label="مشاركة"
                  onClick={() =>
                    openShareSheet({
                      title,
                      message: `شاهد «${title}» لـ ${author} في تطبيق القارئ فريد حسين`,
                      url: watchUrl,
                      subtitle: 'مشاركة المقطع عبر تطبيقاتك',
                    })
                  }
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {onMinimize ? (
                  <button
                    type="button"
                    aria-label="تصغير إلى النافذة العائمة"
                    onClick={onMinimize}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <PictureInPicture2 className="w-4 h-4" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Center Play/Seek Controls */}
            <div className="flex-1 flex items-center justify-center gap-6 px-4">
              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="تقديم ١٠ ثوانٍ"
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-bar)_80%,transparent)] border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-soft)] text-[var(--sanctuary-bar)] shadow-2xl flex items-center justify-center cursor-pointer border border-[color-mix(in_srgb,var(--sanctuary-ink)_40%,transparent)]"
              >
                {buffering ? (
                  <span className="w-6 h-6 rounded-full border-2 border-[var(--sanctuary-bar)] border-t-transparent animate-spin" />
                ) : playing ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ms-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="ترجيع ١٠ ثوانٍ"
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-bar)_80%,transparent)] border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Control Bar */}
            <div
              className={`px-3 pt-1.5 bg-gradient-to-t from-[color-mix(in_srgb,var(--sanctuary-bar)_96%,transparent)] via-[color-mix(in_srgb,var(--sanctuary-bar)_76%,transparent)] to-transparent space-y-0.5 ${
                pseudoFullscreen
                  ? 'pb-[max(0.875rem,env(safe-area-inset-bottom))]'
                  : 'pb-1.5'
              }`}
            >
              <div className="relative flex items-center gap-2.5" dir="ltr">
                <span className="text-xs font-semibold text-[var(--sanctuary-ink)] tabular-nums min-w-[40px] text-center">
                  {formatVideoClock(currentSec)}
                </span>
                <div className="relative flex-1 h-11 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--gold)] to-[var(--gold-soft)]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, Math.floor(durationSec))}
                    step={1}
                    value={Math.min(Math.floor(currentSec), Math.max(1, Math.floor(durationSec)))}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    aria-label="تقديم أو تأخير التشغيل"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className="text-xs text-[var(--gold-soft)] tabular-nums min-w-[40px] text-center">
                  {formatVideoClock(durationSec)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'إيقاف' : 'تشغيل'}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
                  >
                    {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ms-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    dir="ltr"
                    aria-label={`سرعة التشغيل ${speed}×`}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] text-[var(--gold-soft)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_18%,transparent)] text-xs font-semibold tabular-nums cursor-pointer"
                  >
                    {speed}×
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {!controlsVisible && playing ? (
            <button
              type="button"
              aria-label="إظهار أدوات التحكم"
              onClick={() => revealControls(true)}
              className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-pointer"
            />
          ) : null}
        </>
      )}
    </div>
  );
};
