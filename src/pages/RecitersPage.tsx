import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HardDrive,
  Heart,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  buildSurahAudioUrl,
  countTotalMoshafs,
  fetchRecitersCatalog,
  loadFavoriteReciterIds,
  loadReciterHistory,
  matchesReciterQuery,
  parseSurahList,
  recordReciterHistory,
  saveFavoriteReciterIds,
  type Mp3QuranMoshaf,
  type Mp3QuranReciter,
  type Mp3QuranRewaya,
  type ReciterHistoryEntry,
} from '../services/recitersApi';
import { SURAHS_META } from '../data/quranData';
import { externalAudioEngine, type ExternalAudioTrack } from '../engines';
import { triggerHaptic } from '../platform';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { Chip, EmptyState, ScreenHeader, Surface } from '../design/ui';
import {
  EXTERNAL_OFFLINE_UPDATED_EVENT,
  downloadExternalTrackInApp,
  loadSavedExternalTracks,
  removeExternalTrackInApp,
  type SavedExternalTrack,
} from '../services/externalAudioCache';
import { useUiStore, useUserDataStore } from '../stores';
import {
  ReciterDetailView,
  RecitersDockedPlayer,
  type ActiveReciterStream,
} from '../features/reciters';

type ActiveStream = ActiveReciterStream;

