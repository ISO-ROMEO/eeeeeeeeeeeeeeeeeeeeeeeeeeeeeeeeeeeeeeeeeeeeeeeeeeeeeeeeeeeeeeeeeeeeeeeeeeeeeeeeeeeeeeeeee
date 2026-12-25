import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Globe2,
  HardDrive,
  Headphones,
  Heart,
  Loader2,
  Play,
  RefreshCw,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Tv,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ISLAMIYAT_CATEGORY_LABELS,
  SCHOLARS_CATALOG,
  fetchCustomVideoCollection,
  fetchScholarEpisodes,
  loadFavoriteScholarIds,
  saveFavoriteScholarIds,
  searchArchiveIslamicVideos,
  type IslamicEpisode,
  type IslamicScholar,
  type IslamiyatCategory,
  type OnlineScholarSearchResult,
  type VideoQualityOption,
} from '../services/islamiyatApi';
import {
  EXTERNAL_OFFLINE_UPDATED_EVENT,
  downloadExternalTrackInApp,
  formatBytesArabic,
  loadSavedExternalTracks,
  removeExternalTrackInApp,
  resolveExternalPlayableUrl,
  type SavedExternalTrack,
} from '../services/externalAudioCache';
import { audioEngine } from '../engines/audioEngine';
import { triggerHaptic } from '../platform';
import {
  formatArabicClock,
  normalizeArabicForSearch,
  toArabicDigits,
} from '../utils/arabicNumbers';
import type { DigitsMode } from '../types';
import {
  Button,
  Chip,
  EmptyState,
  ScreenHeader,
  Sheet,
  Surface,
} from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

const MAX_IN_APP_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB safe quota for in-app offline storage

const CATEGORY_KEYS: IslamiyatCategory[] = [
  'all',
  'tafseer',
  'khutab',
  'seerah',
  'tajweed',
  'series',
  'offline',
  'favorites',
];

function sanitizeDownloadName(raw: string): string {
  const cleaned = (raw || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/^\.+/, '')
    .trim();
  return cleaned.slice(0, 120) || 'islamic-lecture';
}

