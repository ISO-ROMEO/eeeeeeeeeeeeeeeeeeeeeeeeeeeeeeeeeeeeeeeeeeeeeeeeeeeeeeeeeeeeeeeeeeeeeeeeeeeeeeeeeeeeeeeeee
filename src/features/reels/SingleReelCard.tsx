import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Play,
  RefreshCw,
  Share2,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import mishkahArchwayImg from '../../assets/images/mishkah_archway_frame_1798233262390.webp';
import type { ReelItem } from '../../types';
import { getSurahMeta } from '../../data/quranData';
import { audioEngine } from '../../engines';
import {
  MISHKAH_APP_DISPLAY_NAME,
  getReelCategoryLabel,
  incrementReelView,
} from '../../services/communityContent';
import { formatArabicClock, toArabicDigits } from '../../utils/arabicNumbers';
import {
  buildGoogleDrivePreviewEmbedUrl,
  buildGoogleDriveViewUrl,
  extractGoogleDriveFileId,
  getGoogleDrivePlaybackCandidates,
  resolveGoogleDriveThumbnailUrl,
} from '../../services/googleDriveStore';
import { reportAppError } from '../../services/errorReporter';
import { triggerHaptic } from '../../platform';
import { useUserDataStore } from '../../stores';
import { ArabesqueCorner } from './MishkahOrnaments';

export interface SingleReelCardProps {
  reel: ReelItem;
  index: number;
  total: number;
  isActive: boolean;
  muted: boolean;
  coverMode: 'auto' | 'cover' | 'contain';
  playbackSpeed: number;
  autoAdvance: boolean;
  khushooMode: boolean;
  liked: boolean;
  saved: boolean;
  canManage: boolean;
  digitsMode: 'arabic' | 'latin';
  reciterAvatar: string;
  onToggleMute: () => void;
  onCycleCover: () => void;
  onCycleSpeed: () => void;
  onToggleAutoAdvance: () => void;
  onToggleKhushoo: () => void;
  onToggleLike: (reel: ReelItem) => void;
  onToggleSave: (reel: ReelItem) => void;
  onOpenComments: (reel: ReelItem) => void;
  onShare: (reel: ReelItem) => void;
  onEdit: (reel: ReelItem) => void;
  onDelete: (reel: ReelItem) => void;
  onOpenSurah: (surahNumber: number) => void;
  onEndedAdvance: () => void;
  onRegisterHandle: (id: string, api: { togglePlay: () => void } | null) => void;
}