export const RecitersPage: React.FC = () => {
  const showToast = useUiStore((s) => s.showToast);
  const settings = useUserDataStore((s) => s.settings);

  const [reciters, setReciters] = useState<Mp3QuranReciter[]>([]);
  const [riwayat, setRiwayat] = useState<Mp3QuranRewaya[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [surahFilterQuery, setSurahFilterQuery] = useState('');
  const [selectedRewaya, setSelectedRewaya] = useState<string>('all'); // 'all' | 'favorites' | rewaya name
  const [favorites, setFavorites] = useState<number[]>(() => loadFavoriteReciterIds());
  const [history, setHistory] = useState<ReciterHistoryEntry[]>(() => loadReciterHistory());

  const [selectedReciterId, setSelectedReciterId] = useState<number | null>(null);
  const [selectedMoshafId, setSelectedMoshafId] = useState<number | null>(null);

  // Persistent global streaming audio state (survives route navigation)
  const [extSnap, setExtSnap] = useState(() => externalAudioEngine.getSnapshot());
  const [currentTime, setCurrentTime] = useState(() => externalAudioEngine.getCurrentTime());

  useEffect(() => {
    const unsubState = externalAudioEngine.subscribe(setExtSnap);
    const unsubTime = externalAudioEngine.subscribeTime((sec) => setCurrentTime(sec));
    return () => {
      unsubState();
      unsubTime();
    };
  }, []);

  const activeStream: ActiveStream | null = useMemo(() => {
    const t = extSnap.track;
    if (!t || t.kind !== 'reciter') return null;
    const reciterId = Number(t.meta?.reciterId || 0);
    const moshafId = Number(t.meta?.moshafId || 0);
    const surahNumber = Number(t.meta?.surahNumber || 1);
    const foundReciter = reciters.find((r) => r.id === reciterId) || {
      id: reciterId,
      name: t.artist,
      letter: t.artist.charAt(0),
      moshaf: [],
    };
    const foundMoshaf: Mp3QuranMoshaf = foundReciter.moshaf.find((m) => m.id === moshafId) || {
      id: moshafId,
      name: t.subtitle || 'مصحف محفوظ',
      server: String(t.meta?.server || ''),
      surah_total: 1,
      moshaf_type: 0,
      surah_list: String(t.meta?.surahList || surahNumber),
      rewaya_id: 0,
    };
    return { reciter: foundReciter, moshaf: foundMoshaf, surahNumber, url: t.url };
  }, [extSnap.track, reciters]);
  const isPlaying = Boolean(activeStream && extSnap.isPlaying);
  const isBuffering = Boolean(activeStream && extSnap.isBuffering);
  const isPlayingOffline = Boolean(activeStream && extSnap.isOffline);
  const duration = activeStream ? extSnap.duration : 0;
  const autoPlayNext = extSnap.autoPlayNext;
  const playbackRate = extSnap.playbackRate;

  // In-app offline downloads for Reciters
  const [savedTracks, setSavedTracks] = useState<SavedExternalTrack[]>(() =>
    loadSavedExternalTracks('reciter')
  );
  const [downloadingUrls, setDownloadingUrls] = useState<Record<string, boolean>>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});

  useEffect(() => {
    const syncSaved = () => setSavedTracks(loadSavedExternalTracks('reciter'));
    window.addEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
    return () => window.removeEventListener(EXTERNAL_OFFLINE_UPDATED_EVENT, syncSaved);
  }, []);

  const savedUrlSet = useMemo(() => new Set(savedTracks.map((t) => t.url)), [savedTracks]);

  const catalogReqIdRef = useRef(0);

  const loadCatalog = useCallback(async (force = false) => {
    const reqId = ++catalogReqIdRef.current;
    if (force) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    try {
      const catalog = await fetchRecitersCatalog(force);
      if (reqId !== catalogReqIdRef.current) return;
      setReciters(catalog.reciters);
      setRiwayat(catalog.riwayat);
      setFromCache(catalog.fromCache);
    } catch (err) {
      console.warn('[RecitersPage] fetchRecitersCatalog failed:', err);
      if (reqId !== catalogReqIdRef.current) return;
      setLoadError('تعذّر تحميل قائمة القُرّاء الآن. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
    } finally {
      if (reqId === catalogReqIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const totalMoshafs = useMemo(() => countTotalMoshafs(reciters), [reciters]);

  const selectedReciter = useMemo(
    () => reciters.find((r) => r.id === selectedReciterId) || null,
    [reciters, selectedReciterId]
  );

  const selectedMoshaf = useMemo(() => {
    if (!selectedReciter) return null;
    return (
      selectedReciter.moshaf.find((m) => m.id === selectedMoshafId) ||
      selectedReciter.moshaf[0] ||
      null
    );
  }, [selectedReciter, selectedMoshafId]);

  const availableSurahs = useMemo(() => {
    if (!selectedMoshaf) return [];
    const nums = parseSurahList(selectedMoshaf.surah_list);
    return nums
      .map((num) => SURAHS_META.find((s) => s.number === num))
      .filter((s): s is (typeof SURAHS_META)[number] => Boolean(s));
  }, [selectedMoshaf]);

  const filteredSurahs = useMemo(() => {
    const norm = normalizeArabicForSearch(surahFilterQuery);
    if (!norm) return availableSurahs;
    return availableSurahs.filter(
      (s) =>
        normalizeArabicForSearch(s.name).includes(norm) ||
        String(s.number).includes(norm)
    );
  }, [availableSurahs, surahFilterQuery]);

  // Popular quick riwayah chips + full list
  const rewayaOptions = useMemo(() => {
    const names = new Set<string>();
    for (const r of riwayat) {
      if (r.name) names.add(r.name);
    }
    return Array.from(names);
  }, [riwayat]);

  const filteredReciters = useMemo(() => {
    return reciters.filter((r) => {
      if (selectedRewaya === 'favorites' && !favoriteSet.has(r.id)) return false;
      if (selectedRewaya !== 'all' && selectedRewaya !== 'favorites' && selectedRewaya !== 'offline') {
        const needle = normalizeArabicForSearch(selectedRewaya);
        const matches = r.moshaf.some((m) => {
          const mName = normalizeArabicForSearch(m.name);
          if (mName.includes(needle)) return true;
          const rw = riwayat.find((item) => item.id === m.rewaya_id);
          return rw ? normalizeArabicForSearch(rw.name).includes(needle) : false;
        });
        if (!matches) return false;
      }
      return matchesReciterQuery(r, searchQuery);
    });
  }, [reciters, selectedRewaya, favoriteSet, riwayat, searchQuery]);

  const toggleFavorite = (reciterId: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic('light', settings.hapticsEnabled);
    const exists = favorites.includes(reciterId);
    const next = exists ? favorites.filter((x) => x !== reciterId) : [reciterId, ...favorites];
    setFavorites(next);
    saveFavoriteReciterIds(next);
    showToast(exists ? 'أُزيل القارئ من المفضلة' : 'أُضيف القارئ إلى المفضلة', 'success');
  };

  const openReciter = (reciter: Mp3QuranReciter, preferredMoshafId?: number) => {
    triggerHaptic('light', settings.hapticsEnabled);
    setSelectedReciterId(reciter.id);
    setSelectedMoshafId(preferredMoshafId ?? reciter.moshaf[0]?.id ?? null);
    setSurahFilterQuery('');
  };

  const buildReciterExternalTrack = useCallback(
    (reciter: Mp3QuranReciter, moshaf: Mp3QuranMoshaf, surahNumber: number, url: string): ExternalAudioTrack => {
      const surahMeta = SURAHS_META.find((s) => s.number === surahNumber);
      return {
        id: `${reciter.id}-${moshaf.id}-${surahNumber}`,
        kind: 'reciter',
        title: surahMeta ? `سورة ${surahMeta.name}` : `سورة ${surahNumber}`,
        artist: reciter.name,
        subtitle: moshaf.name,
        url,
        sourceRoute: '/reciters',
        meta: {
          reciterId: reciter.id,
          moshafId: moshaf.id,
          surahNumber,
          server: moshaf.server,
          surahList: moshaf.surah_list,
        },
      };
    },
    []
  );

  const playSurah = useCallback(
    async (reciter: Mp3QuranReciter, moshaf: Mp3QuranMoshaf, surahNumber: number) => {
      const url = buildSurahAudioUrl(moshaf.server, surahNumber);
      if (!url) {
        showToast('رابط التلاوة غير متاح لهذا المصحف.', 'warning');
        return;
      }

      const list = parseSurahList(moshaf.surah_list);
      const playlist = list
        .map((num) => {
          const sUrl = buildSurahAudioUrl(moshaf.server, num);
          return sUrl ? buildReciterExternalTrack(reciter, moshaf, num, sUrl) : null;
        })
        .filter((x): x is ExternalAudioTrack => Boolean(x));

      const track = buildReciterExternalTrack(reciter, moshaf, surahNumber, url);
      await externalAudioEngine.playTrack(track, playlist, {
        onError: (msg) => {
          showToast(
            savedUrlSet.has(url) ? 'تعذّر تشغيل السورة المحفوظة.' : msg,
            'warning'
          );
        },
      });

      const updatedHistory = recordReciterHistory({
        reciterId: reciter.id,
        reciterName: reciter.name,
        moshafId: moshaf.id,
        moshafName: moshaf.name,
        surahNumber,
        playedAt: Date.now(),
      });
      setHistory(updatedHistory);
    },
    [buildReciterExternalTrack, savedUrlSet, showToast]
  );

  const handleDownloadSurah = useCallback(
    async (reciter: Mp3QuranReciter, moshaf: Mp3QuranMoshaf, surahNumber: number, surahName: string) => {
      const url = buildSurahAudioUrl(moshaf.server, surahNumber);
      if (!url || downloadingUrls[url]) return;

      if (savedUrlSet.has(url)) {
        try {
          await removeExternalTrackInApp(url);
          showToast(`تم حذف سورة ${surahName} من التنزيلات داخل التطبيق`, 'info');
        } catch (err) {
          console.warn('[RecitersPage] removeExternalTrackInApp failed:', err);
          showToast(`تعذّر حذف سورة ${surahName} الآن.`, 'danger');
        }
        return;
      }

      setDownloadingUrls((prev) => ({ ...prev, [url]: true }));
      setDownloadProgress((prev) => ({ ...prev, [url]: 5 }));
      let ok = false;
      try {
        ok = await downloadExternalTrackInApp(
          {
            url,
            kind: 'reciter',
            title: `سورة ${surahName}`,
            artist: reciter.name,
            subtitle: moshaf.name,
            meta: { reciterId: reciter.id, moshafId: moshaf.id, surahNumber },
          },
          (pct) => setDownloadProgress((prev) => ({ ...prev, [url]: pct }))
        );
      } catch (err) {
        console.warn('[RecitersPage] downloadExternalTrackInApp failed:', err);
        ok = false;
      } finally {
        setDownloadingUrls((prev) => {
          const next = { ...prev };
          delete next[url];
          return next;
        });
        setDownloadProgress((prev) => {
          const next = { ...prev };
          delete next[url];
          return next;
        });
      }
      if (ok) {
        triggerHaptic('medium', settings.hapticsEnabled);
        showToast(`تم تنزيل سورة ${surahName} داخل التطبيق وتعمل بدون إنترنت`, 'success');
      } else {
        showToast(`تعذّر تنزيل سورة ${surahName}. تحقق من الاتصال بالإنترنت.`, 'danger');
      }
    },
    [downloadingUrls, savedUrlSet, settings.hapticsEnabled, showToast]
  );

  const playSavedReciterTrack = useCallback(
    async (saved: SavedExternalTrack) => {
      const playlist: ExternalAudioTrack[] = savedTracks.map((s) => ({
        id: s.url,
        kind: 'reciter',
        title: s.title,
        artist: s.artist,
        subtitle: s.subtitle || 'مصحف محفوظ',
        url: s.url,
        sourceRoute: '/reciters',
        meta: {
          reciterId: Number(s.meta?.reciterId || 0),
          moshafId: Number(s.meta?.moshafId || 0),
          surahNumber: Number(s.meta?.surahNumber || 1),
        },
      }));
      const target = playlist.find((t) => t.url === saved.url);
      if (!target) return;
      await externalAudioEngine.playTrack(target, playlist, {
        onError: () => showToast('تعذّر تشغيل التلاوة المحفوظة.', 'warning'),
      });
    },
    [savedTracks, showToast]
  );

  const stepTrack = useCallback((direction: 1 | -1) => {
    externalAudioEngine.step(direction);
  }, []);

  const toggleStreamPlayPause = () => {
    externalAudioEngine.togglePlayPause();
  };

  const closeDockedPlayer = useCallback(() => {
    externalAudioEngine.stopAndClose();
  }, []);

  const handleSeek = (nextSec: number) => {
    externalAudioEngine.seek(nextSec);
  };

  const jumpBy = (deltaSec: number) => {
    externalAudioEngine.jumpBy(deltaSec);
  };

  const activeSurahMeta = activeStream
    ? SURAHS_META.find((s) => s.number === activeStream.surahNumber)
    : null;

  return (
    <div className={`min-h-dvh flex flex-col ${activeStream ? 'pb-36' : 'pb-12'}`}>

      <ScreenHeader
        title={selectedReciter ? selectedReciter.name : 'قُرّاء القرآن الكريم'}
        backTo={selectedReciter ? undefined : '/'}
        onBack={selectedReciter ? () => setSelectedReciterId(null) : undefined}
        action={
          <button
            type="button"
            onClick={() => void loadCatalog(true)}
            disabled={refreshing}
            aria-label="تحديث قائمة القُرّاء"
            className="w-9 h-9 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--primary)] flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
        {fromCache && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-md bg-[var(--surface)] border border-[var(--line)] text-xs text-[var(--ink-2)]">
            <WifiOff className="w-4 h-4 text-[var(--gold)] shrink-0" />
            <span>
              يتم عرض القائمة المحفوظة مؤقتًا. يتطلب البث الصوتي المباشر اتصالًا بالإنترنت.
            </span>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[var(--ink-2)]">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
            <p className="text-sm font-medium">جارٍ تحميل جميع القُرّاء والمصاحف أون لاين...</p>
          </div>
        ) : loadError && reciters.length === 0 ? (
          <EmptyState
            icon={<WifiOff className="w-6 h-6" />}
            title="تعذّر الاتصال بمكتبة القُرّاء"
            description={loadError}
            actionLabel="إعادة المحاولة"
            onAction={() => void loadCatalog(true)}
          />
        ) : selectedReciter && selectedMoshaf ? (
          <ReciterDetailView
            selectedReciter={selectedReciter}
            selectedMoshaf={selectedMoshaf}
            availableSurahs={availableSurahs}
            filteredSurahs={filteredSurahs}
            surahFilterQuery={surahFilterQuery}
            isFavorite={favoriteSet.has(selectedReciter.id)}
            activeStream={activeStream}
            isPlaying={isPlaying}
            isBuffering={isBuffering}
            savedUrlSet={savedUrlSet}
            downloadingUrls={downloadingUrls}
            downloadProgress={downloadProgress}
            digitsMode={settings.digitsMode}
            hapticsEnabled={settings.hapticsEnabled}
            onToggleFavorite={toggleFavorite}
            onSelectMoshaf={setSelectedMoshafId}
            onChangeSurahFilter={setSurahFilterQuery}
            onPlaySurah={(r, m, sNum) => void playSurah(r, m, sNum)}
            onDownloadSurah={(r, m, sNum, sName) => void handleDownloadSurah(r, m, sNum, sName)}
          />
        ) : (
          /* ===================== Reciters Catalog View ===================== */
          <div className="space-y-4">
            {/* Hero Stats */}
            <Surface variant="elevated" padding="md" className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--ink)]">
                  المكتبة الصوتية المباشرة للقرآن الكريم
                </h2>
                <p className="text-xs text-[var(--ink-2)]">
                  بث مباشر عالي الجودة بجميع الروايات والمصاحف المرتلة والمجودة والمعلمة
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                    {toArabicDigits(reciters.length, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">قارئ</div>
                </div>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--gold)]">
                    {toArabicDigits(totalMoshafs, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">مصحف</div>
                </div>
                <div className="h-7 w-px bg-[var(--line)]" aria-hidden="true" />
                <div className="text-center">
                  <div className="font-amiri text-xl font-bold text-[var(--primary)]">
                    {toArabicDigits(rewayaOptions.length, settings.digitsMode)}
                  </div>
                  <div className="text-[var(--ink-2)]">رواية</div>
                </div>
              </div>
            </Surface>

            {/* Recent Listening */}
            {history.length > 0 && !searchQuery && selectedRewaya === 'all' && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--ink-2)]">
                  آخر ما استمعت إليه
                </h3>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {history.slice(0, 6).map((item) => {
                    const surahMeta = SURAHS_META.find((s) => s.number === item.surahNumber);
                    const reciterObj = reciters.find((r) => r.id === item.reciterId);
                    const moshafObj = reciterObj?.moshaf.find((m) => m.id === item.moshafId);
                    if (!reciterObj || !moshafObj) return null;
                    return (
                      <button
                        key={`${item.reciterId}-${item.moshafId}-${item.surahNumber}`}
                        type="button"
                        onClick={() => {
                          openReciter(reciterObj, moshafObj.id);
                          playSurah(reciterObj, moshafObj, item.surahNumber);
                        }}
                        className="min-w-[180px] p-2.5 rounded-md bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] text-start shrink-0 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                            <Play className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--ink)] truncate">
                              {item.reciterName}
                            </p>
                            <p className="text-xs text-[var(--ink-2)] truncate">
                              سورة {surahMeta?.name || item.surahNumber}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search & Riwayah Filter */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم القارئ أو الرواية أو المصحف..."
                  aria-label="بحث في القُرّاء"
                  className="w-full min-h-[46px] ps-10 pe-10 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="مسح البحث"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-2)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                aria-label="تصفية حسب الرواية"
                value={
                  selectedRewaya === 'all' || selectedRewaya === 'favorites'
                    ? 'all'
                    : selectedRewaya
                }
                onChange={(e) => setSelectedRewaya(e.target.value)}
                className="min-h-[46px] px-3.5 rounded-md bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--primary)] focus:outline-none text-xs font-semibold text-[var(--ink)] sm:w-56"
              >
                <option value="all">جميع الروايات والمصاحف</option>
                {rewayaOptions.map((rw) => (
                  <option key={rw} value={rw}>
                    {rw}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <Chip active={selectedRewaya === 'all'} onClick={() => setSelectedRewaya('all')}>
                الكل ({toArabicDigits(reciters.length, settings.digitsMode)})
              </Chip>
              <Chip
                active={selectedRewaya === 'offline'}
                onClick={() => setSelectedRewaya('offline')}
                icon={<HardDrive className="w-3.5 h-3.5" />}
              >
                المحفوظة ({toArabicDigits(savedTracks.length, settings.digitsMode)})
              </Chip>
              <Chip
                active={selectedRewaya === 'favorites'}
                onClick={() => setSelectedRewaya('favorites')}
                icon={<Heart className="w-3.5 h-3.5" />}
              >
                المفضلة ({toArabicDigits(favorites.length, settings.digitsMode)})
              </Chip>
              {['حفص عن عاصم', 'ورش عن نافع', 'قالون عن نافع', 'مجود', 'معلم'].map((label) => (
                <Chip
                  key={label}
                  active={selectedRewaya === label}
                  onClick={() => setSelectedRewaya(selectedRewaya === label ? 'all' : label)}
                >
                  {label}
                </Chip>
              ))}
            </div>

            {/* Saved Offline Tracks OR Reciters Grid */}
            {selectedRewaya === 'offline' ? (
              savedTracks.length === 0 ? (
                <EmptyState
                  icon={<HardDrive className="w-6 h-6" />}
                  title="لا توجد تلاوات محفوظة بعد"
                  description="افتح أي قارئ واضغط زر التنزيل بجانب السورة لحفظها وتشغيلها داخل التطبيق بدون إنترنت."
                  actionLabel="عرض القُرّاء"
                  onAction={() => setSelectedRewaya('all')}
                />
              ) : (
                <div className="space-y-2">
                  {savedTracks.map((saved) => {
                    const isCurrent = activeStream?.url === saved.url;
                    const isTrackPlaying = isCurrent && isPlaying;
                    return (
                      <Surface
                        key={saved.url}
                        padding="sm"
                        className={`flex items-center justify-between gap-2.5 ${
                          isCurrent ? 'border-[var(--primary)] bg-[var(--primary-tint)]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void playSavedReciterTrack(saved)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                        >
                          <span className="w-10 h-10 rounded-md bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                            {isTrackPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </span>
                          <div className="min-w-0">
                            <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
                              {saved.title}
                            </p>
                            <p className="text-xs text-[var(--ink-2)] truncate">
                              {saved.artist}{saved.subtitle ? ` · ${saved.subtitle}` : ''}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void removeExternalTrackInApp(saved.url)
                              .then(() => {
                                showToast(`تم حذف ${saved.title} من التنزيلات`, 'info');
                              })
                              .catch((err) => {
                                console.warn('[RecitersPage] remove saved track failed:', err);
                                showToast(`تعذّر حذف ${saved.title} الآن.`, 'danger');
                              });
                          }}
                          aria-label={`حذف ${saved.title}`}
                          className="w-9 h-9 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--danger)] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Surface>
                    );
                  })}
                </div>
              )
            ) : filteredReciters.length === 0 ? (
              <EmptyState
                icon={<Volume2 className="w-6 h-6" />}
                title={
                  selectedRewaya === 'favorites'
                    ? 'لا يوجد قُرّاء في المفضلة بعد'
                    : 'لم يُعثر على قارئ مطابق'
                }
                description={
                  selectedRewaya === 'favorites'
                    ? 'اضغط على أيقونة القلب بجانب أي قارئ للوصول السريع إلى تلاواته.'
                    : 'جرّب البحث باسم آخر أو عرض جميع الروايات.'
                }
                actionLabel="عرض جميع القُرّاء"
                onAction={() => {
                  setSearchQuery('');
                  setSelectedRewaya('all');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredReciters.map((reciter) => {
                  const isFav = favoriteSet.has(reciter.id);
                  const maxSurahs = Math.max(...reciter.moshaf.map((m) => m.surah_total || 0), 0);
                  return (
                    <Surface
                      key={reciter.id}
                      padding="sm"
                      className="flex items-center justify-between gap-2.5 hover:border-[var(--primary)] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => openReciter(reciter)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                      >
                        <span className="w-11 h-11 rounded-md bg-[var(--primary-tint)] text-[var(--primary)] font-amiri text-xl font-bold flex items-center justify-center shrink-0">
                          {reciter.letter || reciter.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[var(--ink)] truncate">
                            {reciter.name}
                          </h3>
                          <p className="text-xs text-[var(--ink-2)] truncate mt-0.5 tabular-nums">
                            {reciter.moshaf.length > 1
                              ? `${toArabicDigits(reciter.moshaf.length, settings.digitsMode)} مصاحف`
                              : reciter.moshaf[0]?.name}
                            {maxSurahs > 0
                              ? ` · ${toArabicDigits(maxSurahs, settings.digitsMode)} سورة`
                              : ''}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(reciter.id, e)}
                        aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        aria-pressed={isFav}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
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
          </div>
        )}
      </div>

      {activeStream && (
        <RecitersDockedPlayer
          activeStream={activeStream}
          activeSurahName={activeSurahMeta?.name || String(activeStream.surahNumber)}
          isPlayingOffline={isPlayingOffline}
          isPlaying={isPlaying}
          isBuffering={isBuffering}
          autoPlayNext={autoPlayNext}
          playbackRate={playbackRate}
          currentTime={currentTime}
          duration={duration}
          digitsMode={settings.digitsMode}
          onStepTrack={stepTrack}
          onTogglePlayPause={toggleStreamPlayPause}
          onToggleAutoPlayNext={() => externalAudioEngine.setAutoPlayNext(!autoPlayNext)}
          onChangePlaybackRate={(rate) => externalAudioEngine.setPlaybackRate(rate)}
          onClose={closeDockedPlayer}
          onSeek={handleSeek}
          onJumpBy={jumpBy}
        />
      )}
    </div>
  );
};
