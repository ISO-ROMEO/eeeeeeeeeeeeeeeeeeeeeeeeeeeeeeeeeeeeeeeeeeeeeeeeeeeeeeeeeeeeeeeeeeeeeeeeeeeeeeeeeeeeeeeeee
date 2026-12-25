import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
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
  SkipBack,
  SkipForward,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  MUNSHIDS_CATALOG,
  fetchCustomArchiveCollection,
  fetchMunshidTracks,
  loadFavoriteMunshidIds,
  loadNasheedHistory,
  recordNasheedHistory,
  saveFavoriteMunshidIds,
  searchArchiveNasheeds,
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
import {
  Button,
  Chip,
  EmptyState,
  ScreenHeader,
  Slider,
  Surface,
} from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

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

  // Live deep search across archive.org
  const [onlineResults, setOnlineResults] = useState<OnlineNasheedCollectionResult[]>([]);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineSearchAttempted, setOnlineSearchAttempted] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const activeTrackRef = useRef<NasheedTrack | null>(null);
  const playRequestIdRef = useRef(0);
  const collectionRequestIdRef = useRef(0);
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
    setFavorites((prev) => {
      const exists = prev.includes(munshidId);
      const next = exists ? prev.filter((id) => id !== munshidId) : [munshidId, ...prev];
      saveFavoriteMunshidIds(next);
      showToast(exists ? 'أُزيل المنشد من المفضلة' : 'أُضيف المنشد إلى المفضلة', 'success');
      return next;
    });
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

  const runDeepOnlineSearch = useCallback(async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      showToast('اكتب اسم المنشد أو النشيد للبحث العميق أون لاين.', 'warning');
      return;
    }
    setOnlineSearching(true);
    setOnlineSearchAttempted(true);
    try {
      const res = await searchArchiveNasheeds(q);
      setOnlineResults(res);
      if (res.length === 0) {
        showToast('لم تُعثر على نتائج إضافية مطابقة في الأرشيف.', 'info');
      }
    } catch {
      showToast('تعذّر الاتصال بمحرك البحث. تحقق من الإنترنت.', 'warning');
    } finally {
      setOnlineSearching(false);
    }
  }, [searchQuery, showToast]);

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
          selectedMunshid ? (
            <button
              type="button"
              onClick={() => void openMunshid(selectedMunshid, true)}
              disabled={tracksLoading}
              aria-label="تحديث قائمة الأناشيد"
              className="w-9 h-9 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${tracksLoading ? 'animate-spin' : ''}`} />
            </button>
          ) : undefined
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
                    <p className="text-[11px] font-semibold text-[var(--primary)] tabular-nums pt-0.5">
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
                {filteredTracks.map((track, idx) => {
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
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 tabular-nums border ${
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
                            toArabicDigits(idx + 1, settings.digitsMode)
                          )}
                        </span>
                        <div className="min-w-0">
                          <span className="block font-amiri text-base font-bold text-[var(--ink)] truncate leading-snug">
                            {track.title}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[var(--ink-2)] tabular-nums">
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
                          className={`min-w-[38px] h-9 px-2 rounded-xl border flex items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            isSaved
                              ? 'bg-[var(--primary-tint)] border-[var(--primary)]/35 text-[var(--primary)] hover:bg-[var(--danger-tint)] hover:text-[var(--danger)] hover:border-[var(--danger)]/35'
                              : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40'
                          }`}
                        >
                          {isDl ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
                              <span className="tabular-nums text-[10px]">{dlPct}%</span>
                            </>
                          ) : isSaved ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void playTrack(track, filteredTracks)}
                          aria-label={isTrackPlaying ? 'إيقاف مؤقت' : `تشغيل ${track.title}`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                            isTrackPlaying
                              ? 'bg-[var(--primary)] text-white'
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
                    مكتبة الأناشيد الإسلامية والابتهالات
                  </h2>
                </div>
                <p className="text-xs text-[var(--ink-2)]">
                  أناشيد عربية فقط بعناوين عربية صافية · استماع مباشر وتنزيل فوري داخل التطبيق بدون نت
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                    {toArabicDigits(MUNSHIDS_CATALOG.length, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">منشد ومبتهل</div>
                </div>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--gold)]">
                    +{toArabicDigits(totalCatalogEstimate, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">نشيد وابتهال</div>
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
                          <p className="text-xs font-bold text-[var(--ink)] truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[var(--ink-2)] truncate">
                            {item.artist}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search bar + Deep Online Search button */}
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
                      setOnlineSearchAttempted(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void runDeepOnlineSearch();
                  }}
                  placeholder="ابحث عن أي منشد أو أنشودة أو ابتهال..."
                  aria-label="بحث في الأناشيد الإسلامية"
                  className="w-full min-h-[46px] ps-10 pe-10 rounded-xl bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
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
                className="shrink-0 !rounded-xl"
              >
                بحث عميق أون لاين
              </Button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  'all',
                  'vocal',
                  'classic',
                  'ibtihalat',
                  'offline',
                  'favorites',
                ] as NasheedCategory[]
              ).map((key) => {
                const count =
                  key === 'offline'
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
                      key === 'offline' ? (
                        <HardDrive className="w-3.5 h-3.5" />
                      ) : key === 'favorites' ? (
                        <Heart className="w-3.5 h-3.5" />
                      ) : undefined
                    }
                  >
                    {CATEGORY_LABELS[key]}
                    {count !== undefined
                      ? ` (${toArabicDigits(count, settings.digitsMode)})`
                      : ''}
                  </Chip>
                );
              })}
            </div>

            {/* Saved Offline Tracks View */}
            {category === 'offline' ? (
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
                            <span className="block text-[11px] text-[var(--ink-2)] truncate">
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
                        : 'اضغط «بحث عميق أون لاين» للبحث في آلاف الأناشيد والمبتهلين داخل الأرشيف.'
                    }
                    actionLabel={category === 'favorites' ? 'عرض الكل' : 'بحث عميق أون لاين'}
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
                              <p className="text-[11px] text-[var(--ink-2)] line-clamp-2 leading-relaxed">
                                {m.description}
                              </p>
                              <p className="text-[10.5px] font-semibold text-[var(--primary)] tabular-nums">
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

                {/* Deep Online Archive Results */}
                {onlineResults.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Globe2 className="w-4 h-4 text-[var(--gold)]" />
                      <h3 className="font-amiri text-lg font-bold text-[var(--ink)]">
                        نتائج البحث العميق من الأرشيف الإسلامي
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
                              <p className="text-sm font-bold text-[var(--ink)] truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[var(--ink-2)] truncate tabular-nums">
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
              </>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Docked Nasheed Audio Player */}
      {activeTrack && (
        <div
          className="fixed bottom-[calc(66px+var(--nav-pad-bottom)+var(--miniplayer-height)+0.75rem)] lg:bottom-[calc(var(--miniplayer-height)+1rem)] start-3 end-3 lg:start-[calc(var(--rail-width)+1rem)] z-40"
          role="region"
          aria-label="مشغل الأناشيد الإسلامية"
        >
          <div className="max-w-3xl mx-auto rounded-2xl bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--gold)]/35 shadow-[var(--shadow-lg)] px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
                  {activeTrack.title}
                </p>
                <p className="text-[11px] text-[var(--ink-2)] truncate">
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
                  className="btn-3d-secondary min-w-[44px] h-9 px-2 rounded-full text-[11px] font-bold text-[var(--ink)] cursor-pointer tabular-nums"
                >
                  {toArabicDigits(playbackRate, settings.digitsMode)}×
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

            <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--ink-2)] tabular-nums">
              <button
                type="button"
                onClick={() => jumpBy(-15)}
                aria-label="رجوع 15 ثانية"
                className="btn-3d-secondary h-8 px-2 rounded-full text-[10px] font-bold text-[var(--ink)] cursor-pointer shrink-0 tabular-nums"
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
                className="btn-3d-secondary h-8 px-2 rounded-full text-[10px] font-bold text-[var(--primary)] cursor-pointer shrink-0 tabular-nums"
              >
                +{toArabicDigits(15, settings.digitsMode)}ث
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