export const SingleReelCard: React.FC<SingleReelCardProps> = ({
  reel,
  index,
  total,
  isActive,
  muted,
  coverMode,
  playbackSpeed,
  autoAdvance,
  khushooMode,
  liked,
  saved,
  canManage,
  digitsMode,
  reciterAvatar,
  onToggleMute,
  onCycleCover,
  onCycleSpeed,
  onToggleAutoAdvance,
  onToggleKhushoo,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onShare,
  onEdit,
  onDelete,
  onOpenSurah,
  onEndedAdvance,
  onRegisterHandle,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const viewedRef = useRef(false);
  const lastTapRef = useRef<number>(0);
  const tapTimerRef = useRef<number | null>(null);
  const burstSeqRef = useRef<number>(0);
  const burstTimersRef = useRef<number[]>([]);

  const [pausedByUser, setPausedByUser] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [curTimeSec, setCurTimeSec] = useState(0);
  const [durSec, setDurSec] = useState(reel.durationSec || 0);
  const [heartBursts, setHeartBursts] = useState<Array<{ id: number; x: number; y: number; rot: number }>>([]);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [sourceIdx, setSourceIdx] = useState(0);
  const [isPortraitVideo, setIsPortraitVideo] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [autoplayMuted, setAutoplayMuted] = useState(false);

  const driveFileId = useMemo(
    () =>
      extractGoogleDriveFileId(
        reel.videoStoragePath?.startsWith('gdrive:') ? reel.videoStoragePath : reel.videoUrl
      ),
    [reel.videoStoragePath, reel.videoUrl]
  );

  const driveEmbedUrl = useMemo(
    () => (driveFileId ? buildGoogleDrivePreviewEmbedUrl(driveFileId) : ''),
    [driveFileId]
  );

  const externalFallbackUrl = useMemo(() => {
    if (driveFileId) return buildGoogleDriveViewUrl(driveFileId);
    if (reel.videoUrl && /^https:\/\/.+/i.test(reel.videoUrl.trim())) return reel.videoUrl.trim();
    return '';
  }, [driveFileId, reel.videoUrl]);

  const videoCandidates = useMemo(() => {
    const raw = reel.videoStoragePath?.startsWith('gdrive:')
      ? reel.videoStoragePath
      : reel.videoUrl;
    const list = getGoogleDrivePlaybackCandidates(raw, 'video');
    if (reel.videoUrl && !list.includes(reel.videoUrl)) {
      list.push(reel.videoUrl);
    }
    return list.filter(Boolean);
  }, [reel.videoStoragePath, reel.videoUrl]);

  const activeVideoSrc =
    videoCandidates[Math.min(sourceIdx, Math.max(0, videoCandidates.length - 1))] ||
    reel.videoUrl;
  const resolvedThumbUrl = useMemo(() => {
    if (reel.thumbnailStoragePath?.startsWith('gdrive:') || reel.thumbnailUrl) {
      return resolveGoogleDriveThumbnailUrl(reel.thumbnailStoragePath || reel.thumbnailUrl) || mishkahArchwayImg;
    }
    return mishkahArchwayImg;
  }, [reel.thumbnailStoragePath, reel.thumbnailUrl]);

  useEffect(() => {
    setSourceIdx(0);
    setUseDriveEmbed(false);
    setMediaError(!reel.videoUrl && !reel.videoStoragePath);
    setToolsOpen(false);
  }, [reel.id, reel.videoUrl, reel.videoStoragePath]);

  const clearPendingTap = useCallback(() => {
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTap();
      burstTimersRef.current.forEach((t) => window.clearTimeout(t));
      burstTimersRef.current = [];
    };
  }, [clearPendingTap]);

  useEffect(() => {
    onRegisterHandle(reel.id, {
      togglePlay: () => setPausedByUser((p) => !p),
    });
    return () => onRegisterHandle(reel.id, null);
  }, [reel.id, onRegisterHandle]);

  // Reset user pause when scrolling away so returning auto-plays cleanly
  useEffect(() => {
    if (!isActive) {
      setPausedByUser(false);
    }
  }, [isActive]);

  // Sync playback rate
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = playbackSpeed;
  }, [playbackSpeed, retryToken]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (!muted) setAutoplayMuted(false);
    if (isActive && !pausedByUser && !mediaError) {
      if (!muted && audioEngine.isPlaying()) {
        audioEngine.pause();
      }
      vid.playbackRate = playbackSpeed;
      vid.play().catch((err: unknown) => {
        const name = err instanceof DOMException ? err.name : (err as { name?: string })?.name;
        if (name === 'NotAllowedError') {
          if (!vid.muted) {
            vid.muted = true;
            setAutoplayMuted(true);
            vid.play().catch(() => {
              setPausedByUser(true);
            });
          } else {
            setPausedByUser(true);
          }
        }
      });
    } else {
      vid.pause();
    }
  }, [isActive, pausedByUser, muted, mediaError, playbackSpeed, retryToken]);

  // Count view once per session after 2s active viewing
  useEffect(() => {
    if (!isActive || viewedRef.current || reel.status === 'draft') return;
    const timer = window.setTimeout(() => {
      if (!viewedRef.current) {
        viewedRef.current = true;
        void incrementReelView(reel.id);
      }
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [isActive, reel.id, reel.status]);

  const spawnHeartBurstAt = useCallback((clientX: number, clientY: number) => {
    const frame = frameRef.current;
    let x = 0;
    let y = 0;
    if (frame) {
      const rect = frame.getBoundingClientRect();
      x = Math.max(48, Math.min(rect.width - 48, clientX - rect.left));
      y = Math.max(56, Math.min(rect.height - 64, clientY - rect.top));
    }
    const id = ++burstSeqRef.current;
    const rot = Math.round((Math.random() - 0.5) * 26);
    setHeartBursts((prev) => [...prev.slice(-5), { id, x, y, rot }]);
    triggerHaptic('light', useUserDataStore.getState().settings.hapticsEnabled);
    const timer = window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((item) => item.id !== id));
      burstTimersRef.current = burstTimersRef.current.filter((t) => t !== timer);
    }, 820);
    burstTimersRef.current.push(timer);
  }, []);

  const handleStageTap = useCallback((clientX: number, clientY: number) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      clearPendingTap();
      lastTapRef.current = 0;
      spawnHeartBurstAt(clientX, clientY);
      if (!liked) onToggleLike(reel);
      return;
    }
    lastTapRef.current = now;
    clearPendingTap();
    tapTimerRef.current = window.setTimeout(() => {
      if (lastTapRef.current === now && !mediaError) {
        setPausedByUser((p) => !p);
      }
      tapTimerRef.current = null;
    }, 300);
  }, [clearPendingTap, liked, mediaError, onToggleLike, reel, spawnHeartBurstAt]);

  const handleStageClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, textarea, select, [data-no-stage-tap]')) {
      return;
    }
    if (toolsOpen) {
      setToolsOpen(false);
      return;
    }
    handleStageTap(e.clientX, e.clientY);
  }, [handleStageTap, toolsOpen]);

  const handleRetryVideo = () => {
    setSourceIdx(0);
    setUseDriveEmbed(false);
    setMediaError(!reel.videoUrl && !reel.videoStoragePath);
    setBuffering(Boolean(reel.videoUrl || reel.videoStoragePath));
    setRetryToken((n) => n + 1);
  };

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.videoWidth > 0 && vid.videoHeight > 0) {
      setIsPortraitVideo(vid.videoHeight >= vid.videoWidth);
    }
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      setDurSec(vid.duration);
    }
    vid.playbackRate = playbackSpeed;
  };

  const handleTimeUpdate = () => {
    if (isScrubbing) return;
    const vid = videoRef.current;
    if (!vid) return;
    setCurTimeSec(vid.currentTime || 0);
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      setDurSec(vid.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    const target = Number(e.target.value);
    if (vid && Number.isFinite(target)) {
      try {
        vid.currentTime = target;
        setCurTimeSec(target);
      } catch {
        // Ignore seek before metadata is ready on Safari/WebView
      }
    }
  };

  const shouldCover = coverMode === 'cover' || (coverMode === 'auto' && isPortraitVideo);
  const progressPct = durSec > 0 ? Math.min(100, (curTimeSec / durSec) * 100) : 0;
  const surahMeta = reel.surahNumber ? getSurahMeta(reel.surahNumber) : null;

  return (
    <div
      data-reel-id={reel.id}
      className="relative w-full h-full snap-start snap-always flex items-center justify-center bg-[var(--canvas)] overflow-hidden select-none"
    >
      {/* Ambient blurred backdrop so landscape or loading clips never sit in a harsh void */}
      <img
        src={resolvedThumbUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--video-frame-deep)]/45"
      />

      {/* Centered cinema archway frame on tall desktop, full-width theater stage on mobile/short/keyboard viewports */}
      <div
        ref={frameRef}
        onClick={handleStageClick}
        className="relative mishkah-stage-frame overflow-hidden bg-[var(--video-frame-bg)] flex items-center justify-center cursor-pointer touch-manipulation"
      >
        {/* Delicate gilded corner filigree on desktop theater frame */}
        <ArabesqueCorner className="mishkah-filigree absolute top-2.5 start-2.5 z-20 text-[var(--light)]" />
        <ArabesqueCorner className="mishkah-filigree absolute top-2.5 end-2.5 z-20 text-[var(--light)] -scale-x-100" />
        {mediaError ? (
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center ps-4 pe-14 min-[360px]:pe-16 lg:px-6 pt-20 pb-20 sm:pt-24 sm:pb-28 gap-2 sm:gap-3 text-white/90 [@media(max-height:460px)]:gap-1.5 [@media(max-height:460px)]:pt-16 [@media(max-height:460px)]:pb-16">
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg bg-[var(--primary)]/50 border border-[var(--light)]/35 flex items-center justify-center shrink-0 [@media(max-height:460px)]:hidden">
              <Sparkles className="w-5 h-5 sm:w-7 sm:h-7 text-[var(--light)]" />
            </div>
            <h2 className="font-amiri text-base sm:text-lg font-semibold text-[var(--light-ink)] line-clamp-2 max-w-[210px] sm:max-w-xs leading-snug">
              {reel.title}
            </h2>
            <p className="text-xs text-white/80 max-w-[210px] sm:max-w-xs leading-relaxed">
              تعذّر تحميل هذا المقطع حاليًا. تحقق من الاتصال أو من إتاحة المقطع ثم أعد المحاولة.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRetryVideo}
                className="min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 rounded-lg bg-[var(--primary)] border border-[var(--light)]/45 text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[var(--primary-deep)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>إعادة المحاولة</span>
              </button>
              {externalFallbackUrl && (
                <a
                  href={externalFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 rounded-lg bg-white/10 border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>فتح المقطع</span>
                </a>
              )}
            </div>
          </div>
        ) : useDriveEmbed && driveEmbedUrl ? (
          <div className="relative z-10 w-full h-full flex items-center justify-center bg-[var(--video-frame-bg)]">
            {isActive ? (
              <iframe
                key={`${reel.id}-embed-${retryToken}`}
                src={driveEmbedUrl}
                title={reel.title || 'مقطع من مِشكاة'}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full border-0 bg-[var(--video-frame-bg)]"
                onLoad={() => setBuffering(false)}
                onError={() => {
                  setBuffering(false);
                  setUseDriveEmbed(false);
                  setMediaError(true);
                  if (isActive) {
                    void reportAppError({
                      source: 'video_player',
                      severity: 'high',
                      error: `تعذّر تشغيل مقطع مِشكاة: ${reel.title || reel.id}`,
                      stack: `mode=drive_embed reelId=${reel.id} candidates=${videoCandidates.length}`,
                      userRole: useUserDataStore.getState().user?.role || 'guest',
                    });
                  }
                }}
              />
            ) : (
              <img
                src={resolvedThumbUrl}
                alt={reel.title || ''}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain opacity-85"
              />
            )}
          </div>
        ) : (
          <video
            key={`${reel.id}-${sourceIdx}-${retryToken}`}
            ref={videoRef}
            src={activeVideoSrc}
            poster={resolvedThumbUrl}
            playsInline
            loop={!autoAdvance}
            muted={muted || autoplayMuted}
            preload={isActive ? 'metadata' : 'none'}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onWaiting={() => setBuffering(true)}
            onLoadStart={() => isActive && setBuffering(true)}
            onLoadedData={() => setBuffering(false)}
            onCanPlay={() => setBuffering(false)}
            onPlaying={() => setBuffering(false)}
            onEnded={() => {
              if (autoAdvance) onEndedAdvance();
            }}
            onError={(e) => {
              const vidEl = e.currentTarget;
              if (sourceIdx < videoCandidates.length - 1) {
                setSourceIdx((idx) => idx + 1);
                setBuffering(true);
                return;
              }
              if (driveEmbedUrl && !useDriveEmbed) {
                setUseDriveEmbed(true);
                setBuffering(true);
                return;
              }
              setBuffering(false);
              setMediaError(true);
              if (isActive) {
                const mediaErr = vidEl?.error;
                const sourceKind = driveFileId
                  ? 'gdrive'
                  : /^\/?(?:uploads|audio)\//i.test(activeVideoSrc || '')
                    ? 'local_relative'
                    : /^https:\/\//i.test(activeVideoSrc || '')
                      ? 'https_external'
                      : 'other';
                const diag = `mode=video source=${sourceKind} errCode=${mediaErr?.code ?? 'none'} netState=${vidEl?.networkState ?? -1} readyState=${vidEl?.readyState ?? -1} candidates=${videoCandidates.length} errMsg=${mediaErr?.message || ''}`;
                void reportAppError({
                  source: 'video_player',
                  severity: 'high',
                  error: `تعذّر تشغيل مقطع مِشكاة: ${reel.title || reel.id}`,
                  stack: diag,
                  userRole: useUserDataStore.getState().user?.role || 'guest',
                });
              }
            }}
            className={`relative z-0 w-full h-full cursor-pointer transition-opacity duration-200 ${
              coverMode === 'cover'
                ? 'object-cover'
                : coverMode === 'contain'
                  ? 'object-contain'
                  : isPortraitVideo
                    ? 'object-cover mishkah-video-auto'
                    : 'object-contain'
            }`}
          />
        )}

        {/* Measured emerald-ink scrims (fade out during distraction-free Khushoo mode or Drive embed) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[var(--video-frame-deep)]/85 via-[var(--video-frame-deep)]/35 to-transparent transition-opacity duration-200 ${
            khushooMode || useDriveEmbed ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[var(--video-frame-deep)]/92 via-[var(--video-frame-deep)]/50 to-transparent transition-opacity duration-200 ${
            khushooMode || useDriveEmbed ? 'opacity-0' : 'opacity-100'
          }`}
        />

        {/* Subtle golden buffering spinner */}
        {buffering && !pausedByUser && !mediaError && !useDriveEmbed && isActive && (
          <div className="pointer-events-none absolute z-10 flex items-center justify-center w-14 h-14 mishkah-spinner rounded-full bg-[var(--video-frame-deep)]/65 backdrop-blur-md border border-[var(--light)]/35">
            <Loader2 className="w-6 h-6 text-[var(--light-ink)] animate-spin" />
          </div>
        )}

        {/* Center play button when paused */}
        {pausedByUser && !mediaError && !useDriveEmbed && (
          <button
            type="button"
            onClick={() => {
              clearPendingTap();
              setPausedByUser(false);
            }}
            aria-label="تشغيل المقطع"
            className="absolute z-10 w-16 h-16 rounded-full bg-[var(--primary)]/80 backdrop-blur-md border border-[var(--light)]/55 text-white flex items-center justify-center shadow-lg cursor-pointer transition-transform active:scale-95"
          >
            <Play className="w-8 h-8 ms-0.5" />
          </button>
        )}

        {/* Graceful autoplay-muted prompt when browser blocks unmuted sound */}
        {autoplayMuted && !muted && !pausedByUser && !mediaError && isActive && (
          <button
            type="button"
            onClick={() => {
              const vid = videoRef.current;
              setAutoplayMuted(false);
              if (vid) {
                vid.muted = false;
                void vid.play().catch(() => {});
              }
            }}
            className="absolute top-[max(5.75rem,calc(var(--safe-top)+5.25rem))] start-3 z-20 min-h-[36px] px-3 rounded-lg bg-[var(--video-frame-deep)]/82 backdrop-blur-md border border-[var(--light)]/45 text-[var(--light-ink)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <VolumeX className="w-3.5 h-3.5 shrink-0" />
            <span>انقر لتشغيل الصوت</span>
          </button>
        )}

        {/* Double-tap spring heart bursts positioned at exact tap coordinates */}
        {heartBursts.map((burst) => (
          <React.Fragment key={burst.id}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-20 w-24 h-24 rounded-full border-2 border-[var(--light)]/85 animate-mishkah-heart-ring"
              style={{
                left: burst.x,
                top: burst.y,
                boxShadow: '0 0 24px rgba(229, 190, 98, 0.48)',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-20 animate-mishkah-heart"
              style={
                {
                  left: burst.x,
                  top: burst.y,
                  '--burst-rot': `${burst.rot}deg`,
                } as React.CSSProperties
              }
            >
              <Heart
                className="w-24 h-24"
                style={{
                  color: 'var(--danger)',
                  fill: 'var(--danger)',
                  filter: 'drop-shadow(0 12px 28px rgba(229, 92, 99, 0.55)) drop-shadow(0 0 12px rgba(245, 223, 160, 0.45))',
                }}
              />
            </span>
          </React.Fragment>
        ))}

        {/* Khushoo Mode restore control */}
        {khushooMode && (
          <button
            type="button"
            onClick={onToggleKhushoo}
            aria-label="إظهار عناصر التحكم"
            className="absolute bottom-8 start-4 z-20 min-h-[44px] px-4 rounded-lg bg-[var(--video-frame-deep)]/75 backdrop-blur-md border border-[var(--light)]/40 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[var(--light-ink)]" />
            <span>إظهار التحكم</span>
          </button>
        )}

        {/* Bounded, compact End-side Action Rail (switches cleanly to a compact row on short / keyboard-open windows) */}
        <div
          className={`mishkah-action-rail absolute end-2 min-[360px]:end-3 z-20 flex flex-col justify-end pointer-events-none transition-opacity duration-200 ${
            khushooMode ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            data-no-stage-tap="true"
            className="mishkah-action-rail-inner pointer-events-auto max-h-full max-w-full overflow-auto no-scrollbar text-white py-1"
          >
            <button
              type="button"
              onClick={() => onToggleLike(reel)}
              aria-label={liked ? 'إزالة الإعجاب' : 'إعجاب'}
              className="flex flex-col items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span
                className={`mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md flex items-center justify-center transition-transform active:scale-90 ${
                  liked ? 'mishkah-action-jewel-liked' : 'mishkah-action-jewel'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
              </span>
              <span className="mishkah-action-count text-xs font-semibold tabular-nums drop-shadow leading-none">
                {toArabicDigits(Math.max(0, reel.likeCount), digitsMode)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenComments(reel)}
              aria-label="التعليقات"
              className="flex flex-col items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span className="mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md mishkah-action-jewel flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <span className="mishkah-action-count text-xs font-semibold tabular-nums drop-shadow leading-none">
                {toArabicDigits(Math.max(0, reel.commentCount), digitsMode)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(reel)}
              aria-label={saved ? 'إزالة من المحفوظات' : 'حفظ المقطع'}
              className="flex flex-col items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span
                className={`mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md flex items-center justify-center transition-transform active:scale-90 ${
                  saved ? 'mishkah-action-jewel-saved' : 'mishkah-action-jewel'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              </span>
              <span className="mishkah-action-count text-xs font-semibold tabular-nums drop-shadow leading-none">
                {toArabicDigits(Math.max(0, reel.saveCount), digitsMode)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onShare(reel)}
              aria-label="مشاركة المقطع"
              className="flex flex-col items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span className="mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md mishkah-action-jewel flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </span>
              <span className="mishkah-action-count text-xs font-semibold tabular-nums drop-shadow leading-none">
                {toArabicDigits(Math.max(0, reel.shareCount || 0), digitsMode)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (autoplayMuted) {
                  const vid = videoRef.current;
                  setAutoplayMuted(false);
                  if (vid) {
                    vid.muted = false;
                    void vid.play().catch(() => {});
                  }
                  return;
                }
                onToggleMute();
              }}
              aria-label={muted || autoplayMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md mishkah-action-jewel flex items-center justify-center cursor-pointer shrink-0"
            >
              {muted || autoplayMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setToolsOpen((o) => !o)}
              aria-label={toolsOpen ? 'إغلاق أدوات المشغّل' : 'أدوات المشغّل'}
              aria-expanded={toolsOpen}
              className={`mishkah-action-btn-box w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 rounded-md flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                toolsOpen ? 'mishkah-action-jewel-emerald' : 'mishkah-action-jewel'
              }`}
            >
              {toolsOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <SlidersHorizontal className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Glassmorphic Secondary Controls Tray */}
        {toolsOpen && !khushooMode && (
          <div
            data-no-stage-tap="true"
            className="absolute end-14 min-[360px]:end-16 bottom-12 sm:bottom-14 z-30 w-52 max-w-[calc(100%-4.5rem)] rounded-lg bg-[var(--surface)]/96 backdrop-blur-md border border-[var(--light)]/40 p-2 text-white shadow-2xl space-y-1 max-h-[calc(100%-8.5rem)] overflow-y-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={onCycleSpeed}
              className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-white/10 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
            >
              <span>سرعة التشغيل</span>
              <span className="text-[var(--light-ink)] tabular-nums">
                {toArabicDigits(playbackSpeed, digitsMode)}×
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoAdvance}
              className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-white/10 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <SkipForward className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                انتقال تلقائي
              </span>
              <span className={autoAdvance ? 'text-[var(--primary)]' : 'text-white/60'}>
                {autoAdvance ? 'مفعّل' : 'إيقاف'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCycleCover}
              className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-white/10 flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                {shouldCover ? (
                  <Minimize2 className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                )}
                أبعاد العرض
              </span>
              <span className="text-[var(--light-ink)]">
                {coverMode === 'auto' ? 'تلقائي' : coverMode === 'cover' ? 'ملء' : 'كامل'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setToolsOpen(false);
                onToggleKhushoo();
              }}
              className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-white/10 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5 text-[var(--light-ink)]" />
              <span>وضع الخشوع</span>
            </button>

            {canManage && (
              <div className="pt-1 mt-1 border-t border-[var(--light)]/20 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setToolsOpen(false);
                    onEdit(reel);
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-white/10 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                  <span>تعديل البيانات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsOpen(false);
                    onDelete(reel);
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-md hover:bg-[var(--danger)]/20 text-[var(--danger)] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف المقطع</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bottom Info Overlay (kept non-blocking above Drive embed controls) */}
        <div
          className={`mishkah-info-overlay absolute z-10 pointer-events-none text-white space-y-1 sm:space-y-2 text-start transition-opacity duration-200 ${
            useDriveEmbed ? 'mb-14' : ''
          } ${
            khushooMode ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="mishkah-info-meta flex items-center gap-2 min-w-0">
            <img
              src={reciterAvatar}
              alt={MISHKAH_APP_DISPLAY_NAME}
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg object-cover border border-[var(--light)]/55 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold truncate">{MISHKAH_APP_DISPLAY_NAME}</div>
              <div className="flex items-center gap-1 text-xs text-white/80 flex-wrap truncate">
                <span className="truncate">{getReelCategoryLabel(reel.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">
                  {toArabicDigits(Math.max(0, reel.viewCount), digitsMode)} مشاهدة
                </span>
                {reel.status === 'draft' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--light-ink)] font-semibold">مسودة</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {!mediaError && (
            <h2 className="mishkah-info-title font-amiri text-base sm:text-xl font-semibold leading-snug line-clamp-2 text-balance">
              {reel.title}
            </h2>
          )}

          {reel.caption && !mediaError && (
            <p
              data-no-stage-tap="true"
              onClick={() => setCaptionExpanded((x) => !x)}
              className={`mishkah-caption pointer-events-auto hidden min-[340px]:block text-xs text-white/90 leading-relaxed cursor-pointer ${
                captionExpanded ? '' : 'line-clamp-2'
              }`}
            >
              {reel.caption}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {surahMeta && !mediaError && (
              <button
                type="button"
                onClick={() => onOpenSurah(surahMeta.number)}
                className="mishkah-surah-btn pointer-events-auto min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3 rounded-lg bg-[var(--primary)]/85 backdrop-blur-md border border-[var(--light)]/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--primary)] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[var(--light-ink)]" />
                <span>
                  سورة {surahMeta.name}
                  {reel.ayahRange ? ` (${reel.ayahRange})` : ''}
                </span>
              </button>
            )}
            {durSec > 0 && !useDriveEmbed && (
              <span className="text-xs text-white/75 tabular-nums">
                {formatArabicClock(curTimeSec, digitsMode)} / {formatArabicClock(durSec, digitsMode)}
              </span>
            )}
            {total > 1 && (
              <span className="text-xs text-white/65 tabular-nums lg:hidden">
                · {toArabicDigits(index + 1, digitsMode)} / {toArabicDigits(total, digitsMode)}
              </span>
            )}
          </div>
        </div>

        {/* Scrubbable Progress Bar with generous touch target & live gold thumb */}
        {!useDriveEmbed && (
        <div
          data-no-sheet-drag="true"
          data-no-stage-tap="true"
          className={`absolute inset-x-0 bottom-0 h-9 flex items-end z-20 transition-opacity duration-200 ${
            khushooMode && !isScrubbing ? 'opacity-45' : 'opacity-100'
          }`}
        >
          {isScrubbing && durSec > 0 && (
            <div className="pointer-events-none absolute -top-6 inset-x-0 mx-auto w-fit px-3 py-1 rounded-full bg-[var(--video-frame-deep)]/92 border border-[var(--light)]/55 text-[var(--light-ink)] text-xs font-semibold tabular-nums whitespace-nowrap shadow-lg">
              {formatArabicClock(curTimeSec, digitsMode)} / {formatArabicClock(durSec, digitsMode)}
            </div>
          )}
          <div
            className={`relative w-full bg-white/25 transition-[height] duration-150 ${
              isScrubbing ? 'h-2.5' : 'h-1.5'
            }`}
          >
            <div
              className="relative h-full bg-gradient-to-l from-[var(--light)] via-[var(--light)] to-[var(--primary)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            >
              <span
                aria-hidden="true"
                className={`absolute end-0 top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-[var(--surface)] border-2 border-[var(--light-ink)] shadow-[0_0_12px_color-mix(in_srgb,var(--light)_80%,transparent)] transition-all duration-150 ${
                  isScrubbing ? 'w-5 h-5 opacity-100 scale-100' : 'w-3 h-3 opacity-80 scale-75'
                }`}
              />
            </div>
          </div>
          {durSec > 0 && (
            <input
              type="range"
              min={0}
              max={durSec}
              step={0.1}
              value={Math.min(durSec, curTimeSec)}
              onPointerDown={() => setIsScrubbing(true)}
              onPointerUp={() => setIsScrubbing(false)}
              onPointerCancel={() => setIsScrubbing(false)}
              onTouchStart={() => setIsScrubbing(true)}
              onTouchEnd={() => setIsScrubbing(false)}
              onChange={handleSeek}
              aria-label="تقديم أو تأخير المقطع"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-none"
            />
          )}
        </div>
        )}
      </div>
    </div>
  );
};
