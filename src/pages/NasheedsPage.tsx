import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Flame,
  Globe2,
  HardDrive,
  Heart,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  MUNSHIDS_CATALOG,
  fetchCustomArchiveCollection,
  fetchLatestNasheeds,
  fetchMunshidTracks,
  loadFavoriteMunshidIds,
  loadNasheedHistory,
  recordNasheedHistory,
  saveFavoriteMunshidIds,
  searchAllLiveNasheeds,
  type LiveItunesNasheed,
  type LiveYouTubeNasheed,
  type MunshidCollection,
  type NasheedCategory,
  type NasheedHistoryEntry,
  type NasheedTrack,
  type OnlineNasheedCollectionResult,
} from '../services/nasheedsApi';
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
import { shareUniversalItem } from '../utils/universalShare';
import {
  Button,
  Chip,
  EmptyState,
  ScreenHeader,
  Sheet,
  Slider,
  Surface,
} from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

const NASHEED_DISCOVERY_QUERIES: readonly string[] = [
  'أناشيد إسلامية جديدة بدون إيقاع',
  'ابتهالات دينية خاشعة نادرة',
  'مدائح نبوية روحانية',
  'تواشيح دينية مصرية قديمة',
  'أناشيد ماهر زين عربية جديدة',
  'أناشيد مشاري العفاسي جديدة',
  'أناشيد حمود الخضر إسلامية',
  'أناشيد محمد طارق ومصطفى عاطف',
  'أناشيد إسلامية مؤثرة عن النبي',
  'ابتهالات الشيخ النقشبندي ونصر الدين طوبار',
];

