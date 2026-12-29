import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BellOff,
  Bookmark,
  BookmarkCheck,
  Clock,
  Flame,
  HardDrive,
  History,
  Home,
  Loader2,
  Menu,
  Moon,
  Play,
  RefreshCw,
  Search,
  Sun,
  Trash2,
  Tv,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { buildUniversalShareUrl } from '../utils/universalShare';
import {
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
  ISLAMIYAT_YT_CATEGORY_META,
  VERIFIED_CHANNEL_BY_ID,
  VERIFIED_YOUTUBE_CHANNELS,
  clearWatchHistory,
  discoverMoreIslamicVideos,
  fetchYouTubeIslamiyatFeed,
  formatArabicRelativeTime,
  formatArabicViews,
  formatSyncClockArabic,
  loadSubscribedChannelIds,
  loadWatchHistory,
  loadWatchLaterVideos,
  matchesChannelOrVideoQuery,
  pushWatchHistory,
  saveSubscribedChannelIds,
  saveWatchLaterVideos,
  searchYouTubeIslamiyatRemote,
  type IslamiyatYTCategory,
  type IslamiyatYTFeedTab,
  type WatchHistoryEntry,
  type YouTubeVideoItem,
} from '../services/islamiyatYouTube';
import {
  EXTERNAL_OFFLINE_UPDATED_EVENT,
  downloadExternalTrackInApp,
  loadSavedExternalTracks,
  removeExternalTrackInApp,
  resolveExternalPlayableUrl,
  type SavedExternalTrack,
} from '../services/externalAudioCache';
import { audioEngine } from '../engines/audioEngine';
import { triggerHaptic } from '../platform';
import {
  normalizeArabicForSearch,
  toArabicDigits,
} from '../utils/arabicNumbers';
import { Button, EmptyState } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';
import {
  IslamiyatArchiveView,
  IslamiyatDownloadSheet,
  IslamiyatWatchView,
  ScholarAvatar,
  VideoThumbnail,
} from '../features/islamiyat';

const MAX_IN_APP_VIDEO_BYTES = 60 * 1024 * 1024;
const AUTO_SYNC_INTERVAL_MS = 15 * 60 * 1000;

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

function isNewVideo(isoDate: string): boolean {
  const ms = Date.parse(isoDate || '');
  if (!Number.isFinite(ms)) return false;
  return Date.now() - ms < 24 * 60 * 60 * 1000;
}



