import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useUiStore } from '../stores';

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
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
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
    const timeoutId = window.setTimeout(() => resolve(window.YT?.Player ? window.YT : null), 7000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch {
          // ignore
        }
      }
      resolve(window.YT?.Player ? window.YT : null);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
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
  thumbnailUrl?: string;
  watchUrl: string;
  onMinimize?: () => void;
}

export const SakinaVideoPlayer: React.FC<SakinaVideoPlayerProps> = ({
  videoId,
  title,
  author,
  thumbnailUrl,
  watchUrl,
  onMinimize,
}) => {
  const openShareSheet = useUiStore((s) => s.openShareSheet);
  const mountId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [apiReady, setApiReady] = useState(false);
  const [fallbackIframe, setFallbackIframe] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [startedOnce, setStartedOnce] = useState(false);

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

  // Mount YouTube IFrame API controller cleanly inside Sakina Theater
  useEffect(() => {
    let cancelled = false;
    setApiReady(false);
    setFallbackIframe(false);
    setPlaying(false);
    setBuffering(true);
    setCurrentSec(0);
    setDurationSec(0);
    setStartedOnce(false);
    setControlsVisible(true);

    const mountNode = playerMountRef.current;
    if (!mountNode || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !playerMountRef.current) return;
      if (!YT?.Player) {
        setFallbackIframe(true);
        setBuffering(false);
        return;
      }

      // Reset inner target node for clean re-init across video changes
      playerMountRef.current.innerHTML = '';
      const target = document.createElement('div');
      target.id = `sakina-yt-${mountId}-${videoId}`;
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
              setApiReady(true);
              setBuffering(false);
              try {
                const dur = playerRef.current?.getDuration() || 0;
                if (dur > 0) setDurationSec(dur);
                playerRef.current?.playVideo();
              } catch {
                // ignore autoplay block
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
              if (ev.data === 1) {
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
              setFallbackIframe(true);
              setBuffering(false);
            },
          },
        });
      } catch {
        setFallbackIframe(true);
        setBuffering(false);
      }
    });

    return () => {
      cancelled = true;
      clearHideTimer();
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [videoId, mountId, clearHideTimer]);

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
      } catch {
        // ignore
      }
    }, 350);
    return () => window.clearInterval(id);
  }, [apiReady, playing]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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
    } catch {
      // ignore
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
    } catch {
      // ignore
    }
  };

  const handleScrub = (val: number) => {
    const p = playerRef.current;
    if (!p) return;
    try {
      p.seekTo(val, true);
      setCurrentSec(val);
      revealControls(true);
    } catch {
      // ignore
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
    } catch {
      // ignore
    }
  };

  const cycleSpeed = () => {
    const p = playerRef.current;
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(next);
    try {
      p?.setPlaybackRate(next);
    } catch {
      // ignore
    }
    revealControls(true);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else if (el.requestFullscreen) {
        void el.requestFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const progressPct = durationSec > 0 ? Math.min(100, (currentSec / durationSec) * 100) : 0;

  return (
    <div
      ref={containerRef}
      data-testid="sakina-video-theater"
      onMouseMove={() => revealControls(true)}
      onTouchStart={() => revealControls(true)}
      className="relative w-full aspect-video rounded-3xl overflow-hidden border border-[color-mix(in_srgb,var(--gold)_42%,transparent)] bg-[var(--primary-deep)] shadow-2xl select-none group"
    >
      {/* Top ornamental gold hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-30 bg-gradient-to-l from-transparent via-[var(--gold)] to-transparent"
      />

      {/* Video canvas */}
      {fallbackIframe ? (
        <iframe
          key={videoId}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
            videoId
          )}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      ) : (
        <div ref={playerMountRef} className="w-full h-full pointer-events-none [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0" />
      )}

      {/* Branded loading backdrop covering initial frame before playback */}
      {!startedOnce && !fallbackIframe && thumbnailUrl ? (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <img
            src={thumbnailUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--primary-deep)] via-[color-mix(in_srgb,var(--primary-deep)_58%,transparent)] to-[color-mix(in_srgb,var(--primary-deep)_72%,transparent)]" />
        </div>
      ) : null}

      {/* Custom interactive Sakina overlay (masks raw YouTube UI when IFrame API is active) */}
      {!fallbackIframe ? (
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 ${
            controlsVisible || !playing ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Top Sakina Theater Identity Bar */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-gradient-to-b from-[color-mix(in_srgb,var(--sanctuary-bg-end)_94%,transparent)] via-[color-mix(in_srgb,var(--sanctuary-bg-end)_65%,transparent)] to-transparent">
            <div className="min-w-0 flex items-center gap-2">
              <span className="w-2 h-2 rotate-45 bg-[var(--gold-soft)] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--sanctuary-ink-bright)] truncate">{title}</p>
                <p className="text-xs text-[var(--gold-soft)] truncate">
                  {author} · مسرح سكينة
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="مشاركة الحلقة"
                onClick={() =>
                  openShareSheet({
                    title,
                    message: `شاهد «${title}» للشيخ ${author} داخل منصة إسلاميات في تطبيق القارئ فريد حسين`,
                    url: watchUrl,
                    subtitle: 'مشاركة الحلقة عبر تطبيقاتك',
                  })
                }
                className="w-8 h-8 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_15%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>

              {onMinimize ? (
                <button
                  type="button"
                  aria-label="تصغير إلى النافذة العائمة"
                  onClick={onMinimize}
                  className="w-8 h-8 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_15%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_25%,transparent)] text-[var(--sanctuary-ink)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_22%,transparent)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Center Tap Surface & Primary Play/Seek Controls */}
          <div className="flex-1 flex items-center justify-center gap-6 px-4">
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="تقديم ١٠ ثوانٍ"
              className="w-11 h-11 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-bg-end)_80%,transparent)] border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] text-[var(--sanctuary-ink)] hover:scale-105 flex items-center justify-center cursor-pointer transition-transform"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل الحلقة'}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-soft)] text-[var(--sanctuary-bg-end)] shadow-2xl hover:scale-105 flex items-center justify-center cursor-pointer transition-transform border border-[color-mix(in_srgb,var(--sanctuary-ink)_40%,transparent)]"
            >
              {buffering ? (
                <span className="w-6 h-6 rounded-full border-2 border-[var(--sanctuary-bg-end)] border-t-transparent animate-spin" />
              ) : playing ? (
                <Pause className="w-7 h-7 fill-current" />
              ) : (
                <Play className="w-7 h-7 fill-current ms-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="ترجيع ١٠ ثوانٍ"
              className="w-11 h-11 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-bg-end)_80%,transparent)] border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] text-[var(--sanctuary-ink)] hover:scale-105 flex items-center justify-center cursor-pointer transition-transform"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom Sakina Emerald & Gold Control Bar */}
          <div className="px-3.5 pb-3 pt-4 bg-gradient-to-t from-[color-mix(in_srgb,var(--sanctuary-bg-end)_96%,transparent)] via-[color-mix(in_srgb,var(--sanctuary-bg-end)_76%,transparent)] to-transparent space-y-2">
            {/* Scrubber */}
            <div className="relative flex items-center gap-2.5" dir="ltr">
              <span className="text-xs font-semibold text-[var(--sanctuary-ink)] tabular-nums min-w-[40px] text-center">
                {formatVideoClock(currentSec)}
              </span>
              <div className="relative flex-1 h-5 flex items-center">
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

            {/* Bottom Controls */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'إيقاف' : 'تشغيل'}
                  className="w-8 h-8 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
                >
                  {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ms-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                  className="w-8 h-8 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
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
                  className="h-8 px-2.5 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--gold-soft)] border border-[color-mix(in_srgb,var(--sanctuary-ink)_18%,transparent)] text-xs font-semibold tabular-nums cursor-pointer"
                >
                  {speed}×
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                  className="w-8 h-8 rounded-full bg-[color-mix(in_srgb,var(--sanctuary-ink)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--sanctuary-ink)_24%,transparent)] text-[var(--sanctuary-ink)] flex items-center justify-center cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Invisible click catcher when controls are auto-hidden during playback */}
      {!fallbackIframe && !controlsVisible && playing ? (
        <button
          type="button"
          aria-label="إظهار أدوات التحكم"
          onClick={() => revealControls(true)}
          className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-pointer"
        />
      ) : null}
    </div>
  );
};