export const NasheedsPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [category, setCategory] = useState<NasheedCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilterQuery, setTrackFilterQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteMunshidIds());
  const [history, setHistory] = useState<NasheedHistoryEntry[]>(() => loadNasheedHistory());

  // Offline saved tracks index
  const [savedTracks, setSavedTracks] = useState<SavedExternalTrack[]>(() =>
    loadSavedExternalTracks('nasheed')
  );
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [downloadingUrls, setDownloadingUrls] = useState<Record<string, boolean>>({});

  // Selected munshid / custom online collection
  const [selectedMunshid, setSelectedMunshid] = useState<MunshidCollection | null>(null);
  const [customCollection, setCustomCollection] =
    useState<OnlineNasheedCollectionResult | null>(null);
  const [tracks, setTracks] = useState<NasheedTrack[]>([]);
  const [tracksLoading, setTracksLoading] = useState(false);
  const [tracksError, setTracksError] = useState<string | null>(null);
  const [tracksFromCache, setTracksFromCache] = useState(false);

  // Live multi-source search across YouTube + Archive.org + iTunes
  const [searchSort, setSearchSort] = useState<'popular' | 'new'>('new');
  const [onlineResults, setOnlineResults] = useState<OnlineNasheedCollectionResult[]>([]);
  const [onlineYtResults, setOnlineYtResults] = useState<LiveYouTubeNasheed[]>([]);
  const [onlineItunesResults, setOnlineItunesResults] = useState<LiveItunesNasheed[]>([]);
  const [onlineArchiveTotal, setOnlineArchiveTotal] = useState<number>(0);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineSearchAttempted, setOnlineSearchAttempted] = useState(false);

  // Live latest releases from official munshid YouTube RSS + newest Archive.org uploads
  const [latestYt, setLatestYt] = useState<LiveYouTubeNasheed[]>([]);
  const [latestArchive, setLatestArchive] = useState<OnlineNasheedCollectionResult[]>([]);
  const [latestArchiveTotal, setLatestArchiveTotal] = useState<number>(0);
  const [latestSyncedAt, setLatestSyncedAt] = useState<string>('');
  const [latestLoading, setLatestLoading] = useState(false);
  const [latestChannelsCount, setLatestChannelsCount] = useState(12);
  const [activeYtModal, setActiveYtModal] = useState<LiveYouTubeNasheed | null>(null);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const activeTrackRef = useRef<NasheedTrack | null>(null);
  const playRequestIdRef = useRef(0);
  const collectionRequestIdRef = useRef(0);
  const refreshRoundRef = useRef(0);
  const latestYtRef = useRef<LiveYouTubeNasheed[]>([]);
  const latestArchiveRef = useRef<OnlineNasheedCollectionResult[]>([]);
  const [activeTrack, setActiveTrack] = useState<NasheedTrack | null>(null);
  const [activePlaylist, setActivePlaylist] = useState<NasheedTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPlayingOffline, setIsPlayingOffline] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    latestYtRef.current = latestYt;
  }, [latestYt]);

  useEffect(() => {
    latestArchiveRef.current = latestArchive;
  }, [latestArchive]);

  useEffect(() => {
    const syncSaved = () => setSavedTracks(loadSavedExternalTracks('nasheed'));
    window.addEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
    return () => window.removeEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
  }, []);

  useEffect(() => {
    activeTrackRef.current = activeTrack;
  }, [activeTrack]);

  useEffect(() => {
    return () => {
      playRequestIdRef.current += 1;
      collectionRequestIdRef.current += 1;
      const el = audioRef.current;
      if (el) {
        el.pause();
        el.removeAttribute('src');
        el.load();
      }
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const savedUrlSet = useMemo(() => new Set(savedTracks.map((t) => t.url)), [savedTracks]);
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const totalCatalogEstimate = useMemo(
    () => MUNSHIDS_CATALOG.reduce((sum, m) => sum + m.estimatedCount, 0),
    []
  );

  const filteredMunshids = useMemo(() => {
    const norm = normalizeArabicForSearch(searchQuery);
    return MUNSHIDS_CATALOG.filter((m) => {
      if (category === 'favorites' && !favoriteSet.has(m.id)) return false;
      if (
        category !== 'all' &&
        category !== 'latest' &&
        category !== 'favorites' &&
        category !== 'offline' &&
        m.category !== category
      ) {
        return false;
      }
      if (!norm) return true;
      return (
        normalizeArabicForSearch(m.name).includes(norm) ||
        normalizeArabicForSearch(m.description).includes(norm) ||
        normalizeArabicForSearch(m.country || '').includes(norm) ||
        normalizeArabicForSearch(m.badge || '').includes(norm)
      );
    });
  }, [category, favoriteSet, searchQuery]);

  const filteredTracks = useMemo(() => {
    const norm = normalizeArabicForSearch(trackFilterQuery);
    if (!norm) return tracks;
    return tracks.filter(
      (t) =>
        normalizeArabicForSearch(t.title).includes(norm) ||
        normalizeArabicForSearch(t.artist).includes(norm)
    );
  }, [tracks, trackFilterQuery]);

  const toggleFavorite = (munshidId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic('light', settings.hapticsEnabled);
    const exists = favorites.includes(munshidId);
    const next = exists ? favorites.filter((id) => id !== munshidId) : [munshidId, ...favorites];
    setFavorites(next);
    saveFavoriteMunshidIds(next);
    showToast(exists ? 'أُزيل المنشد من المفضلة' : 'أُضيف المنشد إلى المفضلة', 'success');
  };

  const openMunshid = useCallback(async (munshid: MunshidCollection, force = false) => {
    const reqId = ++collectionRequestIdRef.current;
    triggerHaptic('light', settings.hapticsEnabled);
    setSelectedMunshid(munshid);
    setCustomCollection(null);
    setTrackFilterQuery('');
    setTracks([]);
    setTracksError(null);
    setTracksLoading(true);
    try {
      const res = await fetchMunshidTracks(munshid, { force });
      if (reqId !== collectionRequestIdRef.current) return;
      setTracks(res.tracks);
      setTracksFromCache(res.fromCache);
    } catch {
      if (reqId !== collectionRequestIdRef.current) return;
      setTracksError('تعذّر تحميل قائمة الأناشيد الآن. تحقق من الاتصال ثم أعد المحاولة.');
    } finally {
      if (reqId === collectionRequestIdRef.current) setTracksLoading(false);
    }
  }, [settings.hapticsEnabled]);

  const openCustomCollection = useCallback(
    async (item: OnlineNasheedCollectionResult) => {
      const reqId = ++collectionRequestIdRef.current;
      triggerHaptic('light', settings.hapticsEnabled);
      setSelectedMunshid(null);
      setCustomCollection(item);
      setTrackFilterQuery('');
      setTracks([]);
      setTracksError(null);
      setTracksLoading(true);
      try {
        const list = await fetchCustomArchiveCollection(
          item.identifier,
          item.title,
          item.creator
        );
        if (reqId !== collectionRequestIdRef.current) return;
        if (list.length === 0) {
          setTracksError('لم تُعثر على ملفات MP3 مباشرة داخل هذه المجموعة.');
        } else {
          setTracks(list);
          setTracksFromCache(false);
        }
      } catch {
        if (reqId !== collectionRequestIdRef.current) return;
        setTracksError('تعذّر فتح هذه المجموعة الصوتية الآن.');
      } finally {
        if (reqId === collectionRequestIdRef.current) setTracksLoading(false);
      }
    },
    [settings.hapticsEnabled]
  );

  const loadLatestFeed = useCallback(async (force = false) => {
    setLatestLoading(true);
    try {
      const data = await fetchLatestNasheeds({ force });

      if (force) {
        const discoveryQuery =
          NASHEED_DISCOVERY_QUERIES[refreshRoundRef.current % NASHEED_DISCOVERY_QUERIES.length];
        refreshRoundRef.current += 1;
        const extra = await searchAllLiveNasheeds(discoveryQuery, { sort: 'new' }).catch(() => null);

        const prevYt = latestYtRef.current;
        const seenYt = new Set(prevYt.map((v) => v.videoId));
        const nextYt = [...prevYt];
        let addedCount = 0;
        for (const item of [...(extra?.youtube || []), ...data.youtubeLatest]) {
          if (seenYt.has(item.videoId)) continue;
          seenYt.add(item.videoId);
          nextYt.push(item);
          addedCount += 1;
        }

        const prevArch = latestArchiveRef.current;
        const seenArch = new Set(prevArch.map((a) => a.identifier));
        const nextArch = [...prevArch];
        for (const item of [...(extra?.archive || []), ...data.archiveLatest]) {
          if (seenArch.has(item.identifier)) continue;
          seenArch.add(item.identifier);
          nextArch.push(item);
          addedCount += 1;
        }

        latestYtRef.current = nextYt;
        latestArchiveRef.current = nextArch;
        setLatestYt(nextYt);
        setLatestArchive(nextArch);
        setLatestArchiveTotal((prev) => Math.max(prev, data.archiveTotal));
        setLatestSyncedAt(data.syncedAt);
        setLatestChannelsCount(data.totalChannels);

        showToast(
          addedCount > 0
            ? `تم البحث وإضافة ${toArabicDigits(addedCount, settings.digitsMode)} نشيد جديد إلى القائمة`
            : 'تم تحديث الأناشيد — جميع الإصدارات الحالية مضافة بالفعل',
          'success'
        );
      } else {
        const prevYt = latestYtRef.current;
        const seenYt = new Set(prevYt.map((v) => v.videoId));
        const nextYt = prevYt.length === 0 ? data.youtubeLatest : [...prevYt];
        if (prevYt.length > 0) {
          for (const item of data.youtubeLatest) {
            if (!seenYt.has(item.videoId)) {
              seenYt.add(item.videoId);
              nextYt.push(item);
            }
          }
        }

        const prevArch = latestArchiveRef.current;
        const seenArch = new Set(prevArch.map((a) => a.identifier));
        const nextArch = prevArch.length === 0 ? data.archiveLatest : [...prevArch];
        if (prevArch.length > 0) {
          for (const item of data.archiveLatest) {
            if (!seenArch.has(item.identifier)) {
              seenArch.add(item.identifier);
              nextArch.push(item);
            }
          }
        }

        latestYtRef.current = nextYt;
        latestArchiveRef.current = nextArch;
        setLatestYt(nextYt);
        setLatestArchive(nextArch);
        setLatestArchiveTotal((prev) => Math.max(prev, data.archiveTotal));
        setLatestSyncedAt(data.syncedAt);
        setLatestChannelsCount(data.totalChannels);
      }
    } catch {
      if (force) {
        showToast('تعذّر تحديث أحدث الأناشيد الآن. تحقق من الاتصال.', 'warning');
      }
    } finally {
      setLatestLoading(false);
    }
  }, [settings.digitsMode, showToast]);

  useEffect(() => {
    void loadLatestFeed(false);
  }, [loadLatestFeed]);

  const runDeepOnlineSearch = useCallback(async (overrideSort?: 'popular' | 'new') => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      showToast('اكتب اسم المنشد أو النشيد للبحث الحيّ في كل المنصات.', 'warning');
      return;
    }
    const sortToUse = overrideSort || searchSort;
    setOnlineSearching(true);
    setOnlineSearchAttempted(true);
    try {
      const res = await searchAllLiveNasheeds(q, { sort: sortToUse });
      setOnlineYtResults(res.youtube);
      setOnlineResults(res.archive);
      setOnlineItunesResults(res.itunes);
      setOnlineArchiveTotal(res.archiveTotal);
      if (res.youtube.length === 0 && res.archive.length === 0 && res.itunes.length === 0) {
        showToast('لم تُعثر على نتائج إضافية مطابقة حاليًا.', 'info');
      }
    } catch {
      showToast('تعذّر الاتصال بمحرك البحث الحيّ. تحقق من الإنترنت.', 'warning');
    } finally {
      setOnlineSearching(false);
    }
  }, [searchQuery, searchSort, showToast]);

  const playTrack = useCallback(
    async (track: NasheedTrack, playlistContext?: NasheedTrack[]) => {
      const el = audioRef.current;
      if (!el) return;

      if (activeTrack && activeTrack.url === track.url) {
        if (el.paused) {
          audioEngine.pause();
          el.play().catch(() => {
            showToast('تعذّر استئناف التشغيل. اضغط مرة أخرى.', 'warning');
          });
        } else {
          el.pause();
        }
        return;
      }

      audioEngine.pause();
      const reqId = ++playRequestIdRef.current;
      activeTrackRef.current = track;
      setActiveTrack(track);
      if (playlistContext && playlistContext.length > 0) {
        setActivePlaylist(playlistContext);
      }
      setCurrentTime(0);
      setDuration(track.durationSec || 0);
      setIsBuffering(true);

      // Resolve local cached offline file/blob first!
      const playableUrl = await resolveExternalPlayableUrl(track.url);
      if (reqId !== playRequestIdRef.current) {
        if (playableUrl.startsWith('blob:') && playableUrl !== activeObjectUrlRef.current) {
          URL.revokeObjectURL(playableUrl);
        }
        return;
      }
      if (activeObjectUrlRef.current && activeObjectUrlRef.current !== playableUrl) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
      if (playableUrl.startsWith('blob:')) {
        activeObjectUrlRef.current = playableUrl;
      }
      setIsPlayingOffline(playableUrl !== track.url);

      el.src = playableUrl;
      el.playbackRate = playbackRate;
      el.load();
      el.play().catch(() => {
        if (reqId !== playRequestIdRef.current) return;
        setIsBuffering(false);
        showToast(
          savedUrlSet.has(track.url)
            ? 'تعذّر تشغيل الملف المحفوظ.'
            : 'تعذّر تشغيل النشيد الآن. تحقق من الاتصال أو نزّله أولًا.',
          'warning'
        );
      });

      const updatedHistory = recordNasheedHistory({
        trackId: track.id,
        title: track.title,
        artist: track.artist,
        munshidId: track.munshidId,
        identifier: track.identifier,
        url: track.url,
        playedAt: Date.now(),
      });
      setHistory(updatedHistory);

      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist,
            album: 'الأناشيد الإسلامية',
          });
        } catch {
          // ignore
        }
      }
    },
    [activeTrack, playbackRate, savedUrlSet, showToast]
  );

  const handleDownloadTrack = useCallback(
    async (track: NasheedTrack, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (downloadingUrls[track.url]) return;

      if (savedUrlSet.has(track.url)) {
        await removeExternalTrackInApp(track.url);
        showToast('تم حذف النشيد من التنزيلات داخل التطبيق', 'info');
        return;
      }

      setDownloadingUrls((prev) => ({ ...prev, [track.url]: true }));
      setDownloadProgress((prev) => ({ ...prev, [track.url]: 5 }));
      const ok = await downloadExternalTrackInApp(
        {
          url: track.url,
          kind: 'nasheed',
          title: track.title,
          artist: track.artist,
          subtitle: track.albumTitle || 'أناشيد إسلامية',
          sizeBytes: track.sizeBytes,
          meta: {
            munshidId: track.munshidId,
            identifier: track.identifier,
            durationSec: track.durationSec || 0,
          },
        },
        (pct) => setDownloadProgress((prev) => ({ ...prev, [track.url]: pct }))
      );
      setDownloadingUrls((prev) => {
        const next = { ...prev };
        delete next[track.url];
        return next;
      });
      setDownloadProgress((prev) => {
        const next = { ...prev };
        delete next[track.url];
        return next;
      });
      if (ok) {
        triggerHaptic('medium', settings.hapticsEnabled);
        showToast(`تم تنزيل «${track.title}» داخل التطبيق ويعمل بدون إنترنت`, 'success');
      } else {
        showToast('تعذّر تنزيل النشيد الآن. تحقق من الاتصال أو المساحة المتاحة.', 'danger');
      }
    },
    [downloadingUrls, savedUrlSet, settings.hapticsEnabled, showToast]
  );

  const handleShareNasheed = useCallback(
    async (track: NasheedTrack, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const res = await shareUniversalItem({
        type: 'nasheed',
        title: track.title,
        author: track.artist,
        audioUrl: track.url,
        identifier: track.identifier,
      });
      if (res === 'copied') {
        showToast('تم نسخ رابط النشيد داخل التطبيق للمشاركة', 'success');
      } else if (res === 'failed') {
        showToast('تعذّرت مشاركة النشيد حاليًا', 'warning');
      }
    },
    [showToast]
  );

  const handleShareYtNasheed = useCallback(
    async (item: LiveYouTubeNasheed, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const res = await shareUniversalItem({
        type: 'nasheed',
        title: item.title,
        author: item.author,
        videoId: item.videoId,
      });
      if (res === 'copied') {
        showToast('تم نسخ رابط النشيد داخل التطبيق للمشاركة', 'success');
      } else if (res === 'failed') {
        showToast('تعذّرت مشاركة النشيد حاليًا', 'warning');
      }
    },
    [showToast]
  );

  const stepTrack = useCallback(
    (direction: 1 | -1) => {
      if (!activeTrack || activePlaylist.length === 0) return;
      const idx = activePlaylist.findIndex((t) => t.url === activeTrack.url);
      if (idx < 0) return;
      const nextIdx = idx + direction;
      if (nextIdx >= 0 && nextIdx < activePlaylist.length) {
        void playTrack(activePlaylist[nextIdx], activePlaylist);
      }
    },
    [activePlaylist, activeTrack, playTrack]
  );

  const togglePlayPause = () => {
    const el = audioRef.current;
    if (!el || !activeTrack) return;
    if (el.paused) {
      audioEngine.pause();
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const closeDockedPlayer = useCallback(() => {
    playRequestIdRef.current += 1;
    activeTrackRef.current = null;
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setActiveTrack(null);
    setIsPlaying(false);
    setIsBuffering(false);
    setIsPlayingOffline(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const handleSeek = (nextSec: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(nextSec)) return;
    const clamped = duration > 0 ? Math.min(duration, Math.max(0, nextSec)) : Math.max(0, nextSec);
    try {
      el.currentTime = clamped;
    } catch {
      // ignore InvalidStateError on strict WebViews
    }
    setCurrentTime(clamped);
  };

  const jumpBy = (deltaSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    handleSeek((el.currentTime || 0) + deltaSec);
  };

  const inDetailView = Boolean(selectedMunshid || customCollection);

  const savedAsNasheedTracks: NasheedTrack[] = useMemo(
    () =>
      savedTracks.map((s) => ({
        id: s.url,
        title: s.title,
        artist: s.artist,
        munshidId: String(s.meta?.munshidId || 'offline'),
        identifier: String(s.meta?.identifier || ''),
        url: s.url,
        durationSec: Number(s.meta?.durationSec || 0) || undefined,
        sizeBytes: s.sizeBytes,
        category: 'classic',
        albumTitle: s.subtitle,
      })),
    [savedTracks]
  );

  const headerTitle = selectedMunshid
    ? selectedMunshid.name
    : customCollection
      ? customCollection.title
      : 'الأناشيد الإسلامية';

  return (
    <div className={`min-h-dvh flex flex-col ${activeTrack ? 'pb-36' : 'pb-12'}`}>
      <audio
        ref={audioRef}
        preload="none"
        playsInline
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (autoPlayNext) {
            stepTrack(1);
          }
        }}
        onError={() => {
          if (!activeTrackRef.current) return;
          setIsPlaying(false);
          setIsBuffering(false);
          showToast('تعذّر بث هذا الملف الصوتي الآن. جرّب نشيدًا آخر أو تحقق من الإنترنت.', 'warning');
        }}
      />

      <ScreenHeader
        title={headerTitle}
        backTo={inDetailView ? undefined : '/'}
        onBack={
          inDetailView
            ? () => {
                setSelectedMunshid(null);
                setCustomCollection(null);
              }
            : undefined
        }
        action={
          <button
            type="button"
            onClick={() => {
              if (selectedMunshid) void openMunshid(selectedMunshid, true);
              else void loadLatestFeed(true);
            }}
            disabled={selectedMunshid ? tracksLoading : latestLoading}
            aria-label="تحديث الأناشيد"
            title="تحديث أحدث الأناشيد"
            className="w-9 h-9 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${(selectedMunshid ? tracksLoading : latestLoading) ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
        {inDetailView ? (
          /* ===================== Munshid / Collection Detail View ===================== */
          <div className="space-y-4">
            <Surface
              variant="elevated"
              padding="md"
              className="rounded-2xl border-[var(--gold)]/28 flex items-start justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-13 h-13 rounded-2xl flex items-center justify-center font-amiri text-2xl font-bold shrink-0 border ${
                    selectedMunshid?.accent === 'gold'
                      ? 'bg-gradient-to-br from-[var(--gold)]/20 to-[var(--gold)]/8 text-[var(--gold)] border-[var(--gold)]/35'
                      : 'bg-gradient-to-br from-[var(--primary)]/16 to-[var(--primary)]/6 text-[var(--primary)] border-[var(--primary)]/25'
                  }`}
                >
                  {selectedMunshid?.letter || <Music2 className="w-6 h-6" />}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-amiri text-2xl font-bold text-[var(--ink)] truncate">
                    {selectedMunshid?.name || customCollection?.title}
                  </h2>
                  <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                    {selectedMunshid?.description || customCollection?.creator || 'مجموعة صوتية من الأرشيف الإسلامي'}
                  </p>
                  {tracks.length > 0 && (
                    <p className="text-xs font-semibold text-[var(--primary)] tabular-nums pt-0.5">
                      {toArabicDigits(tracks.length, settings.digitsMode)} نشيد متاح للاستماع والتنزيل داخل التطبيق
                      {tracksFromCache ? ' · محفوظة محليًا لسرعة الفتح' : ''}
                    </p>
                  )}
                </div>
              </div>

              {selectedMunshid && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedMunshid.id)}
                  aria-label={favoriteSet.has(selectedMunshid.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                    favoriteSet.has(selectedMunshid.id)
                      ? 'bg-[var(--danger-tint)] border-[var(--danger)]/40 text-[var(--danger)]'
                      : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)]'
                  }`}
                >
                  <Heart
                    className="w-4 h-4"
                    fill={favoriteSet.has(selectedMunshid.id) ? 'currentColor' : 'none'}
                  />
                </button>
              )}
            </Surface>

            {/* Track filter */}
            {tracks.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={trackFilterQuery}
                  onChange={(e) => setTrackFilterQuery(e.target.value)}
                  placeholder="ابحث داخل أناشيد هذا المنشد..."
                  aria-label="بحث داخل الأناشيد"
                  className="w-full min-h-[44px] ps-10 pe-10 rounded-xl bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
                />
                {trackFilterQuery && (
                  <button
                    type="button"
                    onClick={() => setTrackFilterQuery('')}
                    aria-label="مسح البحث"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {tracksLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--ink-2)]">
                <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
                <p className="text-sm font-medium">جارٍ جلب جميع أناشيد المنشد...</p>
              </div>
            ) : tracksError ? (
              <EmptyState
                icon={<WifiOff className="w-6 h-6" />}
                title="تعذّر تحميل الأناشيد"
                description={tracksError}
                actionLabel="إعادة المحاولة"
                onAction={() => {
                  if (selectedMunshid) void openMunshid(selectedMunshid, true);
                  else if (customCollection) void openCustomCollection(customCollection);
                }}
              />
            ) : filteredTracks.length === 0 ? (
              <EmptyState
                icon={<Music2 className="w-6 h-6" />}
                title="لا توجد نتائج مطابقة"
                description="جرّب كلمة بحث مختلفة."
              />
            ) : (
              <div className="space-y-2">
                {filteredTracks.map((track) => {
                  const isCurrent = activeTrack?.url === track.url;
                  const isTrackPlaying = isCurrent && isPlaying;
                  const isSaved = savedUrlSet.has(track.url);
                  const isDl = Boolean(downloadingUrls[track.url]);
                  const dlPct = downloadProgress[track.url] || 0;
                  const sizeLabel = formatBytesArabic(track.sizeBytes);

                  return (
                    <Surface
                      key={track.id}
                      padding="sm"
                      className={`rounded-2xl flex items-center justify-between gap-2.5 transition-all ${
                        isCurrent
                          ? 'border-[var(--gold)]/60 bg-[var(--primary-tint)]/35 shadow-[0_6px_18px_-10px_rgba(9,67,54,0.22)]'
                          : 'hover:border-[var(--gold)]/45'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void playTrack(track, filteredTracks)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                      >
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums border ${
                            isCurrent
                              ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-[var(--gold-soft)] border-[var(--gold)]/55'
                              : 'bg-[var(--surface-2)] text-[var(--primary)] border-[var(--line)]'
                          }`}
                        >
                          {isTrackPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : isCurrent && isBuffering ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Music2 className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <span className="block font-amiri text-base font-bold text-[var(--ink)] truncate leading-snug">
                            {track.title}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-[var(--ink-2)] tabular-nums">
                            {track.durationSec ? (
                              <span>{formatArabicClock(track.durationSec, settings.digitsMode)}</span>
                            ) : null}
                            {sizeLabel ? <span>{track.durationSec ? '· ' : ''}{sizeLabel}</span> : null}
                            {isSaved && (
                              <span className="text-[var(--primary)] font-semibold">
                                · محفوظة بدون نت
                              </span>
                            )}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => void handleDownloadTrack(track, e)}
                          disabled={isDl}
                          aria-label={
                            isSaved
                              ? `حذف ${track.title} من التنزيلات`
                              : `تنزيل ${track.title} داخل التطبيق`
                          }
                          title={isSaved ? 'محفوظة بدون نت — اضغط للحذف' : 'تنزيل للتشغيل بدون إنترنت'}
                          className={`min-w-[38px] h-9 px-2 rounded-xl border flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                            isSaved
                              ? 'bg-[var(--primary-tint)] border-[var(--primary)]/35 text-[var(--primary)] hover:bg-[var(--danger-tint)] hover:text-[var(--danger)] hover:border-[var(--danger)]/35'
                              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40'
                          }`}
                        >
                          {isDl ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
                              <span className="tabular-nums text-xs">{dlPct}%</span>
                            </>
                          ) : isSaved ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => void handleShareNasheed(track, e)}
                          aria-label={`مشاركة ${track.title}`}
                          title="مشاركة رابط النشيد"
                          className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void playTrack(track, filteredTracks)}
                          aria-label={isTrackPlaying ? 'إيقاف مؤقت' : `تشغيل ${track.title}`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                            isTrackPlaying
                              ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                              : 'bg-[var(--primary-tint)] text-[var(--primary)]'
                          }`}
                        >
                          {isTrackPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ms-0.5" />
                          )}
                        </button>
                      </div>
                    </Surface>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ===================== Main Munshids Catalog View ===================== */
          <div className="space-y-4">
            {/* Hero Summary Banner */}
            <Surface
              variant="elevated"
              padding="md"
              className="rounded-2xl border-[var(--gold)]/32 shadow-[0_12px_30px_-14px_rgba(9,67,54,0.18)] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--gold)]/22 to-[var(--gold)]/10 text-[var(--gold)] flex items-center justify-center shrink-0">
                    <Music2 className="w-4 h-4" />
                  </span>
                  <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)]">
                    مكتبة الأناشيد الإسلامية المتجددة
                  </h2>
                </div>
                <p className="text-xs text-[var(--ink-2)]">
                  بحث حيّ عبر يوتيوب والأرشيف الإسلامي وiTunes للوصول إلى أحدث الإصدارات فور صدورها
                  {latestSyncedAt ? (
                    <span className="ms-1.5 text-[var(--primary)] font-semibold tabular-nums">
                      · آخر تحديث: {new Date(latestSyncedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                    {toArabicDigits(latestChannelsCount, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">قناة متجددة</div>
                </div>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--gold)]">
                    +{toArabicDigits(latestArchiveTotal > 0 ? latestArchiveTotal : totalCatalogEstimate, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">مجموعة صوتية</div>
                </div>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                    {toArabicDigits(savedTracks.length, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">محفوظة</div>
                </div>
              </div>
            </Surface>

            {/* Recent Listening */}
            {history.length > 0 && !searchQuery && category === 'all' && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--ink-2)]">
                  آخر ما استمعت إليه
                </h3>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {history.slice(0, 6).map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() =>
                        void playTrack({
                          id: item.trackId,
                          title: item.title,
                          artist: item.artist,
                          munshidId: item.munshidId,
                          identifier: item.identifier,
                          url: item.url,
                          category: 'classic',
                        })
                      }
                      className="min-w-[190px] p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)]/55 text-start shrink-0 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current ms-0.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink)] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[var(--ink-2)] truncate">
                            {item.artist}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search bar + Live Multi-Source Search + Sort */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (!e.target.value.trim()) {
                        setOnlineResults([]);
                        setOnlineYtResults([]);
                        setOnlineItunesResults([]);
                        setOnlineSearchAttempted(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void runDeepOnlineSearch();
                    }}
                    placeholder="ابحث عن أي نشيد جديد نزل أو منشد (مثلاً: حياة ماهر زين، حمود الخضر 2026)..."
                    aria-label="بحث في الأناشيد الإسلامية"
                    className="w-full min-h-[46px] ps-10 pe-10 rounded-xl bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setOnlineResults([]);
                        setOnlineYtResults([]);
                        setOnlineItunesResults([]);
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
                  variant="primary"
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
                  className="shrink-0 !rounded-xl"
                >
                  بحث حيّ شامل
                </Button>
              </div>

              {onlineSearchAttempted && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)]">
                  <span>
                    نتائج مباشرة من يوتيوب والأرشيف الإسلامي وiTunes
                    {onlineArchiveTotal > 0
                      ? ` · ${toArabicDigits(onlineArchiveTotal, settings.digitsMode)} ألبوم مطابق بالأرشيف`
                      : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchSort('new');
                        void runDeepOnlineSearch('new');
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        searchSort === 'new'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                          : 'bg-[var(--surface)] text-[var(--ink-2)] border-[var(--line)]'
                      }`}
                    >
                      الأحدث
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchSort('popular');
                        void runDeepOnlineSearch('popular');
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        searchSort === 'popular'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                          : 'bg-[var(--surface)] text-[var(--ink-2)] border-[var(--line)]'
                      }`}
                    >
                      الأشهر
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  'all',
                  'latest',
                  'vocal',
                  'classic',
                  'ibtihalat',
                  'offline',
                  'favorites',
                ] as NasheedCategory[]
              ).map((key) => {
                const count =
                  key === 'latest'
                    ? latestYt.length + latestArchive.length
                    : key === 'offline'
                      ? savedTracks.length
                      : key === 'favorites'
                        ? favorites.length
                        : undefined;
                return (
                  <Chip
                    key={key}
                    active={category === key}
                    onClick={() => setCategory(key)}
                    icon={
                      key === 'latest' ? (
                        <Flame className="w-3.5 h-3.5" />
                      ) : key === 'offline' ? (
                        <HardDrive className="w-3.5 h-3.5" />
                      ) : key === 'favorites' ? (
                        <Heart className="w-3.5 h-3.5" />
                      ) : undefined
                    }
                  >
                    {CATEGORY_LABELS[key]}
                    {count !== undefined && count > 0
                      ? ` (${toArabicDigits(count, settings.digitsMode)})`
                      : ''}
                  </Chip>
                );
              })}
            </div>

            {/* Live Latest Releases View OR Saved Offline View OR Catalog */}
            {category === 'latest' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                    <h3 className="font-amiri text-xl font-bold text-[var(--ink)]">
                      أحدث إصدارات المنشدين الرسميين الآن
                    </h3>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<RefreshCw className={`w-3.5 h-3.5 ${latestLoading ? 'animate-spin' : ''}`} />}
                    onClick={() => void loadLatestFeed(true)}
                    disabled={latestLoading}
                  >
                    تحديث الآن
                  </Button>
                </div>

                {latestLoading && latestYt.length === 0 && latestArchive.length === 0 ? (
                  <div className="py-12 flex flex-col items-center gap-3 text-[var(--ink-2)]">
                    <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
                    <p className="text-sm">جارٍ جلب أحدث الأناشيد من القنوات الرسمية...</p>
                  </div>
                ) : (
                  <>
                    {latestYt.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {latestYt.slice(0, 24).map((item) => (
                          <Surface
                            key={item.videoId}
                            padding="none"
                            className="rounded-2xl overflow-hidden border-[var(--line)] hover:border-[var(--gold)]/60 transition-all hover:-translate-y-0.5 flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() => setActiveYtModal(item)}
                              className="relative block aspect-video w-full overflow-hidden bg-[var(--surface-2)] text-start cursor-pointer group"
                            >
                              <img
                                src={item.thumbnailUrl}
                                alt={item.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-center justify-center">
                                <span className="w-11 h-11 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shadow-lg">
                                  <Play className="w-5 h-5 fill-current ms-0.5" />
                                </span>
                              </span>
                              {item.isNew && (
                                <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold">
                                  جديد
                                </span>
                              )}
                            </button>
                            <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                              <button
                                type="button"
                                onClick={() => setActiveYtModal(item)}
                                className="text-start cursor-pointer space-y-1"
                              >
                                <p className="font-amiri text-base font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                                  {item.title}
                                </p>
                                <p className="text-xs text-[var(--ink-2)] truncate flex items-center gap-1.5">
                                  <span>{item.author}</span>
                                  {item.publishedAt && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <Clock className="w-3 h-3 shrink-0" />
                                      <span>{new Date(item.publishedAt).toLocaleDateString('ar-EG')}</span>
                                    </>
                                  )}
                                </p>
                              </button>
                            </div>
                          </Surface>
                        ))}
                      </div>
                    )}

                    {latestArchive.length > 0 && (
                      <div className="space-y-2.5 pt-2">
                        <h4 className="font-amiri text-lg font-bold text-[var(--ink)]">
                          أحدث المجموعات الصوتية (تنزيل MP3 مباشر)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {latestArchive.map((item) => (
                            <Surface
                              key={item.identifier}
                              padding="sm"
                              className="rounded-2xl hover:border-[var(--gold)]/60 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => void openCustomCollection(item)}
                                className="w-full flex items-center gap-3 text-start cursor-pointer min-w-0"
                              >
                                <span className="w-10 h-10 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                                  <Music2 className="w-4 h-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-[var(--ink)] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-xs text-[var(--ink-2)] truncate tabular-nums">
                                    {item.creator || 'أرشيف إسلامي'}
                                    {item.addedDate ? ` · ${new Date(item.addedDate).toLocaleDateString('ar-EG')}` : ''}
                                  </p>
                                </div>
                              </button>
                            </Surface>
                          ))}
                        </div>
                      </div>
                    )}

                    {latestYt.length === 0 && latestArchive.length === 0 && (
                      <EmptyState
                        icon={<WifiOff className="w-6 h-6" />}
                        title="تعذّر جلب أحدث الإصدارات الآن"
                        description="تأكد من الاتصال بالإنترنت ثم اضغط تحديث الآن."
                        actionLabel="إعادة المحاولة"
                        onAction={() => void loadLatestFeed(true)}
                      />
                    )}
                  </>
                )}
              </div>
            ) : category === 'offline' ? (
              savedAsNasheedTracks.length === 0 ? (
                <EmptyState
                  icon={<HardDrive className="w-6 h-6" />}
                  title="لا توجد أناشيد محفوظة بعد"
                  description="افتح أي منشد واضغط زر التنزيل بجانب أي أنشودة لحفظها وتشغيلها داخل التطبيق بدون إنترنت."
                  actionLabel="تصفّح المنشدين"
                  onAction={() => setCategory('all')}
                />
              ) : (
                <div className="space-y-2">
                  {savedAsNasheedTracks.map((track) => {
                    const isCurrent = activeTrack?.url === track.url;
                    const isTrackPlaying = isCurrent && isPlaying;
                    return (
                      <Surface
                        key={track.url}
                        padding="sm"
                        className={`rounded-2xl flex items-center justify-between gap-2.5 ${
                          isCurrent ? 'border-[var(--gold)]/60 bg-[var(--primary-tint)]/35' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void playTrack(track, savedAsNasheedTracks)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                        >
                          <span className="w-10 h-10 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                            {isTrackPlaying ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ms-0.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <span className="block font-amiri text-base font-bold text-[var(--ink)] truncate">
                              {track.title}
                            </span>
                            <span className="block text-xs text-[var(--ink-2)] truncate">
                              {track.artist}
                              {track.sizeBytes ? ` · ${formatBytesArabic(track.sizeBytes)}` : ''}
                            </span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => void handleDownloadTrack(track, e)}
                          aria-label={`حذف ${track.title}`}
                          className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] hover:border-[var(--danger)]/40 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Surface>
                    );
                  })}
                </div>
              )
            ) : (
              <>
                {/* Live Search Results from YouTube (newest & millions of tracks) */}
                {onlineYtResults.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[var(--primary)]" />
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                        نتائج يوتيوب الحية (تشغيل فوري لأحدث الإصدارات)
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {onlineYtResults.map((item) => (
                        <Surface
                          key={item.videoId}
                          padding="none"
                          className="rounded-2xl overflow-hidden border-[var(--line)] hover:border-[var(--primary)]/60 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveYtModal(item)}
                            className="relative block aspect-video w-full overflow-hidden bg-[var(--surface-2)] cursor-pointer group"
                          >
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-center justify-center">
                              <span className="w-10 h-10 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shadow-lg">
                                <Play className="w-4 h-4 fill-current ms-0.5" />
                              </span>
                            </span>
                            {item.lengthText && (
                              <span className="absolute bottom-2 end-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-xs tabular-nums">
                                {item.lengthText}
                              </span>
                            )}
                          </button>
                          <div className="p-3 space-y-0.5">
                            <p className="font-amiri text-base font-bold text-[var(--ink)] line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--ink-2)] truncate">
                              {item.author}
                              {item.publishedText ? ` · ${item.publishedText}` : ''}
                            </p>
                          </div>
                        </Surface>
                      ))}
                    </div>
                  </div>
                )}

                {/* Live Search Results from iTunes (instant studio preview audio) */}
                {onlineItunesResults.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                        إصدارات الاستوديو (استماع معاينة فورية)
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {onlineItunesResults.map((track) => {
                        const trackObj: NasheedTrack = {
                          id: `itunes_${track.trackId}`,
                          title: track.title,
                          artist: track.artist,
                          munshidId: 'itunes',
                          identifier: String(track.trackId),
                          url: track.previewUrl,
                          durationSec: 30,
                          category: 'vocal',
                          albumTitle: track.album,
                        };
                        const isCurrent = activeTrack?.url === track.previewUrl && isPlaying;
                        return (
                          <Surface
                            key={track.trackId}
                            padding="sm"
                            className="rounded-2xl flex items-center gap-3 hover:border-[var(--gold)]/60 transition-colors"
                          >
                            {track.artworkUrl ? (
                              <img
                                src={track.artworkUrl}
                                alt={track.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[var(--line)]"
                              />
                            ) : (
                              <span className="w-12 h-12 rounded-xl bg-[var(--gold)]/12 text-[var(--gold)] flex items-center justify-center shrink-0">
                                <Music2 className="w-5 h-5" />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[var(--ink)] truncate">{track.title}</p>
                              <p className="text-xs text-[var(--ink-2)] truncate">
                                {track.artist}
                                {track.releaseDate ? ` · ${track.releaseDate.slice(0, 4)}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void playTrack(trackObj, [trackObj])}
                              aria-label={isCurrent ? 'إيقاف المعاينة' : `معاينة ${track.title}`}
                              className="w-9 h-9 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              {isCurrent ? (
                                <Pause className="w-4 h-4 fill-current" />
                              ) : (
                                <Play className="w-4 h-4 fill-current ms-0.5" />
                              )}
                            </button>
                          </Surface>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Deep Online Archive Results */}
                {onlineResults.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Globe2 className="w-4 h-4 text-[var(--gold)]" />
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                        نتائج الأرشيف الإسلامي (تنزيل MP3 كامل)
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {onlineResults.map((item) => (
                        <Surface
                          key={item.identifier}
                          padding="sm"
                          className="rounded-2xl hover:border-[var(--gold)]/60 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => void openCustomCollection(item)}
                            className="w-full flex items-center gap-3 text-start cursor-pointer min-w-0"
                          >
                            <span className="w-10 h-10 rounded-xl bg-[var(--gold)]/12 text-[var(--gold)] flex items-center justify-center shrink-0">
                              <Music2 className="w-4 h-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[var(--ink)] truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-[var(--ink-2)] truncate tabular-nums">
                                {item.creator || 'أرشيف إسلامي'} ·{' '}
                                {toArabicDigits(item.downloads, settings.digitsMode)} استماع
                              </p>
                            </div>
                          </button>
                        </Surface>
                      ))}
                    </div>
                  </div>
                )}

                {/* Latest Strip Preview on All tab */}
                {category === 'all' && !searchQuery && latestYt.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-[var(--gold)]" />
                        <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                          جديد المنشدين الرسميين
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCategory('latest')}
                        className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        عرض الكل ({toArabicDigits(latestYt.length, settings.digitsMode)})
                      </button>
                    </div>
                    <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                      {latestYt.slice(0, 8).map((item) => (
                        <button
                          key={item.videoId}
                          type="button"
                          onClick={() => setActiveYtModal(item)}
                          className="w-[210px] shrink-0 rounded-2xl bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)]/60 overflow-hidden text-start cursor-pointer transition-colors"
                        >
                          <div className="relative aspect-video bg-[var(--surface-2)]">
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {item.isNew && (
                              <span className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold">
                                جديد
                              </span>
                            )}
                          </div>
                          <div className="p-2.5 space-y-0.5">
                            <p className="text-xs font-semibold text-[var(--ink)] line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--ink-2)] truncate">{item.author}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Curated Munshids Grid */}
                {filteredMunshids.length === 0 && !onlineSearchAttempted ? (
                  <EmptyState
                    icon={<Music2 className="w-6 h-6" />}
                    title={
                      category === 'favorites'
                        ? 'لا يوجد منشدون في المفضلة بعد'
                        : 'لم يُعثر على منشد مطابق في القائمة المميزة'
                    }
                    description={
                      category === 'favorites'
                        ? 'اضغط على أيقونة القلب بجانب أي منشد لحفظه هنا.'
                        : 'اضغط «بحث حيّ شامل» للبحث في يوتيوب والأرشيف وiTunes عن أحدث الأناشيد فور صدورها.'
                    }
                    actionLabel={category === 'favorites' ? 'عرض الكل' : 'بحث حيّ شامل'}
                    onAction={() => {
                      if (category === 'favorites') setCategory('all');
                      else void runDeepOnlineSearch();
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredMunshids.map((m) => {
                      const isFav = favoriteSet.has(m.id);
                      return (
                        <Surface
                          key={m.id}
                          padding="sm"
                          className="rounded-2xl border-[var(--line)] hover:border-[var(--gold)]/60 shadow-[0_4px_16px_-10px_rgba(9,67,54,0.12)] flex items-start justify-between gap-2.5 transition-all hover:-translate-y-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => void openMunshid(m)}
                            className="flex items-start gap-3 min-w-0 flex-1 text-start cursor-pointer"
                          >
                            <span
                              className={`w-12 h-12 rounded-xl font-amiri text-2xl font-bold flex items-center justify-center shrink-0 border ${
                                m.accent === 'gold'
                                  ? 'bg-gradient-to-br from-[var(--gold)]/18 to-[var(--gold)]/6 text-[var(--gold)] border-[var(--gold)]/30'
                                  : 'bg-gradient-to-br from-[var(--primary)]/14 to-[var(--primary)]/5 text-[var(--primary)] border-[var(--primary)]/20'
                              }`}
                            >
                              {m.letter}
                            </span>
                            <div className="min-w-0 space-y-1">
                              <h3 className="font-amiri text-lg font-bold text-[var(--ink)] truncate leading-snug">
                                {m.name}
                              </h3>
                              <p className="text-xs text-[var(--ink-2)] line-clamp-2 leading-relaxed">
                                {m.description}
                              </p>
                              <p className="text-xs font-semibold text-[var(--primary)] tabular-nums">
                                +{toArabicDigits(m.estimatedCount, settings.digitsMode)} نشيد
                                {m.badge ? ` · ${m.badge}` : ''}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(m.id, e)}
                            aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isFav
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--ink-2)] hover:text-[var(--danger)]'
                            }`}
                          >
                            <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                          </button>
                        </Surface>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Docked Nasheed Audio Player */}
      {activeTrack && (
        <div
          className="fixed bottom-[max(0.75rem,var(--nav-pad-bottom))] lg:bottom-4 start-3 end-3 lg:start-[calc(var(--rail-width)+1rem)] z-40"
          role="region"
          aria-label="مشغل الأناشيد الإسلامية"
        >
          <div className="max-w-3xl mx-auto rounded-2xl bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--gold)]/35 shadow-[var(--shadow-lg)] px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
                  {activeTrack.title}
                </p>
                <p className="text-xs text-[var(--ink-2)] truncate">
                  {activeTrack.artist}
                  {isPlayingOffline ? ' · تشغيل بدون إنترنت' : ' · بث أون لاين'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => stepTrack(-1)}
                  aria-label="النشيد السابق"
                  className="w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                  className="!rounded-full !w-10 !h-10 !p-0"
                >
                  {isBuffering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ms-0.5" />
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => stepTrack(1)}
                  aria-label="النشيد التالي"
                  className="w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlayNext((v) => !v)}
                  aria-label="تشغيل تلقائي للتالي"
                  aria-pressed={autoPlayNext}
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border ${
                    autoPlayNext
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)]/40 text-[var(--primary)]'
                      : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = SPEED_OPTIONS.indexOf(playbackRate);
                    setPlaybackRate(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
                  }}
                  aria-label="سرعة التشغيل"
                  className="btn-3d-secondary min-w-[44px] h-9 px-2 rounded-full text-xs font-semibold text-[var(--ink)] cursor-pointer tabular-nums"
                >
                  {toArabicDigits(playbackRate, settings.digitsMode)}×
                </button>
                <button
                  type="button"
                  onClick={(e) => void handleShareNasheed(activeTrack, e)}
                  aria-label="مشاركة النشيد"
                  title="مشاركة رابط النشيد"
                  className="btn-3d-secondary w-9 h-9 rounded-full text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={closeDockedPlayer}
                  aria-label="إغلاق المشغل"
                  className="btn-3d-secondary w-9 h-9 rounded-full text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-2)] tabular-nums">
              <button
                type="button"
                onClick={() => jumpBy(-15)}
                aria-label="رجوع 15 ثانية"
                className="btn-3d-secondary h-8 px-2 rounded-full text-xs font-semibold text-[var(--ink)] cursor-pointer shrink-0 tabular-nums"
              >
                -{toArabicDigits(15, settings.digitsMode)}ث
              </button>
              <span className="min-w-[36px] text-center shrink-0">
                {formatArabicClock(currentTime, settings.digitsMode)}
              </span>
              <Slider
                min={0}
                max={duration > 0 ? duration : 1}
                step={1}
                value={Math.min(currentTime, duration > 0 ? duration : 1)}
                disabled={duration <= 0}
                onChange={handleSeek}
                ariaLabel="موضع التشغيل"
                className="flex-1"
              />
              <span className="min-w-[36px] text-center shrink-0">
                {formatArabicClock(duration, settings.digitsMode)}
              </span>
              <button
                type="button"
                onClick={() => jumpBy(15)}
                aria-label="تقديم 15 ثانية"
                className="btn-3d-secondary h-8 px-2 rounded-full text-xs font-semibold text-[var(--primary)] cursor-pointer shrink-0 tabular-nums"
              >
                +{toArabicDigits(15, settings.digitsMode)}ث
              </button>
            </div>
          </div>
        </div>
      )}
      {/* In-App YouTube Nasheed Player Sheet */}
      <Sheet
        open={Boolean(activeYtModal)}
        onClose={() => setActiveYtModal(null)}
        title={activeYtModal?.title || 'تشغيل النشيد'}
      >
        {activeYtModal && (
          <div className="space-y-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[var(--kaaba-black)] border border-[var(--line)]">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeYtModal.videoId)}?autoplay=1&rel=0`}
                title={activeYtModal.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)] truncate">
                  {activeYtModal.author}
                </p>
                {activeYtModal.publishedAt && (
                  <p className="text-xs text-[var(--ink-2)]">
                    تاريخ النشر: {new Date(activeYtModal.publishedAt).toLocaleDateString('ar-EG')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => void handleShareYtNasheed(activeYtModal, e)}
                  className="px-3 py-2 rounded-xl bg-[var(--primary-tint)] border border-[var(--gold)]/35 text-xs font-semibold text-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة الرابط</span>
                </button>
                <a
                  href={activeYtModal.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--primary)] inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح على يوتيوب</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
};