export const IslamiyatPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const openShareSheet = useUiStore((s) => s.openShareSheet);
  const setMiniVideo = useUiStore((s) => s.setMiniVideo);
  const clearMiniVideo = useUiStore((s) => s.clearMiniVideo);
  const pendingExpandMiniVideo = useUiStore((s) => s.pendingExpandMiniVideo);
  const clearPendingExpandMiniVideo = useUiStore((s) => s.clearPendingExpandMiniVideo);
  const settings = useUserDataStore((s) => s.settings);
  const updateSettings = useUserDataStore((s) => s.updateSettings);

  const isDarkTheme = useMemo(() => {
    if (settings.theme === 'dark' || settings.theme === 'oled' || settings.theme === 'mihrab_night') {
      return true;
    }
    if (settings.theme === 'system' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  }, [settings.theme]);

  // =================== YouTube Clone Navigation & State ===================
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<IslamiyatYTFeedTab>('home');
  const [activeCategory, setActiveCategory] = useState<IslamiyatYTCategory>('all');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [ytVideos, setYtVideos] = useState<YouTubeVideoItem[]>([]);
  const [ytRemoteSearchResults, setYtRemoteSearchResults] = useState<YouTubeVideoItem[]>([]);
  const [ytLoading, setYtLoading] = useState(true);
  const [ytSyncing, setYtSyncing] = useState(false);
  const [ytOfflineFallback, setYtOfflineFallback] = useState(false);
  const [ytSource, setYtSource] = useState<'rss' | 'youtube-api' | 'cache' | 'snapshot'>('rss');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [subscribedIds, setSubscribedIds] = useState<string[]>(() => loadSubscribedChannelIds());
  const [watchLater, setWatchLater] = useState<YouTubeVideoItem[]>(() => loadWatchLaterVideos());
  const [history, setHistory] = useState<WatchHistoryEntry[]>(() => loadWatchHistory());

  const [activeYTWatch, setActiveYTWatch] = useState<YouTubeVideoItem | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);

  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const triedFallbackIdsRef = useRef<Set<string>>(new Set());
  const ytVideosRef = useRef<YouTubeVideoItem[]>([]);
  const refreshRoundRef = useRef(0);

  useEffect(() => {
    ytVideosRef.current = ytVideos;
  }, [ytVideos]);

  // Restore video from the floating mini player when user taps Expand
  useEffect(() => {
    if (!pendingExpandMiniVideo) return;
    const restored: YouTubeVideoItem = {
      videoId: pendingExpandMiniVideo.videoId,
      title: pendingExpandMiniVideo.title,
      author: pendingExpandMiniVideo.author,
      channelId: pendingExpandMiniVideo.channelId,
      thumbnailUrl: pendingExpandMiniVideo.thumbnailUrl,
      watchUrl: pendingExpandMiniVideo.watchUrl,
      publishedAt: pendingExpandMiniVideo.publishedAt || new Date().toISOString(),
      updatedAt: pendingExpandMiniVideo.updatedAt || pendingExpandMiniVideo.publishedAt || new Date().toISOString(),
      description: pendingExpandMiniVideo.description || '',
      views: pendingExpandMiniVideo.views || 0,
      isShort: Boolean(pendingExpandMiniVideo.isShort),
      category: (pendingExpandMiniVideo.category as IslamiyatYTCategory) || 'lessons',
      categories: ((pendingExpandMiniVideo.categories as IslamiyatYTCategory[]) || ['lessons']),
    };
    clearPendingExpandMiniVideo();
    audioEngine.pause();
    setActiveYTWatch(restored);
    setDescExpanded(false);
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [clearPendingExpandMiniVideo, pendingExpandMiniVideo]);

  const subscribedSet = useMemo(() => new Set(subscribedIds), [subscribedIds]);
  const watchLaterSet = useMemo(() => new Set(watchLater.map((v) => v.videoId)), [watchLater]);

  // =================== Archive Offline Sub-View State ===================
  const [archiveCategory, setArchiveCategory] = useState<IslamiyatCategory>('all');
  const [archiveFavorites, setArchiveFavorites] = useState<string[]>(() => loadFavoriteScholarIds());
  const [savedItems, setSavedItems] = useState<SavedExternalTrack[]>(() =>
    loadSavedExternalTracks('islamiyat')
  );
  const [downloadingUrls, setDownloadingUrls] = useState<Record<string, boolean>>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [selectedArchiveScholar, setSelectedArchiveScholar] = useState<IslamicScholar | null>(null);
  const [customCollection, setCustomCollection] = useState<OnlineScholarSearchResult | null>(null);
  const [episodes, setEpisodes] = useState<IslamicEpisode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);
  const [episodesFromCache, setEpisodesFromCache] = useState(false);
  const [onlineResults, setOnlineResults] = useState<OnlineScholarSearchResult[]>([]);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [downloadTarget, setDownloadTarget] = useState<IslamicEpisode | null>(null);
  const [playerEpisode, setPlayerEpisode] = useState<IslamicEpisode | null>(null);
  const [playerPlaylist, setPlayerPlaylist] = useState<IslamicEpisode[]>([]);
  const [playerQuality, setPlayerQuality] = useState<VideoQualityOption | null>(null);
  const [playerSrc, setPlayerSrc] = useState('');
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerOffline, setPlayerOffline] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(true);

  const activeObjectUrlRef = useRef<string | null>(null);
  const episodesRequestIdRef = useRef(0);
  const playerRequestIdRef = useRef(0);

  const savedUrlSet = useMemo(() => new Set(savedItems.map((t) => t.url)), [savedItems]);
  const archiveFavSet = useMemo(() => new Set(archiveFavorites), [archiveFavorites]);

  const scrollToTop = useCallback(() => {
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // =================== Sync YouTube RSS Feed + Live Discovery ===================
  const syncFeed = useCallback(
    async (force = false, silent = false) => {
      if (force) setYtSyncing(true);
      else if (!silent) setYtLoading(true);
      try {
        const res = await fetchYouTubeIslamiyatFeed({ force });
        let discovered: YouTubeVideoItem[] = [];
        if ((force && !silent) || res.videos.length === 0) {
          discovered = await discoverMoreIslamicVideos(refreshRoundRef.current++).catch((err) => {
            console.warn('[IslamiyatPage] discoverMoreIslamicVideos failed:', err);
            return [];
          });
        }

        const prev = ytVideosRef.current;
        const seen = new Set(prev.map((v) => v.videoId));
        const nextVideos = force && prev.length > 0 ? [...prev] : [...res.videos];
        if (force && prev.length > 0) {
          let addedCount = 0;
          for (const item of [...discovered, ...res.videos]) {
            if (seen.has(item.videoId)) continue;
            seen.add(item.videoId);
            nextVideos.unshift(item);
            addedCount += 1;
          }
          ytVideosRef.current = nextVideos;
          setYtVideos(nextVideos);
          setLastSyncedAt(nextVideos.length > 0 ? res.syncedAt || new Date().toISOString() : null);
          setYtSource(res.source);
          setYtOfflineFallback(Boolean(res.offlineFallback && discovered.length === 0));

          if (!silent) {
            if (addedCount > 0) {
              showToast(
                `تم البحث وإضافة ${toArabicDigits(addedCount, settings.digitsMode)} مقطع إسلامي جديد إلى القائمة`,
                'success'
              );
            } else if (res.offlineFallback) {
              showToast('تعذّر التحديث المباشر الآن، تم عرض آخر نسخة محفوظة.', 'warning');
            } else {
              showToast(
                `القائمة محدّثة بالكامل (${toArabicDigits(nextVideos.length, settings.digitsMode)} مقطع إسلامي)`,
                'success'
              );
            }
          }
        } else {
          const baseSeen = new Set(nextVideos.map((v) => v.videoId));
          let addedCount = 0;
          for (const item of discovered) {
            if (baseSeen.has(item.videoId)) continue;
            baseSeen.add(item.videoId);
            nextVideos.unshift(item);
            addedCount += 1;
          }
          ytVideosRef.current = nextVideos;
          setYtVideos(nextVideos);
          setLastSyncedAt(nextVideos.length > 0 ? res.syncedAt || new Date().toISOString() : null);
          setYtSource(res.source);
          setYtOfflineFallback(Boolean(res.offlineFallback && discovered.length === 0));
          if (force && !silent) {
            if (res.offlineFallback && nextVideos.length === 0) {
              showToast('تعذّر جلب التحديث المباشر الآن. تحقق من الاتصال ثم أعد المحاولة.', 'warning');
            } else if (addedCount > 0) {
              showToast(
                `تم تحديث وإضافة ${toArabicDigits(addedCount, settings.digitsMode)} مقطع إسلامي جديد`,
                'success'
              );
            } else {
              showToast(
                `تم تحديث ${toArabicDigits(nextVideos.length, settings.digitsMode)} مقطع إسلامي من ${toArabicDigits(res.totalChannels, settings.digitsMode)} قناة رسمية`,
                'success'
              );
            }
          }
        }
      } catch (err) {
        console.warn('[IslamiyatPage] syncFeed failed:', err);
        setYtOfflineFallback(true);
        if (!silent) {
          showToast('تعذّر تحديث المقاطع الآن. تحقق من الاتصال ثم أعد المحاولة.', 'warning');
        }
      } finally {
        setYtLoading(false);
        setYtSyncing(false);
      }
    },
    [settings.digitsMode, showToast]
  );

  useEffect(() => {
    void syncFeed(false, false);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncFeed(true, true);
      }
    }, AUTO_SYNC_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [syncFeed]);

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

  // =================== Actions: Subscribe, Watch Later, Share, Watch ===================
  const toggleSubscribe = useCallback(
    (channelId: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const channel = VERIFIED_CHANNEL_BY_ID.get(channelId);
      triggerHaptic('light', settings.hapticsEnabled);
      const exists = subscribedIds.includes(channelId);
      const next = exists
        ? subscribedIds.filter((id) => id !== channelId)
        : [channelId, ...subscribedIds];
      setSubscribedIds(next);
      saveSubscribedChannelIds(next);
      showToast(
        exists
          ? `تم إلغاء الاشتراك في ${channel?.name || 'القناة'}`
          : `تم الاشتراك في ${channel?.name || 'القناة'}`,
        exists ? 'info' : 'success'
      );
    },
    [settings.hapticsEnabled, showToast, subscribedIds]
  );

  const toggleWatchLater = useCallback(
    (video: YouTubeVideoItem, e?: React.MouseEvent) => {
      e?.stopPropagation();
      triggerHaptic('light', settings.hapticsEnabled);
      const exists = watchLater.some((v) => v.videoId === video.videoId);
      const next = exists
        ? watchLater.filter((v) => v.videoId !== video.videoId)
        : [video, ...watchLater];
      setWatchLater(next);
      saveWatchLaterVideos(next);
      showToast(
        exists ? 'تمت الإزالة من المشاهدة لاحقاً' : 'أُضيف إلى قائمة المشاهدة لاحقاً',
        exists ? 'info' : 'success'
      );
    },
    [settings.hapticsEnabled, showToast, watchLater]
  );

  const shareVideo = useCallback(
    (video: YouTubeVideoItem, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const url = buildUniversalShareUrl({
        type: 'video',
        videoId: video.videoId,
        title: video.title,
        author: video.author,
      });
      openShareSheet({
        title: video.title,
        message: `شاهد «${video.title}» للشيخ ${video.author} داخل منصة إسلاميات في تطبيق القارئ فريد حسين`,
        url,
        subtitle: 'مشاركة الحلقة عبر تطبيقاتك',
      });
    },
    [openShareSheet]
  );

  const openYouTubeWatch = useCallback(
    (video: YouTubeVideoItem) => {
      audioEngine.pause();
      clearMiniVideo();
      triggerHaptic('light', settings.hapticsEnabled);
      setActiveYTWatch(video);
      setDescExpanded(false);
      setHistory(pushWatchHistory(video));
      setMobileMenuOpen(false);
      scrollToTop();
    },
    [clearMiniVideo, scrollToTop, settings.hapticsEnabled]
  );

  const toggleDarkLight = () => {
    triggerHaptic('light', settings.hapticsEnabled);
    updateSettings({ theme: isDarkTheme ? 'light' : 'dark' });
  };

  const runSearch = useCallback(async () => {
    const q = searchQuery.trim();
    if (!q) return;
    if (activeTab === 'archive') {
      setOnlineSearching(true);
      try {
        const res = await searchArchiveIslamicVideos(q);
        setOnlineResults(res);
        if (res.length === 0) showToast('لم تُعثر على سلاسل إضافية في الأرشيف.', 'info');
      } catch (err) {
        console.warn('[IslamiyatPage] archive search failed:', err);
        showToast('تعذّر البحث في الأرشيف الآن. تحقق من الاتصال.', 'warning');
      } finally {
        setOnlineSearching(false);
      }
      return;
    }
    setActiveYTWatch(null);
    setOnlineSearching(true);
    try {
      const remote = await searchYouTubeIslamiyatRemote(q);
      setYtRemoteSearchResults(remote);
      if (remote.length > 0) {
        setYtVideos((prev) => {
          const seen = new Set(prev.map((v) => v.videoId));
          const merged = [...prev];
          for (const r of remote) {
            if (!seen.has(r.videoId)) merged.push(r);
          }
          return merged;
        });
      }
    } catch (err) {
      console.warn('[IslamiyatPage] remote video search failed:', err);
      showToast('تعذّر البحث المباشر الآن. تحقق من الاتصال.', 'warning');
    } finally {
      setOnlineSearching(false);
    }
  }, [activeTab, searchQuery, showToast]);

  // =================== Filtered YouTube Feed ===================
  const baseYouTubePool = useMemo(() => {
    if (ytRemoteSearchResults.length > 0 && searchQuery.trim().length >= 2) {
      const seen = new Set<string>();
      const out: YouTubeVideoItem[] = [];
      for (const v of [...ytRemoteSearchResults, ...ytVideos]) {
        if (seen.has(v.videoId)) continue;
        seen.add(v.videoId);
        out.push(v);
      }
      return out;
    }
    if (activeTab === 'subscriptions') {
      return ytVideos.filter((v) => subscribedSet.has(v.channelId));
    }
    if (activeTab === 'watchLater') {
      return watchLater;
    }
    if (activeTab === 'history') {
      return history.map((h) => h.video);
    }
    if (activeTab === 'shorts') {
      return ytVideos.filter((v) => v.isShort || v.categories.includes('shorts'));
    }
    return ytVideos;
  }, [activeTab, history, searchQuery, subscribedSet, watchLater, ytRemoteSearchResults, ytVideos]);

  const displayedVideos = useMemo(() => {
    let list = baseYouTubePool;
    if (selectedChannelId) {
      list = ytVideos.filter((v) => v.channelId === selectedChannelId);
    } else if (activeTab === 'home' && activeCategory !== 'all') {
      if (activeCategory === 'shorts') {
        list = list.filter((v) => v.isShort || v.categories.includes('shorts'));
      } else {
        list = list.filter(
          (v) => v.category === activeCategory || v.categories.includes(activeCategory)
        );
      }
    }
    const q = searchQuery.trim();
    if (q) {
      list = list.filter((v) => matchesChannelOrVideoQuery(v, q));
    }
    return list;
  }, [activeCategory, activeTab, baseYouTubePool, searchQuery, selectedChannelId, ytVideos]);

  const suggestedYTVideos = useMemo(() => {
    if (!activeYTWatch) return [];
    const sameChannel = ytVideos.filter(
      (v) => v.videoId !== activeYTWatch.videoId && v.channelId === activeYTWatch.channelId
    );
    const sameCategory = ytVideos.filter(
      (v) =>
        v.videoId !== activeYTWatch.videoId &&
        v.channelId !== activeYTWatch.channelId &&
        v.category === activeYTWatch.category
    );
    const others = ytVideos.filter(
      (v) =>
        v.videoId !== activeYTWatch.videoId &&
        v.channelId !== activeYTWatch.channelId &&
        v.category !== activeYTWatch.category
    );
    return [...sameChannel, ...sameCategory, ...others].slice(0, 24);
  }, [activeYTWatch, ytVideos]);

  const selectedChannel = selectedChannelId
    ? VERIFIED_CHANNEL_BY_ID.get(selectedChannelId) || null
    : null;

  const isShortsView =
    !activeYTWatch && !selectedChannelId && (activeTab === 'shorts' || (activeTab === 'home' && activeCategory === 'shorts'));

  // =================== Archive Offline Helpers ===================
  const filteredArchiveScholars = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    return SCHOLARS_CATALOG.filter((s) => {
      if (archiveCategory === 'favorites' && !archiveFavSet.has(s.id)) return false;
      if (
        archiveCategory !== 'all' &&
        archiveCategory !== 'favorites' &&
        archiveCategory !== 'offline' &&
        s.category !== archiveCategory
      ) {
        return false;
      }
      if (!norm) return true;
      return (
        normalizeArabicForSearch(s.name).includes(norm) ||
        normalizeArabicForSearch(s.seriesTitle).includes(norm) ||
        normalizeArabicForSearch(s.description).includes(norm)
      );
    });
  }, [archiveCategory, archiveFavSet, searchQuery]);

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

  const openArchiveScholar = useCallback(
    async (scholar: IslamicScholar, force = false) => {
      const reqId = ++episodesRequestIdRef.current;
      setSelectedArchiveScholar(scholar);
      setCustomCollection(null);
      setEpisodes([]);
      setEpisodesError(null);
      setEpisodesLoading(true);
      try {
        const res = await fetchScholarEpisodes(scholar, { force });
        if (reqId !== episodesRequestIdRef.current) return;
        setEpisodes(res.episodes);
        setEpisodesFromCache(res.fromCache);
      } catch (err) {
        console.warn('[IslamiyatPage] fetchScholarEpisodes failed:', err);
        if (reqId !== episodesRequestIdRef.current) return;
        setEpisodesError('تعذّر جلب الحلقات الآن. تحقق من الاتصال ثم أعد المحاولة.');
      } finally {
        if (reqId === episodesRequestIdRef.current) setEpisodesLoading(false);
      }
    },
    []
  );

  const openCustomCollection = useCallback(async (item: OnlineScholarSearchResult) => {
    const reqId = ++episodesRequestIdRef.current;
    setSelectedArchiveScholar(null);
    setCustomCollection(item);
    setEpisodes([]);
    setEpisodesError(null);
    setEpisodesLoading(true);
    try {
      const list = await fetchCustomVideoCollection(item.identifier, item.title, item.creator);
      if (reqId !== episodesRequestIdRef.current) return;
      if (list.length === 0) setEpisodesError('لم تُعثر على ملفات قابلة للتشغيل في هذه السلسلة.');
      else {
        setEpisodes(list);
        setEpisodesFromCache(false);
      }
    } catch (err) {
      console.warn('[IslamiyatPage] fetchCustomVideoCollection failed:', err);
      if (reqId !== episodesRequestIdRef.current) return;
      setEpisodesError('تعذّر فتح هذه السلسلة الآن.');
    } finally {
      if (reqId === episodesRequestIdRef.current) setEpisodesLoading(false);
    }
  }, []);

  const loadQualitySource = useCallback(
    async (quality: VideoQualityOption, isAutoFallback = false) => {
      const reqId = ++playerRequestIdRef.current;
      if (!isAutoFallback) triedFallbackIdsRef.current = new Set([quality.id]);
      else triedFallbackIdsRef.current.add(quality.id);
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
        if (resolved.startsWith('blob:')) activeObjectUrlRef.current = resolved;
        setPlayerOffline(resolved !== quality.url);
        setPlayerSrc(resolved);
      } catch (err) {
        console.warn('[IslamiyatPage] resolveExternalPlayableUrl failed:', err);
        if (reqId !== playerRequestIdRef.current) return;
        setPlayerOffline(false);
        setPlayerSrc(quality.url);
      } finally {
        if (reqId === playerRequestIdRef.current) setPlayerLoading(false);
      }
    },
    [revokeActiveBlob]
  );

  const openArchivePlayer = useCallback(
    async (episode: IslamicEpisode, playlistContext?: IslamicEpisode[], preferredQuality?: VideoQualityOption) => {
      if (episode.qualities.length === 0) return;
      audioEngine.pause();
      setPlayerEpisode(episode);
      setPlayerError(null);
      if (playlistContext?.length) setPlayerPlaylist(playlistContext);
      const cachedMatch = episode.qualities.find((q) => savedUrlSet.has(q.url));
      const chosen = preferredQuality || cachedMatch || getDefaultQuality(episode);
      scrollToTop();
      if (chosen.kind === 'audio') {
        setPlayerQuality(chosen);
        setPlayerLoading(false);
        setPlayerOffline(savedUrlSet.has(chosen.url));
        setPlayerSrc(chosen.url);
        try {
          const { externalAudioEngine } = await import('../engines');
          const list = (playlistContext?.length ? playlistContext : playerPlaylist)
            .map((ep) => {
              const q = ep.qualities.find((item) => item.kind === 'audio');
              if (!q) return null;
              return {
                id: ep.id,
                kind: 'archive' as const,
                title: ep.title,
                artist: ep.scholarName,
                subtitle: 'أرشيف إسلاميات',
                url: q.url,
                sourceRoute: '/islamiyat',
                durationHintSec: ep.durationSec,
              };
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x));
          await externalAudioEngine.playTrack(
            {
              id: episode.id,
              kind: 'archive',
              title: episode.title,
              artist: episode.scholarName,
              subtitle: 'أرشيف إسلاميات',
              url: chosen.url,
              sourceRoute: '/islamiyat',
              durationHintSec: episode.durationSec,
            },
            list,
            {
              onError: (msg) => {
                showToast(msg || 'تعذّر تشغيل هذا المقطع الصوتي.', 'warning');
              },
            }
          );
        } catch (err) {
          console.warn('[IslamiyatPage] failed to play archive audio:', err);
          showToast('تعذّر تشغيل هذا المقطع الصوتي حاليًا.', 'warning');
        }
        return;
      }
      await loadQualitySource(chosen);
    },
    [loadQualitySource, playerPlaylist, savedUrlSet, scrollToTop, showToast]
  );

  const handleArchiveMediaError = useCallback(() => {
    if (!playerEpisode || !playerQuality) return;
    const fallbackCandidate = playerEpisode.qualities.find(
      (q) => q.id !== playerQuality.id && !triedFallbackIdsRef.current.has(q.id)
    );
    if (fallbackCandidate) {
      showToast(`جارٍ التبديل تلقائياً إلى دقة ${fallbackCandidate.shortLabel}...`, 'info');
      void loadQualitySource(fallbackCandidate, true);
      return;
    }
    setPlayerError('تعذّر تشغيل هذا الفيديو حالياً. جرّب التنزيل المباشر أو إعادة المحاولة.');
  }, [loadQualitySource, playerEpisode, playerQuality, showToast]);

  const stepArchiveEpisode = useCallback(
    (direction: 1 | -1) => {
      if (!playerEpisode || playerPlaylist.length === 0) return;
      const idx = playerPlaylist.findIndex((e) => e.id === playerEpisode.id);
      const nextIdx = idx + direction;
      if (idx >= 0 && nextIdx >= 0 && nextIdx < playerPlaylist.length) {
        void openArchivePlayer(playerPlaylist[nextIdx], playerPlaylist);
      }
    },
    [openArchivePlayer, playerEpisode, playerPlaylist]
  );

  const handleSelectDownloadQuality = useCallback(
    async (episode: IslamicEpisode, quality: VideoQualityOption) => {
      if (downloadingUrls[quality.url]) return;
      if (savedUrlSet.has(quality.url)) {
        try {
          await removeExternalTrackInApp(quality.url);
          showToast('تم حذف النسخة من التنزيلات داخل التطبيق', 'info');
        } catch (err) {
          console.warn('[IslamiyatPage] removeExternalTrackInApp failed:', err);
          showToast('تعذّر حذف النسخة المحفوظة الآن.', 'danger');
        }
        return;
      }
      if (
        quality.kind === 'video' &&
        typeof quality.sizeBytes === 'number' &&
        quality.sizeBytes > MAX_IN_APP_VIDEO_BYTES
      ) {
        triggerDirectDeviceDownload(quality.url, quality.fileName);
        setDownloadTarget(null);
        showToast(`جارٍ تنزيل (${quality.shortLabel}) مباشرة إلى جهازك.`, 'info');
        return;
      }
      setDownloadingUrls((prev) => ({ ...prev, [quality.url]: true }));
      setDownloadProgress((prev) => ({ ...prev, [quality.url]: 5 }));
      let ok = false;
      try {
        ok = await downloadExternalTrackInApp(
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
      } catch (err) {
        console.warn('[IslamiyatPage] downloadExternalTrackInApp failed:', err);
        ok = false;
      } finally {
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
      }
      if (ok) {
        showToast(`تم حفظ «${episode.title}» داخل التطبيق بدون نت`, 'success');
      } else {
        showToast('تعذّر الحفظ داخل التطبيق — جرّب التنزيل المباشر.', 'danger');
      }
    },
    [downloadingUrls, savedUrlSet, showToast]
  );

  const toggleArchiveFavorite = (scholarId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const exists = archiveFavorites.includes(scholarId);
    const next = exists
      ? archiveFavorites.filter((id) => id !== scholarId)
      : [scholarId, ...archiveFavorites];
    setArchiveFavorites(next);
    saveFavoriteScholarIds(next);
  };

  const selectTab = (tab: IslamiyatYTFeedTab) => {
    setActiveTab(tab);
    setSelectedChannelId(null);
    setActiveYTWatch(null);
    setPlayerEpisode(null);
    setMobileMenuOpen(false);
    if (tab !== 'archive') {
      setSelectedArchiveScholar(null);
      setCustomCollection(null);
    }
    scrollToTop();
  };

  const selectChannel = (channelId: string) => {
    setActiveTab('home');
    setSelectedChannelId(channelId);
    setActiveYTWatch(null);
    setPlayerEpisode(null);
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navItems: Array<{
    id: IslamiyatYTFeedTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'الرئيسية', icon: <Home className="w-5 h-5" /> },
    { id: 'shorts', label: 'مقاطع قصيرة', icon: <Flame className="w-5 h-5" /> },
    {
      id: 'subscriptions',
      label: 'الاشتراكات',
      icon: <Users className="w-5 h-5" />,
      badge: subscribedIds.length,
    },
    { id: 'history', label: 'السجل', icon: <History className="w-5 h-5" /> },
    {
      id: 'watchLater',
      label: 'المشاهدة لاحقاً',
      icon: <Clock className="w-5 h-5" />,
      badge: watchLater.length || undefined,
    },
    {
      id: 'archive',
      label: 'أرشيف بدون نت',
      icon: <HardDrive className="w-5 h-5" />,
      badge: savedItems.length || undefined,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col gap-1 p-2.5 h-full overflow-y-auto">
      <div className="space-y-0.5 pb-2 border-b border-[var(--line)]">
        {navItems.map((item) => {
          const active = activeTab === item.id && !selectedChannelId && !activeYTWatch;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-semibold cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--primary-tint)] text-[var(--primary)] font-semibold'
                  : 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="flex-1 text-start truncate">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 ? (
                <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--ink-2)] tabular-nums">
                  {toArabicDigits(item.badge, settings.digitsMode)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="pt-2 space-y-1">
        <p className="px-3 py-1 text-xs font-semibold text-[var(--ink-2)]">
          أشهر المشايخ والقنوات المعتمدة
        </p>
        {VERIFIED_YOUTUBE_CHANNELS.map((ch) => {
          const isSub = subscribedSet.has(ch.id);
          const active = selectedChannelId === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => selectChannel(ch.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--primary-tint)] text-[var(--primary)] font-semibold'
                  : 'text-[var(--ink)] hover:bg-[var(--surface-2)] font-medium'
              }`}
            >
              <ScholarAvatar channel={ch} size="sm" />
              <span className="flex-1 text-start truncate">{ch.name}</span>
              {isSub ? (
                <span
                  className="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0"
                  title="مشترك"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderYouTubeVideoCard = (video: YouTubeVideoItem, compact = false) => {
    const channel = VERIFIED_CHANNEL_BY_ID.get(video.channelId);
    const inWatchLater = watchLaterSet.has(video.videoId);
    const fresh = isNewVideo(video.publishedAt);

    return (
      <article
        key={video.videoId}
        className={`group flex flex-col ${
          compact ? 'rounded-md overflow-hidden' : 'rounded-lg'
        } transition-colors`}
      >
        <button
          type="button"
          onClick={() => openYouTubeWatch(video)}
          className="text-start cursor-pointer relative"
        >
          <VideoThumbnail
            src={video.thumbnailUrl}
            alt={video.title}
            durationSec={video.durationSec}
            digitsMode={settings.digitsMode}
            isShort={video.isShort}
            isNew={fresh}
            className="w-full aspect-video rounded-md border border-[var(--line)]/60"
          />
        </button>

        <div className="flex items-start gap-2.5 pt-2.5 px-0.5">
          <button
            type="button"
            onClick={() => selectChannel(video.channelId)}
            title={channel?.name || video.author}
            className="cursor-pointer shrink-0 mt-0.5"
          >
            <ScholarAvatar channel={channel} name={video.author} size="md" />
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <button
              type="button"
              onClick={() => openYouTubeWatch(video)}
              className="text-start cursor-pointer w-full"
            >
              <h3 className="text-[14px] font-semibold text-[var(--ink)] line-clamp-2 leading-snug group-hover:text-[var(--primary)] transition-colors">
                {video.title}
              </h3>
            </button>

            <button
              type="button"
              onClick={() => selectChannel(video.channelId)}
              className="flex items-center gap-1 text-[12px] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer max-w-full"
            >
              <span className="truncate">{channel?.name || video.author}</span>
              <BadgeCheck className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
            </button>

            <p className="text-xs text-[var(--ink-2)] tabular-nums truncate">
              {formatArabicViews(video.views, settings.digitsMode)} ·{' '}
              {formatArabicRelativeTime(video.publishedAt, settings.digitsMode)}
            </p>
          </div>

          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => toggleWatchLater(video, e)}
              aria-label={inWatchLater ? 'إزالة من المشاهدة لاحقاً' : 'حفظ للمشاهدة لاحقاً'}
              title={inWatchLater ? 'في المشاهدة لاحقاً' : 'المشاهدة لاحقاً'}
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                inWatchLater
                  ? 'text-[var(--primary)] bg-[var(--primary-tint)]'
                  : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
              }`}
            >
              {inWatchLater ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      ref={topAnchorRef}
      dir="rtl"
      className="min-h-dvh flex flex-col bg-[var(--canvas)] text-[var(--ink)] pb-10"
    >
      {/* ===================== Sticky YouTube-Style Top Header ===================== */}
      <header className="sticky top-0 z-30 bg-[var(--glass)] border-b border-[var(--line-strong)]">
        <div className="h-16 px-3 sm:px-4 flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setSidebarOpen((v) => !v);
                } else {
                  setMobileMenuOpen(true);
                }
              }}
              aria-label="القائمة الجانبية"
              className="w-10 h-10 rounded-full hover:bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className="w-9 h-9 rounded-full hover:bg-[var(--surface-2)] text-[var(--ink-2)] flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                selectTab('home');
                setActiveCategory('all');
                setSearchQuery('');
                setYtRemoteSearchResults([]);
              }}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <span
                aria-hidden="true"
                className="relative w-9 h-9 rounded-md bg-gradient-to-br from-[var(--primary)] via-[var(--sanctuary-surface)] to-[var(--primary-deep)] border border-[color-mix(in_srgb,var(--gold)_62%,transparent)] text-[var(--gold-soft)] flex items-center justify-center shadow-[0_6px_16px_-6px_rgba(6,36,28,0.55)] group-hover:scale-105 transition-transform"
              >
                <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7">
                  <rect
                    x="8"
                    y="8"
                    width="20"
                    height="20"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeOpacity="0.65"
                  />
                  <rect
                    x="8"
                    y="8"
                    width="20"
                    height="20"
                    rx="2"
                    transform="rotate(45 18 18)"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeOpacity="0.65"
                  />
                  <path
                    d="M15.2 12.8 L22.8 18 L15.2 23.2 Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="font-amiri text-xl font-bold text-[var(--ink)] hidden sm:inline leading-none">
                إسلاميات
              </span>
            </button>
          </div>

          {/* Smart Instant Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch();
            }}
            className="flex-1 max-w-2xl mx-auto flex items-center"
          >
            <div className="flex w-full items-center rounded-full border border-[var(--line)] bg-[var(--canvas)] focus-within:border-[var(--primary)] overflow-hidden transition-colors">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setYtRemoteSearchResults([]);
                    setOnlineResults([]);
                  }
                }}
                placeholder="ابحث في إسلاميات..."
                aria-label="بحث في منصة إسلاميات"
                className="flex-1 h-10 px-4 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)] focus:outline-none min-w-0"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setYtRemoteSearchResults([]);
                    setOnlineResults([]);
                  }}
                  aria-label="مسح البحث"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
              <button
                type="submit"
                disabled={onlineSearching}
                aria-label="بحث"
                className="h-10 px-4 bg-[var(--surface-2)] border-s border-[var(--line)] text-[var(--ink)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer shrink-0"
              >
                {onlineSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>

          {/* Refresh / Sync + Dark/Light */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void syncFeed(true, false)}
              disabled={ytSyncing || ytLoading}
              aria-label="تحديث المقاطع"
              title={
                lastSyncedAt
                  ? `آخر تحديث: ${formatSyncClockArabic(lastSyncedAt)}`
                  : 'تحديث المكتبة المرئية'
              }
              className="h-9 px-2.5 sm:px-3 rounded-full bg-[var(--primary-tint)] border border-[var(--primary)]/30 text-[var(--primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ytSyncing || ytLoading ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">تحديث</span>
              {lastSyncedAt ? (
                <span className="hidden xl:inline text-xs opacity-80 tabular-nums">
                  {formatSyncClockArabic(lastSyncedAt)}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={toggleDarkLight}
              aria-label={isDarkTheme ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
            >
              {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Quick Tab Strip */}
        <div className="lg:hidden flex items-center gap-1.5 px-3 pb-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = activeTab === item.id && !selectedChannelId && !activeYTWatch;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer border ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                {item.label}
                {item.badge !== undefined && item.badge > 0 ? (
                  <span className="opacity-75 tabular-nums">
                    ({toArabicDigits(item.badge, settings.digitsMode)})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {/* ===================== Mobile Slide-In Sidebar ===================== */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--surface)] border-e border-[var(--line-strong)] h-full shadow-2xl flex flex-col">
            <div className="h-14 px-4 border-b border-[var(--line)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-5 rounded-md bg-[var(--nav-active-bg-mid)] border border-[var(--nav-active-border)] text-[var(--gold-soft)] flex items-center justify-center">
                  <Play className="w-3 h-3 fill-current ms-0.5" />
                </span>
                <span className="font-amiri text-lg font-semibold">إسلاميات</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-8 h-8 rounded-full hover:bg-[var(--surface-2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarContent}</div>
          </aside>
        </div>
      ) : null}

      {/* ===================== Main YouTube Layout (Sidebar + Content) ===================== */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:block shrink-0 border-e border-[var(--line)] bg-[var(--surface)] sticky top-16 h-[calc(100dvh-4rem)] transition-all duration-200 overflow-hidden ${
            sidebarOpen ? 'w-60' : 'w-[72px]'
          }`}
        >
          {sidebarOpen ? (
            sidebarContent
          ) : (
            <div className="flex flex-col items-center gap-1.5 py-3 px-1">
              {navItems.map((item) => {
                const active = activeTab === item.id && !selectedChannelId && !activeYTWatch;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`w-14 py-2.5 rounded-md flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[var(--primary-tint)] text-[var(--primary)]'
                        : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate max-w-full px-0.5">{item.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 px-3 sm:px-5 py-4 space-y-4">
          {/* ===================== 1. YouTube Watch Page ===================== */}
          {activeYTWatch ? (
            <IslamiyatWatchView
              video={activeYTWatch}
              suggestedVideos={suggestedYTVideos}
              digitsMode={settings.digitsMode}
              subscribedSet={subscribedSet}
              watchLaterSet={watchLaterSet}
              descExpanded={descExpanded}
              onToggleDesc={() => setDescExpanded((v) => !v)}
              onBack={() => setActiveYTWatch(null)}
              onSelectChannel={selectChannel}
              onToggleSubscribe={toggleSubscribe}
              onToggleWatchLater={toggleWatchLater}
              onShare={shareVideo}
              onMinimize={(v) => {
                setMiniVideo({
                  videoId: v.videoId,
                  title: v.title,
                  author: v.author,
                  channelId: v.channelId,
                  thumbnailUrl: v.thumbnailUrl,
                  watchUrl: v.watchUrl,
                  publishedAt: v.publishedAt,
                  description: v.description,
                  views: v.views,
                  isShort: v.isShort,
                  category: v.category,
                  categories: v.categories,
                  updatedAt: v.updatedAt,
                });
                setActiveYTWatch(null);
              }}
              onSelectVideo={openYouTubeWatch}
            />
          ) : activeTab === 'archive' ? (
            <IslamiyatArchiveView
              digitsMode={settings.digitsMode}
              archiveCategory={archiveCategory}
              onSelectCategory={setArchiveCategory}
              savedItemsCount={savedItems.length}
              savedAsEpisodes={savedAsEpisodes}
              savedUrlSet={savedUrlSet}
              archiveFavSet={archiveFavSet}
              filteredScholars={filteredArchiveScholars}
              onlineResults={onlineResults}
              selectedScholar={selectedArchiveScholar}
              customCollection={customCollection}
              episodes={episodes}
              episodesLoading={episodesLoading}
              episodesError={episodesError}
              episodesFromCache={episodesFromCache}
              playerEpisode={playerEpisode}
              playerQuality={playerQuality}
              playerSrc={playerSrc}
              playerLoading={playerLoading}
              playerOffline={playerOffline}
              playerError={playerError}
              autoPlayNext={autoPlayNext}
              onToggleAutoPlayNext={() => setAutoPlayNext((v) => !v)}
              onBackToArchive={() => {
                setPlayerEpisode(null);
                setSelectedArchiveScholar(null);
                setCustomCollection(null);
              }}
              onRetrySource={(q) => void loadQualitySource(q)}
              onMediaError={handleArchiveMediaError}
              onStepEpisode={stepArchiveEpisode}
              onOpenDownloadTarget={setDownloadTarget}
              onOpenScholar={(s, force) => void openArchiveScholar(s, force)}
              onOpenCustomCollection={(item) => void openCustomCollection(item)}
              onOpenEpisode={(ep, ctx, pref) => void openArchivePlayer(ep, ctx, pref)}
              onRemoveSaved={(url) => {
                void removeExternalTrackInApp(url)
                  .then(() => {
                    showToast('تم الحذف من التنزيلات', 'info');
                  })
                  .catch((err) => {
                    console.warn('[IslamiyatPage] onRemoveSaved failed:', err);
                    showToast('تعذّر حذف الملف المحفوظ الآن.', 'danger');
                  });
              }}
              onToggleFavorite={toggleArchiveFavorite}
            />
          ) : (
            /* ===================== 3. Main YouTube Feed / Channel / Shorts / Subscriptions ===================== */
            <div className="space-y-4">
              {/* Channel Banner when browsing a specific scholar */}
              {selectedChannel ? (
                <div className="rounded-lg bg-[var(--surface)] border border-[var(--line)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ScholarAvatar channel={selectedChannel} size="lg" />
                    <div className="min-w-0 space-y-0.5">
                      <h1 className="text-xl sm:text-2xl font-semibold text-[var(--ink)] flex items-center gap-1.5 truncate">
                        <span className="truncate">{selectedChannel.name}</span>
                        <BadgeCheck className="w-5 h-5 text-[var(--primary)] shrink-0" />
                      </h1>
                      <p className="text-xs text-[var(--ink-2)] truncate">
                        {selectedChannel.handle} · {selectedChannel.origin} · {selectedChannel.specialty}
                      </p>
                      <p className="text-xs font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(displayedVideos.length, settings.digitsMode)} مقطع محدّث تلقائياً من القناة الرسمية
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => toggleSubscribe(selectedChannel.id, e)}
                      className={`h-10 px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-all ${
                        subscribedSet.has(selectedChannel.id)
                          ? 'bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--line)]'
                          : 'bg-[var(--primary)] text-[var(--on-primary)]'
                      }`}
                    >
                      {subscribedSet.has(selectedChannel.id) ? (
                        <>
                          <BellOff className="w-4 h-4" />
                          مشترك
                        </>
                      ) : (
                        <>
                          <Bell className="w-4 h-4" />
                          اشتراك
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedChannelId(null)}
                      className="h-10 px-4 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold cursor-pointer"
                    >
                      الكل
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Horizontal Category Pills Bar (YouTube Style) */}
              {!selectedChannel && activeTab === 'home' ? (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {ISLAMIYAT_YT_CATEGORY_META.map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors border ${
                          active
                            ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                            : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--primary)]/50'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {/* Feed Header Row for Special Tabs */}
              {!selectedChannel && activeTab !== 'home' ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl font-semibold text-[var(--ink)] flex items-center gap-2">
                      {activeTab === 'shorts' ? (
                        <>
                          <Flame className="w-5 h-5 text-[var(--gold)]" />
                          مقاطع قصيرة مختارة
                        </>
                      ) : activeTab === 'subscriptions' ? (
                        <>
                          <Users className="w-5 h-5 text-[var(--primary)]" />
                          الاشتراكات ({toArabicDigits(subscribedIds.length, settings.digitsMode)} قناة)
                        </>
                      ) : activeTab === 'watchLater' ? (
                        <>
                          <Clock className="w-5 h-5 text-[var(--primary)]" />
                          المشاهدة لاحقاً ({toArabicDigits(watchLater.length, settings.digitsMode)})
                        </>
                      ) : (
                        <>
                          <History className="w-5 h-5 text-[var(--primary)]" />
                          سجل المشاهدة ({toArabicDigits(history.length, settings.digitsMode)})
                        </>
                      )}
                    </h1>
                  </div>
                  {activeTab === 'history' && history.length > 0 ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => {
                        clearWatchHistory();
                        setHistory([]);
                        showToast('تم مسح سجل المشاهدة', 'info');
                      }}
                    >
                      مسح السجل
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {/* Quick Subscribed Scholars Strip inside Subscriptions tab */}
              {activeTab === 'subscriptions' && !selectedChannel ? (
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
                  {VERIFIED_YOUTUBE_CHANNELS.map((ch) => {
                    const isSub = subscribedSet.has(ch.id);
                    return (
                      <div
                        key={ch.id}
                        className="flex flex-col items-center gap-1.5 shrink-0 w-24 p-2 rounded-lg bg-[var(--surface)] border border-[var(--line)]"
                      >
                        <button type="button" onClick={() => selectChannel(ch.id)} className="cursor-pointer">
                          <ScholarAvatar channel={ch} size="md" />
                        </button>
                        <span className="text-xs font-semibold text-[var(--ink)] truncate w-full text-center">
                          {ch.name.replace('الشيخ ', '').replace('د. ', '')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSubscribe(ch.id, e)}
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full cursor-pointer ${
                            isSub
                              ? 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                              : 'bg-[var(--primary)] text-[var(--on-primary)]'
                          }`}
                        >
                          {isSub ? 'مشترك' : 'اشتراك'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Subtle Sync Info Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)] px-0.5">
                <span className="tabular-nums">
                  محتوى إسلامي رسمي · {toArabicDigits(VERIFIED_YOUTUBE_CHANNELS.length, settings.digitsMode)} قناة معتمدة ·{' '}
                  {ytSource === 'cache'
                    ? 'نسخة محفوظة'
                    : ytSource === 'snapshot'
                      ? 'مكتبة مضمّنة محدّثة'
                      : 'بثّ مباشر محدّث'}
                </span>
                {lastSyncedAt && ytVideos.length > 0 ? (
                  <span className="tabular-nums">
                    آخر مزامنة: {formatSyncClockArabic(lastSyncedAt)}
                  </span>
                ) : null}
              </div>

              {ytOfflineFallback && ytVideos.length === 0 ? (
                <EmptyState
                  icon={<WifiOff className="w-6 h-6" />}
                  title="تعذّر تحديث المقاطع الآن"
                  description="تأكد من الاتصال بالإنترنت واضغط «تحديث»، أو افتح قسم «أرشيف بدون نت» للتشغيل المحلي."
                  actionLabel="فتح أرشيف بدون نت"
                  onAction={() => selectTab('archive')}
                />
              ) : ytLoading && ytVideos.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div key={idx} className="space-y-2.5 animate-pulse">
                      <div className="w-full aspect-video rounded-md bg-[var(--surface-2)]" />
                      <div className="flex gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[var(--surface-2)] shrink-0" />
                        <div className="flex-1 space-y-2 pt-1">
                          <div className="h-3.5 rounded bg-[var(--surface-2)] w-11/12" />
                          <div className="h-3 rounded bg-[var(--surface-2)] w-2/3" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayedVideos.length === 0 ? (
                <EmptyState
                  icon={<Tv className="w-6 h-6" />}
                  title="لا توجد مقاطع مطابقة حالياً"
                  description={
                    activeTab === 'subscriptions'
                      ? 'اشترك في قنوات المشايخ من الأعلى لتظهر أحدث خطبهم ودروسهم هنا تلقائياً.'
                      : 'جرّب تغيير التصنيف أو البحث باسم شيخ مثل «زين خير الله» أو «عثمان الخميس».'
                  }
                  actionLabel="عرض جميع المقاطع"
                  onAction={() => {
                    setActiveTab('home');
                    setActiveCategory('all');
                    setSelectedChannelId(null);
                    setSearchQuery('');
                    setYtRemoteSearchResults([]);
                  }}
                />
              ) : isShortsView ? (
                /* Shorts 9:16 Vertical Grid */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
                  {displayedVideos.map((v) => {
                    const ch = VERIFIED_CHANNEL_BY_ID.get(v.channelId);
                    return (
                      <button
                        key={v.videoId}
                        type="button"
                        onClick={() => openYouTubeWatch(v)}
                        className="group text-start cursor-pointer space-y-2"
                      >
                        <div className="relative aspect-[9/16] rounded-lg overflow-hidden bg-black border border-[var(--line)]">
                          <img
                            src={v.thumbnailUrl}
                            alt={v.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-10 text-white">
                            <p className="text-xs font-semibold line-clamp-2 leading-snug">{v.title}</p>
                            <p className="text-xs opacity-80 truncate mt-0.5">
                              {ch?.name || v.author}
                            </p>
                          </div>
                          <span className="absolute top-2 start-2 px-1.5 py-0.5 rounded bg-[var(--primary-deep)] border border-[color-mix(in_srgb,var(--gold)_48%,transparent)] text-[var(--gold-soft)] text-xs font-semibold">
                            مقطع قصير
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Standard Responsive YouTube Video Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
                  {displayedVideos.map((video) => renderYouTubeVideoCard(video))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ===================== Archive Download Quality Sheet ===================== */}
      <IslamiyatDownloadSheet
        target={downloadTarget}
        savedUrlSet={savedUrlSet}
        downloadingUrls={downloadingUrls}
        downloadProgress={downloadProgress}
        onClose={() => setDownloadTarget(null)}
        onSelectQuality={(ep, q) => void handleSelectDownloadQuality(ep, q)}
      />
    </div>
  );
};