function triggerDirectDeviceDownload(url: string, fileName: string): void {
  if (!/^https:\/\//i.test(url)) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = sanitizeDownloadName(fileName);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getDefaultQuality(episode: IslamicEpisode): VideoQualityOption {
  const preferred480 = episode.qualities.find(
    (q) => q.kind === 'video' && (q.height || 0) >= 360 && (q.height || 0) <= 720
  );
  if (preferred480) return preferred480;
  const anyVideo = episode.qualities.find((q) => q.kind === 'video');
  if (anyVideo) return anyVideo;
  return episode.qualities[0];
}

interface ThumbnailProps {
  src?: string;
  alt: string;
  durationSec?: number;
  digitsMode: DigitsMode;
  isAudioOnly?: boolean;
  isOffline?: boolean;
  className?: string;
}

const VideoThumbnail: React.FC<ThumbnailProps> = ({
  src,
  alt,
  durationSec,
  digitsMode,
  isAudioOnly,
  isOffline,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#0A2E24] via-[#0F4234] to-[#061A14] flex items-center justify-center shrink-0 ${className}`}
    >
      {src && !imgFailed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-[#F0D794]/80">
          {isAudioOnly ? <Headphones className="w-6 h-6" /> : <Play className="w-6 h-6 fill-current" />}
        </div>
      )}

      {/* Subtle play icon overlay */}
      <span className="absolute inset-0 bg-black/15 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
        <span className="w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all">
          {isAudioOnly ? (
            <Headphones className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current ms-0.5" />
          )}
        </span>
      </span>

      {durationSec && durationSec > 0 ? (
        <span className="absolute bottom-1.5 start-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold tabular-nums leading-none">
          {formatArabicClock(durationSec, digitsMode)}
        </span>
      ) : null}

      {isOffline ? (
        <span className="absolute top-1.5 end-1.5 px-1.5 py-0.5 rounded bg-[var(--primary)] text-white text-[9.5px] font-bold leading-none">
          محفوظة
        </span>
      ) : null}
    </div>
  );
};

export const IslamiyatPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [category, setCategory] = useState<IslamiyatCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteScholarIds());

  // Offline saved items index
  const [savedItems, setSavedItems] = useState<SavedExternalTrack[]>(() =>
    loadSavedExternalTracks('islamiyat')
  );
  const [downloadingUrls, setDownloadingUrls] = useState<Record<string, boolean>>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});

  // Selected scholar / custom online result
  const [selectedScholar, setSelectedScholar] = useState<IslamicScholar | null>(null);
  const [customCollection, setCustomCollection] = useState<OnlineScholarSearchResult | null>(null);
  const [episodes, setEpisodes] = useState<IslamicEpisode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);
  const [episodesFromCache, setEpisodesFromCache] = useState(false);

  // Live deep search across archive.org
  const [onlineResults, setOnlineResults] = useState<OnlineScholarSearchResult[]>([]);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineSearchAttempted, setOnlineSearchAttempted] = useState(false);

  // Quality picker sheet for downloading
  const [downloadTarget, setDownloadTarget] = useState<IslamicEpisode | null>(null);

  // YouTube-style In-App Video / Audio Player state
  const [playerEpisode, setPlayerEpisode] = useState<IslamicEpisode | null>(null);
  const [playerPlaylist, setPlayerPlaylist] = useState<IslamicEpisode[]>([]);
  const [playerQuality, setPlayerQuality] = useState<VideoQualityOption | null>(null);
  const [playerSrc, setPlayerSrc] = useState<string>('');
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerOffline, setPlayerOffline] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(true);

  const activeObjectUrlRef = useRef<string | null>(null);
  const episodesRequestIdRef = useRef(0);
  const playerRequestIdRef = useRef(0);
  const triedFallbackIdsRef = useRef<Set<string>>(new Set());
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncSaved = () => setSavedItems(loadSavedExternalTracks('islamiyat'));
    window.addEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
    return () => window.removeEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
  }, []);

  const revokeActiveBlob = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      episodesRequestIdRef.current += 1;
      playerRequestIdRef.current += 1;
      revokeActiveBlob();
    };
  }, [revokeActiveBlob]);

  // Close player cleanly with Escape key on desktop
  useEffect(() => {
    if (!playerEpisode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !downloadTarget) {
        playerRequestIdRef.current += 1;
        setPlayerEpisode(null);
        setPlayerQuality(null);
        setPlayerSrc('');
        setPlayerOffline(false);
        setPlayerError(null);
        revokeActiveBlob();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerEpisode, downloadTarget, revokeActiveBlob]);

  const savedUrlSet = useMemo(() => new Set(savedItems.map((t) => t.url)), [savedItems]);
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const totalEstimatedEpisodes = useMemo(
    () => SCHOLARS_CATALOG.reduce((sum, s) => sum + s.estimatedCount, 0),
    []
  );

  const filteredScholars = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    return SCHOLARS_CATALOG.filter((s) => {
      if (category === 'favorites' && !favoriteSet.has(s.id)) return false;
      if (
        category !== 'all' &&
        category !== 'favorites' &&
        category !== 'offline' &&
        s.category !== category
      ) {
        return false;
      }
      if (!norm) return true;
      return (
        normalizeArabicForSearch(s.name).includes(norm) ||
        normalizeArabicForSearch(s.seriesTitle).includes(norm) ||
        normalizeArabicForSearch(s.description).includes(norm) ||
        normalizeArabicForSearch(s.badge || '').includes(norm) ||
        normalizeArabicForSearch(s.origin || '').includes(norm)
      );
    });
  }, [category, favoriteSet, searchQuery]);

  const filteredEpisodes = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    if (!norm || (!selectedScholar && !customCollection && !playerEpisode)) return episodes;
    const matches = episodes.filter(
      (ep) =>
        normalizeArabicForSearch(ep.title).includes(norm) ||
        normalizeArabicForSearch(ep.scholarName).includes(norm)
    );
    return matches;
  }, [episodes, searchQuery, selectedScholar, customCollection, playerEpisode]);

  const savedAsEpisodes = useMemo<IslamicEpisode[]>(
    () =>
      savedItems.map((item) => {
        const isVideo = item.meta?.mediaKind === 'video';
        const shortLabel = String(item.meta?.shortLabel || (isVideo ? 'MP4' : 'MP3'));
        const identifier = String(item.meta?.identifier || '');
        return {
          id: item.url,
          title: item.title,
          scholarName: item.artist,
          scholarId: String(item.meta?.scholarId || 'offline'),
          identifier,
          thumbnailUrl: identifier
            ? `https://archive.org/services/img/${encodeURIComponent(identifier)}`
            : '',
          durationSec: Number(item.meta?.durationSec || 0) || undefined,
          qualities: [
            {
              id: isVideo ? `v-${shortLabel}` : 'a-mp3',
              label: isVideo ? `فيديو محفوظ (${shortLabel})` : 'صوت محفوظ (MP3)',
              shortLabel,
              kind: isVideo ? 'video' : 'audio',
              url: item.url,
              sizeBytes: item.sizeBytes,
              fileName: `${item.title}.${isVideo ? 'mp4' : 'mp3'}`,
            },
          ],
        };
      }),
    [savedItems]
  );

  // Suggested ("Up Next") videos list for YouTube-style Watch Mode
  const suggestedVideos = useMemo(() => {
    if (!playerEpisode) return [];
    const basePool = playerPlaylist.length > 0 ? playerPlaylist : episodes;
    const norm = normalizeArabicForSearch(searchQuery);
    const filtered = norm
      ? basePool.filter(
          (ep) =>
            normalizeArabicForSearch(ep.title).includes(norm) ||
            normalizeArabicForSearch(ep.scholarName).includes(norm)
        )
      : basePool;
    return filtered.filter((ep) => ep.id !== playerEpisode.id).slice(0, 40);
  }, [playerEpisode, playerPlaylist, episodes, searchQuery]);

  const toggleFavorite = (scholarId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic('light', settings.hapticsEnabled);
    setFavorites((prev) => {
      const exists = prev.includes(scholarId);
      const next = exists ? prev.filter((id) => id !== scholarId) : [scholarId, ...prev];
      saveFavoriteScholarIds(next);
      showToast(exists ? 'أُزيل الشيخ من المفضلة' : 'أُضيف الشيخ إلى المفضلة', 'success');
      return next;
    });
  };

  const scrollToTop = useCallback(() => {
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openScholar = useCallback(
    async (scholar: IslamicScholar, force = false, autoWatchFirst = false) => {
      const reqId = ++episodesRequestIdRef.current;
      triggerHaptic('light', settings.hapticsEnabled);
      setSelectedScholar(scholar);
      setCustomCollection(null);
      setSearchQuery('');
      setEpisodes([]);
      setEpisodesError(null);
      setEpisodesLoading(true);
      try {
        const res = await fetchScholarEpisodes(scholar, { force });
        if (reqId !== episodesRequestIdRef.current) return;
        setEpisodes(res.episodes);
        setEpisodesFromCache(res.fromCache);
        if (autoWatchFirst && res.episodes.length > 0) {
          audioEngine.pause();
          const first = res.episodes[0];
          const cachedMatch = first.qualities.find((q) => savedUrlSet.has(q.url));
          const chosen = cachedMatch || getDefaultQuality(first);
          setPlayerEpisode(first);
          setPlayerPlaylist(res.episodes);
          setPlayerQuality(chosen);
          setPlayerError(null);
          setPlayerLoading(true);
          triedFallbackIdsRef.current = new Set([chosen.id]);
          const pReq = ++playerRequestIdRef.current;
          const resolved = await resolveExternalPlayableUrl(chosen.url).catch(() => chosen.url);
          if (pReq === playerRequestIdRef.current) {
            revokeActiveBlob();
            if (resolved.startsWith('blob:')) activeObjectUrlRef.current = resolved;
            setPlayerOffline(resolved !== chosen.url);
            setPlayerSrc(resolved);
            setPlayerLoading(false);
          } else if (resolved.startsWith('blob:')) {
            URL.revokeObjectURL(resolved);
          }
        }
      } catch {
        if (reqId !== episodesRequestIdRef.current) return;
        setEpisodesError('تعذّر جلب الحلقات الآن. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.');
      } finally {
        if (reqId === episodesRequestIdRef.current) setEpisodesLoading(false);
      }
    },
    [revokeActiveBlob, savedUrlSet, settings.hapticsEnabled]
  );

  const openCustomCollection = useCallback(
    async (item: OnlineScholarSearchResult) => {
      const reqId = ++episodesRequestIdRef.current;
      triggerHaptic('light', settings.hapticsEnabled);
      setSelectedScholar(null);
      setCustomCollection(item);
      setEpisodes([]);
      setEpisodesError(null);
      setEpisodesLoading(true);
      try {
        const list = await fetchCustomVideoCollection(item.identifier, item.title, item.creator);
        if (reqId !== episodesRequestIdRef.current) return;
        if (list.length === 0) {
          setEpisodesError('لم تُعثر على ملفات فيديو أو صوت قابلة للتشغيل داخل هذه السلسلة.');
        } else {
          setEpisodes(list);
          setEpisodesFromCache(false);
        }
      } catch {
        if (reqId !== episodesRequestIdRef.current) return;
        setEpisodesError('تعذّر فتح هذه السلسلة الآن.');
      } finally {
        if (reqId === episodesRequestIdRef.current) setEpisodesLoading(false);
      }
    },
    [settings.hapticsEnabled]
  );

  const runDeepOnlineSearch = useCallback(async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      showToast('اكتب اسم الخطيب أو موضوع الفيديو للبحث أون لاين.', 'warning');
      return;
    }
    setOnlineSearching(true);
    setOnlineSearchAttempted(true);
    try {
      const res = await searchArchiveIslamicVideos(q);
      setOnlineResults(res);
      if (res.length === 0) {
        showToast('لم تُعثر على سلاسل إضافية مطابقة في الأرشيف.', 'info');
      }
    } catch {
      showToast('تعذّر الاتصال بمحرك البحث. تحقق من الإنترنت.', 'warning');
    } finally {
      setOnlineSearching(false);
    }
  }, [searchQuery, showToast]);

  const loadQualitySource = useCallback(
    async (quality: VideoQualityOption, isAutoFallback = false) => {
      const reqId = ++playerRequestIdRef.current;
      if (!isAutoFallback) {
        triedFallbackIdsRef.current = new Set([quality.id]);
      } else {
        triedFallbackIdsRef.current.add(quality.id);
      }
      setPlayerLoading(true);
      setPlayerError(null);
      setPlayerQuality(quality);
      setPlayerSrc('');
      try {
        const resolved = await resolveExternalPlayableUrl(quality.url);
        if (reqId !== playerRequestIdRef.current) {
          if (resolved.startsWith('blob:') && resolved !== activeObjectUrlRef.current) {
            URL.revokeObjectURL(resolved);
          }
          return;
        }
        revokeActiveBlob();
        if (resolved.startsWith('blob:')) {
          activeObjectUrlRef.current = resolved;
        }
        setPlayerOffline(resolved !== quality.url);
        setPlayerSrc(resolved);
      } catch {
        if (reqId !== playerRequestIdRef.current) return;
        setPlayerOffline(false);
        setPlayerSrc(quality.url);
      } finally {
        if (reqId === playerRequestIdRef.current) setPlayerLoading(false);
      }
    },
    [revokeActiveBlob]
  );

  const openPlayer = useCallback(
    async (
      episode: IslamicEpisode,
      playlistContext?: IslamicEpisode[],
      preferredQuality?: VideoQualityOption
    ) => {
      if (episode.qualities.length === 0) {
        showToast('لا توجد صيغ متاحة لتشغيل هذه الحلقة.', 'warning');
        return;
      }
      audioEngine.pause();
      triggerHaptic('light', settings.hapticsEnabled);
      setPlayerEpisode(episode);
      setPlayerError(null);
      if (playlistContext && playlistContext.length > 0) {
        setPlayerPlaylist(playlistContext);
      }
      const cachedMatch = episode.qualities.find((q) => savedUrlSet.has(q.url));
      const chosen = preferredQuality || cachedMatch || getDefaultQuality(episode);
      scrollToTop();
      await loadQualitySource(chosen);
    },
    [loadQualitySource, savedUrlSet, scrollToTop, settings.hapticsEnabled, showToast]
  );

  const closePlayer = useCallback(() => {
    playerRequestIdRef.current += 1;
    setPlayerEpisode(null);
    setPlayerQuality(null);
    setPlayerSrc('');
    setPlayerOffline(false);
    setPlayerError(null);
    revokeActiveBlob();
  }, [revokeActiveBlob]);

  const handleMediaError = useCallback(() => {
    if (!playerEpisode || !playerQuality) return;
    // Try one automatic fallback to an untried lower video resolution or MP3 before showing error card
    const fallbackCandidate = playerEpisode.qualities.find(
      (q) => q.id !== playerQuality.id && !triedFallbackIdsRef.current.has(q.id)
    );
    if (fallbackCandidate) {
      showToast(`تعذّرت دقة ${playerQuality.shortLabel}، جارٍ التبديل تلقائيًا إلى ${fallbackCandidate.shortLabel}...`, 'info');
      void loadQualitySource(fallbackCandidate, true);
      return;
    }
    setPlayerError(
      'تعذّر تشغيل هذا الفيديو على جهازك حاليًا. جرّب إعادة المحاولة أو التنزيل المباشر.'
    );
  }, [loadQualitySource, playerEpisode, playerQuality, showToast]);

  const stepEpisode = useCallback(
    (direction: 1 | -1) => {
      if (!playerEpisode || playerPlaylist.length === 0) return;
      const idx = playerPlaylist.findIndex((e) => e.id === playerEpisode.id);
      if (idx < 0) return;
      const nextIdx = idx + direction;
      if (nextIdx >= 0 && nextIdx < playerPlaylist.length) {
        void openPlayer(playerPlaylist[nextIdx], playerPlaylist);
      }
    },
    [openPlayer, playerEpisode, playerPlaylist]
  );

  const handleSelectDownloadQuality = useCallback(
    async (episode: IslamicEpisode, quality: VideoQualityOption) => {
      if (downloadingUrls[quality.url]) return;

      if (savedUrlSet.has(quality.url)) {
        await removeExternalTrackInApp(quality.url);
        showToast('تم حذف النسخة من التنزيلات داخل التطبيق', 'info');
        return;
      }

      const isLargeVideo =
        quality.kind === 'video' &&
        typeof quality.sizeBytes === 'number' &&
        quality.sizeBytes > MAX_IN_APP_VIDEO_BYTES;

      if (isLargeVideo) {
        triggerDirectDeviceDownload(quality.url, quality.fileName);
        setDownloadTarget(null);
        showToast(
          `جارٍ تنزيل الجودة العالية (${quality.shortLabel}) مباشرة إلى جهازك. لحفظها داخل التطبيق بدون نت، اختر دقة أصغر أو MP3.`,
          'info'
        );
        return;
      }

      setDownloadingUrls((prev) => ({ ...prev, [quality.url]: true }));
      setDownloadProgress((prev) => ({ ...prev, [quality.url]: 5 }));
      const ok = await downloadExternalTrackInApp(
        {
          url: quality.url,
          kind: 'islamiyat',
          title: episode.title,
          artist: episode.scholarName,
          subtitle: `${quality.shortLabel} · ${quality.kind === 'video' ? 'فيديو' : 'صوت'}`,
          sizeBytes: quality.sizeBytes,
          meta: {
            scholarId: episode.scholarId,
            identifier: episode.identifier,
            durationSec: episode.durationSec || 0,
            mediaKind: quality.kind,
            shortLabel: quality.shortLabel,
          },
        },
        (pct) => setDownloadProgress((prev) => ({ ...prev, [quality.url]: pct }))
      );
      setDownloadingUrls((prev) => {
        const next = { ...prev };
        delete next[quality.url];
        return next;
      });
      setDownloadProgress((prev) => {
        const next = { ...prev };
        delete next[quality.url];
        return next;
      });
      if (ok) {
        triggerHaptic('medium', settings.hapticsEnabled);
        showToast(
          `تم تنزيل «${episode.title}» (${quality.shortLabel}) داخل التطبيق وتعمل بدون إنترنت`,
          'success'
        );
      } else {
        showToast(
          'تعذّر الحفظ داخل التطبيق. قد تكون المساحة ممتلئة — جرّب التنزيل المباشر للجهاز أو صيغة MP3.',
          'danger'
        );
      }
    },
    [downloadingUrls, savedUrlSet, settings.hapticsEnabled, showToast]
  );

  const inDetailView = Boolean(selectedScholar || customCollection);

  const headerTitle = playerEpisode
    ? 'مشغّل الفيديو'
    : selectedScholar
      ? selectedScholar.name
      : customCollection
        ? customCollection.title
        : 'إسلاميات';

  const currentEpisodeIndex = useMemo(() => {
    if (!playerEpisode || playerPlaylist.length === 0) return -1;
    return playerPlaylist.findIndex((e) => e.id === playerEpisode.id);
  }, [playerEpisode, playerPlaylist]);

  return (
    <div ref={topAnchorRef} className="min-h-dvh flex flex-col pb-16">
      <ScreenHeader
        title={headerTitle}
        backTo={playerEpisode || inDetailView ? undefined : '/'}
        onBack={
          playerEpisode
            ? closePlayer
            : inDetailView
              ? () => {
                  setSelectedScholar(null);
                  setCustomCollection(null);
                  setSearchQuery('');
                }
              : undefined
        }
        action={
          selectedScholar && !playerEpisode ? (
            <button
              type="button"
              onClick={() => void openScholar(selectedScholar, true)}
              disabled={episodesLoading}
              aria-label="تحديث الحلقات"
              className="w-9 h-9 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${episodesLoading ? 'animate-spin' : ''}`} />
            </button>
          ) : undefined
        }
      />

      <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 space-y-4">
        {/* ===================== Unified Top Search Bar (YouTube-style) ===================== */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) {
                  setOnlineResults([]);
                  setOnlineSearchAttempted(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runDeepOnlineSearch();
              }}
              placeholder={
                playerEpisode || inDetailView
                  ? 'ابحث في الفيديوهات أو اضغط بحث للإنترنت...'
                  : 'ابحث عن شيخ أو درس أو فيديو إسلامي...'
              }
              aria-label="بحث في الفيديوهات الإسلامية"
              className="w-full min-h-[44px] ps-10 pe-10 rounded-full bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)] shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOnlineResults([]);
                  setOnlineSearchAttempted(false);
                }}
                aria-label="مسح البحث"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Button
            variant="secondary"
            size="md"
            icon={
              onlineSearching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe2 className="w-4 h-4" />
              )
            }
            onClick={() => void runDeepOnlineSearch()}
            disabled={onlineSearching}
            className="shrink-0 !rounded-full !min-h-[44px]"
          >
            <span className="hidden sm:inline">بحث أون لاين</span>
            <span className="sm:hidden">بحث</span>
          </Button>
        </div>

        {/* ===================== YouTube-Style Watch View (Video + Search + Suggested) ===================== */}
        {playerEpisode && playerQuality ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
            {/* Main Video Stage + Essential Actions */}
            <div className="space-y-3 min-w-0">
              <div className="rounded-2xl overflow-hidden bg-black border border-[var(--line-strong)] shadow-xl">
                {playerLoading ? (
                  <div className="aspect-video flex flex-col items-center justify-center gap-2 text-white/85 bg-[#061813]">
                    <Loader2 className="w-8 h-8 animate-spin text-[#F3DC99]" />
                    <span className="text-xs">جارٍ تجهيز الفيديو...</span>
                  </div>
                ) : playerError ? (
                  <div className="aspect-video p-5 flex flex-col items-center justify-center gap-3 text-center text-white/90 bg-[#061813]">
                    <WifiOff className="w-8 h-8 text-[#F3DC99]" />
                    <p className="text-sm font-semibold max-w-sm leading-relaxed">{playerError}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void loadQualitySource(playerQuality)}
                      >
                        إعادة المحاولة
                      </Button>
                      {playerEpisode.qualities.find((q) => q.kind === 'audio') ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const audioOpt = playerEpisode.qualities.find((q) => q.kind === 'audio');
                            if (audioOpt) void loadQualitySource(audioOpt);
                          }}
                        >
                          تشغيل صوت MP3
                        </Button>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => triggerDirectDeviceDownload(playerQuality.url, playerQuality.fileName)}
                      >
                        تنزيل مباشر
                      </Button>
                    </div>
                  </div>
                ) : playerQuality.kind === 'video' ? (
                  <video
                    key={playerSrc}
                    src={playerSrc}
                    poster={playerEpisode.thumbnailUrl || undefined}
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    onEnded={() => {
                      if (autoPlayNext) stepEpisode(1);
                    }}
                    onError={handleMediaError}
                    className="w-full aspect-video bg-black"
                  />
                ) : (
                  <div className="aspect-video p-6 flex flex-col items-center justify-center gap-4 text-center bg-gradient-to-br from-[#061813] via-[#0B3026] to-[#061813]">
                    <span className="w-16 h-16 rounded-2xl bg-[#E5BF69]/20 border border-[#E5BF69]/40 text-[#F5DF9F] flex items-center justify-center">
                      <Headphones className="w-8 h-8" />
                    </span>
                    <div className="space-y-0.5 max-w-md">
                      <p className="font-amiri text-lg font-bold text-white line-clamp-1">
                        {playerEpisode.title}
                      </p>
                      <p className="text-xs text-white/70">{playerEpisode.scholarName}</p>
                    </div>
                    <audio
                      key={playerSrc}
                      src={playerSrc}
                      controls
                      autoPlay
                      preload="metadata"
                      onEnded={() => {
                        if (autoPlayNext) stepEpisode(1);
                      }}
                      onError={handleMediaError}
                      className="w-full max-w-md"
                    />
                  </div>
                )}
              </div>

              {/* Clean Video Info & Action Row */}
              <Surface padding="md" className="rounded-2xl space-y-3">
                <div className="space-y-1">
                  <h1 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)] leading-snug">
                    {playerEpisode.title}
                  </h1>
                  <p className="text-xs text-[var(--ink-2)] tabular-nums">
                    <span className="font-semibold text-[var(--primary)]">{playerEpisode.scholarName}</span>
                    <span className="mx-1.5">·</span>
                    <span>{playerQuality.shortLabel}</span>
                    {playerQuality.sizeBytes ? (
                      <>
                        <span className="mx-1.5">·</span>
                        <span>{formatBytesArabic(playerQuality.sizeBytes)}</span>
                      </>
                    ) : null}
                    {playerOffline ? (
                      <span className="text-[var(--primary)] font-bold"> · يعمل بدون إنترنت</span>
                    ) : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {playerEpisode.qualities.map((q) => {
                      const active = q.id === playerQuality.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => void loadQualitySource(q)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                              : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--primary)]/50'
                          }`}
                        >
                          {q.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAutoPlayNext((v) => !v)}
                      aria-label="تشغيل التالي تلقائيًا"
                      aria-pressed={autoPlayNext}
                      title={autoPlayNext ? 'التشغيل التلقائي مفعّل' : 'التشغيل التلقائي متوقف'}
                      className={`h-9 px-2.5 rounded-full border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        autoPlayNext
                          ? 'bg-[var(--primary-tint)] border-[var(--primary)]/40 text-[var(--primary)]'
                          : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">تلقائي</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => stepEpisode(-1)}
                      disabled={currentEpisodeIndex <= 0}
                      aria-label="السابق"
                      className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepEpisode(1)}
                      disabled={currentEpisodeIndex < 0 || currentEpisodeIndex >= playerPlaylist.length - 1}
                      aria-label="التالي"
                      className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>

                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Download className="w-4 h-4" />}
                      onClick={() => setDownloadTarget(playerEpisode)}
                      className="!rounded-full"
                    >
                      تنزيل
                    </Button>
                  </div>
                </div>
              </Surface>

              {/* Inline online search results while watching (if user searched) */}
              {onlineResults.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <h2 className="text-sm font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <Globe2 className="w-4 h-4 text-[var(--gold)]" />
                    نتائج البحث أون لاين
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onlineResults.slice(0, 6).map((item) => (
                      <button
                        key={item.identifier}
                        type="button"
                        onClick={() => {
                          closePlayer();
                          void openCustomCollection(item);
                        }}
                        className="group flex items-center gap-2.5 p-2 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)]/50 text-start cursor-pointer transition-colors"
                      >
                        <VideoThumbnail
                          src={item.thumbnailUrl}
                          alt={item.title}
                          digitsMode={settings.digitsMode}
                          className="w-24 aspect-video rounded-lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[10.5px] text-[var(--ink-2)] truncate mt-0.5">
                            {item.creator || 'أرشيف إسلامي'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Suggested / Up Next Column (YouTube-style) */}
            <aside className="space-y-2.5" aria-label="فيديوهات مقترحة">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--ink)]">مقترح لك</h2>
                <span className="text-[11px] text-[var(--ink-2)] tabular-nums">
                  {toArabicDigits(suggestedVideos.length, settings.digitsMode)} فيديو
                </span>
              </div>

              {suggestedVideos.length === 0 ? (
                <Surface padding="md" className="rounded-2xl text-center text-xs text-[var(--ink-2)]">
                  لا توجد مقترحات إضافية مطابقة لبحثك.
                </Surface>
              ) : (
                <div className="space-y-2 lg:max-h-[calc(100dvh-11rem)] lg:overflow-y-auto lg:pe-1">
                  {suggestedVideos.map((ep) => {
                    const hasSaved = ep.qualities.some((q) => savedUrlSet.has(q.url));
                    const isAudioOnly = ep.qualities.every((q) => q.kind === 'audio');
                    return (
                      <div
                        key={ep.id}
                        className="group flex items-start gap-2.5 p-1.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)]/50 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => void openPlayer(ep, playerPlaylist)}
                          className="flex items-start gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                        >
                          <VideoThumbnail
                            src={ep.thumbnailUrl}
                            alt={ep.title}
                            durationSec={ep.durationSec}
                            digitsMode={settings.digitsMode}
                            isAudioOnly={isAudioOnly}
                            isOffline={hasSaved}
                            className="w-32 aspect-video rounded-lg"
                          />
                          <div className="min-w-0 flex-1 py-0.5 space-y-1">
                            <p className="text-[12.5px] font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                              {ep.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-2)] truncate">
                              {ep.scholarName}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDownloadTarget(ep);
                          }}
                          aria-label={`تنزيل ${ep.title}`}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            hasSaved
                              ? 'text-[var(--primary)]'
                              : 'text-[var(--ink-2)] hover:text-[var(--primary)]'
                          }`}
                        >
                          {hasSaved ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        ) : inDetailView ? (
          /* ===================== Scholar / Series Feed (YouTube Channel View) ===================== */
          <div className="space-y-4">
            <Surface
              variant="elevated"
              padding="md"
              className="rounded-2xl border-[var(--gold)]/28 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-amiri text-2xl font-bold shrink-0 border ${
                    selectedScholar?.accent === 'gold'
                      ? 'bg-gradient-to-br from-[var(--gold)]/22 to-[var(--gold)]/8 text-[var(--gold)] border-[var(--gold)]/35'
                      : 'bg-gradient-to-br from-[var(--primary)]/16 to-[var(--primary)]/6 text-[var(--primary)] border-[var(--primary)]/25'
                  }`}
                >
                  {selectedScholar?.letter || <Tv className="w-6 h-6" />}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)] truncate">
                    {selectedScholar?.name || customCollection?.title}
                  </h2>
                  <p className="text-xs font-semibold text-[var(--gold)] truncate">
                    {selectedScholar?.seriesTitle || customCollection?.creator || 'سلسلة مرئية وصوتية'}
                  </p>
                  {episodes.length > 0 && (
                    <p className="text-[11px] font-semibold text-[var(--primary)] tabular-nums">
                      {toArabicDigits(episodes.length, settings.digitsMode)} فيديو ودرس
                      {episodesFromCache ? ' · تحميل سريع' : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {episodes.length > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Play className="w-4 h-4 fill-current" />}
                    onClick={() => void openPlayer(episodes[0], episodes)}
                    className="!rounded-full"
                  >
                    تشغيل الآن
                  </Button>
                )}
                {selectedScholar && (
                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedScholar.id)}
                    aria-label={favoriteSet.has(selectedScholar.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                      favoriteSet.has(selectedScholar.id)
                        ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
                        : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
                    }`}
                  >
                    <Heart
                      className="w-4 h-4"
                      fill={favoriteSet.has(selectedScholar.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>
            </Surface>

            {episodesLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--ink-2)]">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
                <p className="text-sm font-medium">جارٍ جلب جميع الفيديوهات...</p>
              </div>
            ) : episodesError ? (
              <EmptyState
                icon={<WifiOff className="w-6 h-6" />}
                title="تعذّر تحميل الفيديوهات"
                description={episodesError}
                actionLabel="إعادة المحاولة"
                onAction={() => {
                  if (selectedScholar) void openScholar(selectedScholar, true);
                  else if (customCollection) void openCustomCollection(customCollection);
                }}
              />
            ) : filteredEpisodes.length === 0 ? (
              <EmptyState
                icon={<Film className="w-6 h-6" />}
                title="لا توجد حلقات مطابقة"
                description="جرّب كلمة بحث مختلفة أو اضغط «بحث أون لاين»."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredEpisodes.map((ep) => {
                  const hasSaved = ep.qualities.some((q) => savedUrlSet.has(q.url));
                  const isAudioOnly = ep.qualities.every((q) => q.kind === 'audio');
                  const activeDownloading = ep.qualities.find((q) => downloadingUrls[q.url]);
                  const bestQuality = ep.qualities[0];
                  const sizeLabel = formatBytesArabic(bestQuality?.sizeBytes);

                  return (
                    <div
                      key={ep.id}
                      className="group rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)]/55 transition-all flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => void openPlayer(ep, filteredEpisodes)}
                        className="text-start cursor-pointer"
                      >
                        <VideoThumbnail
                          src={ep.thumbnailUrl}
                          alt={ep.title}
                          durationSec={ep.durationSec}
                          digitsMode={settings.digitsMode}
                          isAudioOnly={isAudioOnly}
                          isOffline={hasSaved}
                          className="w-full aspect-video"
                        />
                      </button>

                      <div className="p-3 flex items-start justify-between gap-2 flex-1">
                        <button
                          type="button"
                          onClick={() => void openPlayer(ep, filteredEpisodes)}
                          className="min-w-0 flex-1 text-start cursor-pointer space-y-1"
                        >
                          <h3 className="text-sm font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                            {ep.title}
                          </h3>
                          <p className="text-[11px] text-[var(--ink-2)] truncate tabular-nums">
                            {ep.scholarName}
                            {bestQuality ? ` · ${bestQuality.shortLabel}` : ''}
                            {sizeLabel ? ` · ${sizeLabel}` : ''}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDownloadTarget(ep);
                          }}
                          aria-label={`اختيار الدقة والتنزيل لـ ${ep.title}`}
                          className={`min-w-[36px] h-9 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10.5px] font-bold shrink-0 cursor-pointer transition-colors ${
                            hasSaved
                              ? 'bg-[var(--primary-tint)] border-[var(--primary)]/35 text-[var(--primary)]'
                              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)]'
                          }`}
                        >
                          {activeDownloading ? (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
                              {downloadProgress[activeDownloading.url] || 0}%
                            </span>
                          ) : hasSaved ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ===================== Main Scholars & Series Catalog View ===================== */
          <div className="space-y-4">
            {/* Compact Category Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORY_KEYS.map((key) => {
                const count =
                  key === 'offline'
                    ? savedItems.length
                    : key === 'favorites'
                      ? favorites.length
                      : undefined;
                return (
                  <Chip
                    key={key}
                    active={category === key}
                    onClick={() => setCategory(key)}
                    icon={
                      key === 'offline' ? (
                        <HardDrive className="w-3.5 h-3.5" />
                      ) : key === 'favorites' ? (
                        <Heart className="w-3.5 h-3.5" />
                      ) : undefined
                    }
                  >
                    {ISLAMIYAT_CATEGORY_LABELS[key]}
                    {count !== undefined
                      ? ` (${toArabicDigits(count, settings.digitsMode)})`
                      : ''}
                  </Chip>
                );
              })}
            </div>

            {/* Subtle Stats Line */}
            {category === 'all' && !searchQuery && (
              <p className="text-xs text-[var(--ink-2)] tabular-nums px-1">
                {toArabicDigits(SCHOLARS_CATALOG.length, settings.digitsMode)} شيخًا وسلسلة · أكثر من{' '}
                {toArabicDigits(totalEstimatedEpisodes, settings.digitsMode)} فيديو ودرس مع مشغّل مدمج وتنزيل باختيار الدقة
              </p>
            )}

            {/* Offline Saved Items View */}
            {category === 'offline' ? (
              savedAsEpisodes.length === 0 ? (
                <EmptyState
                  icon={<HardDrive className="w-6 h-6" />}
                  title="لا توجد حلقات محفوظة بعد"
                  description="افتح أي شيخ واضغط زر التنزيل لحفظ الصوت (MP3) أو الفيديو الخفيف داخل التطبيق بدون نت."
                  actionLabel="تصفّح الفيديوهات"
                  onAction={() => setCategory('all')}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {savedAsEpisodes.map((ep) => {
                    const q = ep.qualities[0];
                    return (
                      <div
                        key={ep.id}
                        className="group rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--line)] flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => void openPlayer(ep, savedAsEpisodes, q)}
                          className="text-start cursor-pointer"
                        >
                          <VideoThumbnail
                            src={ep.thumbnailUrl}
                            alt={ep.title}
                            durationSec={ep.durationSec}
                            digitsMode={settings.digitsMode}
                            isAudioOnly={q.kind === 'audio'}
                            isOffline
                            className="w-full aspect-video"
                          />
                        </button>
                        <div className="p-3 flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => void openPlayer(ep, savedAsEpisodes, q)}
                            className="min-w-0 flex-1 text-start cursor-pointer"
                          >
                            <p className="text-sm font-bold text-[var(--ink)] line-clamp-2">
                              {ep.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-2)] truncate tabular-nums mt-0.5">
                              {ep.scholarName} · {q.shortLabel}
                              {q.sizeBytes ? ` · ${formatBytesArabic(q.sizeBytes)}` : ''}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await removeExternalTrackInApp(q.url);
                              showToast('تم حذف الملف من التنزيلات داخل التطبيق', 'info');
                            }}
                            aria-label={`حذف ${ep.title}`}
                            className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <>
                {/* Scholars Grid */}
                {filteredScholars.length === 0 && !onlineSearchAttempted ? (
                  <EmptyState
                    icon={<Tv className="w-6 h-6" />}
                    title={
                      category === 'favorites'
                        ? 'لا يوجد خطباء أو شيوخ في المفضلة بعد'
                        : 'لم يُعثر على عالم أو سلسلة مطابقة'
                    }
                    description={
                      category === 'favorites'
                        ? 'اضغط على أيقونة القلب بجانب أي شيخ لحفظه هنا.'
                        : 'اضغط «بحث أون لاين» للبحث في آلاف الخطب والحلقات المرئية الإسلامية.'
                    }
                    actionLabel={category === 'favorites' ? 'عرض الكل' : 'بحث أون لاين'}
                    onAction={() => {
                      if (category === 'favorites') setCategory('all');
                      else void runDeepOnlineSearch();
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredScholars.map((s) => {
                      const isFav = favoriteSet.has(s.id);
                      const thumbUrl = s.identifiers[0]
                        ? `https://archive.org/services/img/${encodeURIComponent(s.identifiers[0])}`
                        : '';
                      return (
                        <div
                          key={s.id}
                          className="group rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)]/60 shadow-[0_4px_16px_-10px_rgba(9,67,54,0.12)] transition-all hover:-translate-y-0.5 flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() => void openScholar(s)}
                            className="text-start cursor-pointer"
                          >
                            <VideoThumbnail
                              src={thumbUrl}
                              alt={s.name}
                              digitsMode={settings.digitsMode}
                              isAudioOnly={s.id === 'nour-eldin-misallati'}
                              className="w-full aspect-video"
                            />
                          </button>

                          <div className="p-3 flex items-start justify-between gap-2 flex-1">
                            <button
                              type="button"
                              onClick={() => void openScholar(s)}
                              className="min-w-0 flex-1 text-start cursor-pointer space-y-0.5"
                            >
                              <h3 className="font-amiri text-lg font-bold text-[var(--ink)] truncate leading-snug">
                                {s.name}
                              </h3>
                              <p className="text-[11px] font-semibold text-[var(--gold)] truncate">
                                {s.seriesTitle}
                              </p>
                              <p className="text-[10.5px] font-semibold text-[var(--primary)] tabular-nums pt-0.5">
                                +{toArabicDigits(s.estimatedCount, settings.digitsMode)} حلقة
                                {s.badge ? ` · ${s.badge}` : ''}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(s.id, e)}
                              aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isFav
                                  ? 'text-[var(--danger)]'
                                  : 'text-[var(--ink-2)] hover:text-[var(--danger)]'
                              }`}
                            >
                              <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Deep Online Archive Results */}
                {onlineResults.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Globe2 className="w-4 h-4 text-[var(--gold)]" />
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                        نتائج البحث أون لاين
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {onlineResults.map((item) => (
                        <button
                          key={item.identifier}
                          type="button"
                          onClick={() => void openCustomCollection(item)}
                          className="group rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)]/60 text-start cursor-pointer transition-colors flex flex-col"
                        >
                          <VideoThumbnail
                            src={item.thumbnailUrl}
                            alt={item.title}
                            digitsMode={settings.digitsMode}
                            className="w-full aspect-video"
                          />
                          <div className="p-3 min-w-0">
                            <p className="text-sm font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[var(--ink-2)] truncate tabular-nums mt-0.5">
                              {item.creator || 'أرشيف إسلامي مرئي'}
                              {item.downloads > 0
                                ? ` · ${toArabicDigits(item.downloads, settings.digitsMode)} مشاهدة`
                                : ''}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ===================== Quality Picker & Download Sheet ===================== */}
      <Sheet
        open={Boolean(downloadTarget)}
        onClose={() => setDownloadTarget(null)}
        title="اختيار الدقة والتنزيل"
      >
        {downloadTarget && (
          <div className="space-y-4">
            <div className="space-y-0.5">
              <p className="font-amiri text-lg font-bold text-[var(--ink)] leading-snug">
                {downloadTarget.title}
              </p>
              <p className="text-xs text-[var(--ink-2)]">{downloadTarget.scholarName}</p>
            </div>

            <div className="rounded-xl bg-[var(--primary-tint)]/55 border border-[var(--primary)]/20 p-3 text-xs text-[var(--ink-2)] leading-relaxed">
              ملفات الصوت <strong className="text-[var(--ink)]">MP3</strong> والفيديو الخفيف (أقل من{' '}
              {toArabicDigits(60, settings.digitsMode)} م.ب) تُحفظ <strong className="text-[var(--primary)]">داخل التطبيق</strong> لتعمل بدون إنترنت. أما الجودات الكبيرة فتُنزَّل مباشرة إلى جهازك.
            </div>

            <div className="space-y-2">
              {downloadTarget.qualities.map((q) => {
                const isSaved = savedUrlSet.has(q.url);
                const isDl = Boolean(downloadingUrls[q.url]);
                const pct = downloadProgress[q.url] || 0;
                const isLarge =
                  q.kind === 'video' &&
                  typeof q.sizeBytes === 'number' &&
                  q.sizeBytes > MAX_IN_APP_VIDEO_BYTES;
                const sizeText = formatBytesArabic(q.sizeBytes);

                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={isDl}
                    onClick={() => void handleSelectDownloadQuality(downloadTarget, q)}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-start cursor-pointer transition-colors disabled:opacity-60 ${
                      isSaved
                        ? 'bg-[var(--primary-tint)]/60 border-[var(--primary)]/40'
                        : 'bg-[var(--surface)] border-[var(--line)] hover:border-[var(--gold)]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          q.kind === 'audio'
                            ? 'bg-[var(--gold)]/16 text-[var(--gold)]'
                            : 'bg-[var(--primary)]/12 text-[var(--primary)]'
                        }`}
                      >
                        {q.kind === 'audio' ? (
                          <Headphones className="w-4.5 h-4.5" />
                        ) : (
                          <Video className="w-4.5 h-4.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--ink)] truncate">{q.label}</p>
                        <p className="text-[11px] text-[var(--ink-2)] tabular-nums">
                          {sizeText || 'حجم غير محدد'}
                          {isSaved
                            ? ' · محفوظة داخل التطبيق (اضغط للحذف)'
                            : isLarge
                              ? ' · تنزيل مباشر إلى الجهاز'
                              : ' · حفظ داخل التطبيق بدون نت'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5 text-xs font-bold">
                      {isDl ? (
                        <span className="inline-flex items-center gap-1 text-[var(--primary)] tabular-nums">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {pct}%
                        </span>
                      ) : isSaved ? (
                        <CheckCircle2 className="w-5 h-5 text-[var(--primary)]" />
                      ) : isLarge ? (
                        <ExternalLink className="w-4.5 h-4.5 text-[var(--gold)]" />
                      ) : (
                        <Download className="w-4.5 h-4.5 text-[var(--primary)]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
};
