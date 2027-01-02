import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { onAuthStateChanged } from 'firebase/auth';
import { SplashScreen } from './components/SplashScreen';
import type { SettingsState } from './types';
import {
  auth,
  completeGoogleRedirectLogin,
  ensureUserProfile,
  incrementRecitationListenCount,
  subscribeToAdhanVoices,
  subscribeToCurrentUserRole,
  subscribeToMakerConfig,
  subscribeToRecitations,
  subscribeToReciterProfile,
} from './services/firebase';
import { pullAndMergeUserCloudData, pushUserCloudData } from './services/userSync';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  getCachedAudioUrl,
  removeCachedAudio,
} from './services/audioCache';
import { downloadManager } from './services/downloadManager';
import {
  isFirestoreAudioUrl,
  resolvePlayableFirestoreAudioUrl,
} from './services/firestoreAudioStore';
import {
  extractGoogleDriveFileId,
  getGoogleDrivePlaybackCandidates,
} from './services/googleDriveStore';
import { fetchRecitationsVersionManifest } from './services/mediaUpload';
import {
  dismissRecitationUpdates,
  findPendingRecitationUpdates,
  markRecitationUpdated,
  seedInitialAcknowledgedRecitations,
} from './services/recitationUpdates';
import { SURAHS_META, getSurahMeta, getSurahVerses } from './data/quranData';
import {
  analyzeAudioBlob,
  buildAssistedWordTimings,
  buildSmartEstimatedTiming,
  refineTimingWithSilenceValleys,
} from './utils/quranSync';
import {
  LOCAL_AZKAR_AUDIO,
  resolveAdhanVoiceForPrayer,
} from './data/adhanVoices';
import { audioEngine, externalAudioEngine, syncEngine } from './engines';
import { adhanEngine } from './services/adhanEngine';
import { Capacitor } from '@capacitor/core';
import {
  clearMediaSession,
  registerNativeAppUrlListener,
  registerNativeBackListener,
  updateMediaSession,
} from './platform';
import { reportAppError, subscribeToOwnerErrorReports } from './services/errorReporter';
import { getLegalFontOption } from './services/legalConfig';
import {
  PRAYER_LABELS,
  PRE_ADHAN_LEAD_MS,
  attachAdhanNotificationActionListener,
  buildSkipPrayerKey,
  isPrayerSkipped,
  markPrayerSkipped,
  notifySystemEvent,
  planRollingNotifications,
  pushInboxNotification,
  schedulePreAdhanReminder10m,
  scheduleSnoozedAdhanNotification,
  triggerWebAdhanNotification,
} from './services/notificationPlanner';
import {
  isAndroidNative,
  setNativeDoublePowerSilenceEnabled,
  stopNativeAdhan,
} from './services/nativeAdhan';
import { attachPowerSilenceListener } from './services/powerButtonSilence';
import {
  checkForLightweightUpdate,
  isAppUpdateCheckApplicable,
  markAppUpdateNotified,
  shouldNotifyForAppUpdate,
  type UpdateEvaluation,
} from './services/appUpdateChecker';
import {
  getPrayerTimes,
  getResolvedCityFromPrefs,
  loadStoredPrayerPrefs,
} from './services/prayerTimes';
import { getThemeAppIcon, syncDynamicAppIcon } from './utils/dynamicAppIcon';
import {
  parseIncomingDeepLinkToRoute,
  parseUniversalShareParams,
} from './utils/universalShare';
import { applySakinaTheme } from './design/theme';
import { ErrorBoundary } from './design/ui';
import { AppShell } from './components/layout';
import {
  useDownloadsStore,
  usePlayerStore,
  useUiStore,
  useUserDataStore,
} from './stores';
import { OnboardingSheet, type TourRole } from './components/OnboardingSheet';
import { SleepOverlay } from './components/SleepOverlay';
import { AuthSheet } from './components/AuthSheet';
import { LogoutSheet } from './components/LogoutSheet';
import { LegalSheet } from './components/LegalSheet';
import { AppShareSheet } from './components/AppShareSheet';
import { NotificationPromptSheet } from './components/NotificationPromptSheet';
import { RecitationUpdateBanner } from './components/RecitationUpdateBanner';
import { AppUpdateModal } from './components/AppUpdateModal';
import { ConfirmSheetHost } from './components/ConfirmSheet';
import { EmailVerificationGate } from './components/EmailVerificationGate';
import { WhatsNewModal } from './components/WhatsNewModal';
import { closeTopOverlay } from './utils/overlayStack';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { HomePage } from './pages/HomePage';
import { MorePage } from './pages/MorePage';
const NowPlayingPage = lazyWithRetry(() =>
  import('./pages/NowPlayingPage').then((m) => ({ default: m.NowPlayingPage }))
);
const ReaderPage = lazyWithRetry(() =>
  import('./pages/ReaderPage').then((m) => ({ default: m.ReaderPage }))
);
const QuranIndexPage = lazyWithRetry(() =>
  import('./pages/QuranIndexPage').then((m) => ({ default: m.QuranIndexPage }))
);
const PrayerTimesPage = lazyWithRetry(() =>
  import('./pages/PrayerTimesPage').then((m) => ({ default: m.PrayerTimesPage }))
);
const QiblaPage = lazyWithRetry(() =>
  import('./features/prayer/QiblaPage').then((m) => ({ default: m.QiblaPage }))
);
const MonthlyPrayerPage = lazyWithRetry(() =>
  import('./features/prayer/MonthlyPrayerPage').then((m) => ({ default: m.MonthlyPrayerPage }))
);
const AzkarPage = lazyWithRetry(() =>
  import('./pages/AzkarPage').then((m) => ({ default: m.AzkarPage }))
);
const DuasPage = lazyWithRetry(() =>
  import('./pages/DuasPage').then((m) => ({ default: m.DuasPage }))
);
const HadithPage = lazyWithRetry(() =>
  import('./pages/HadithPage').then((m) => ({ default: m.HadithPage }))
);
const TafsirPage = lazyWithRetry(() =>
  import('./pages/TafsirPage').then((m) => ({ default: m.TafsirPage }))
);
const BooksPage = lazyWithRetry(() =>
  import('./pages/BooksPage').then((m) => ({ default: m.BooksPage }))
);
const RecitersPage = lazyWithRetry(() =>
  import('./pages/RecitersPage').then((m) => ({ default: m.RecitersPage }))
);
const NasheedsPage = lazyWithRetry(() =>
  import('./pages/NasheedsPage').then((m) => ({ default: m.NasheedsPage }))
);
const IslamiyatPage = lazyWithRetry(() =>
  import('./pages/IslamiyatPage').then((m) => ({ default: m.IslamiyatPage }))
);
const TasbeehPage = lazyWithRetry(() =>
  import('./pages/TasbeehPage').then((m) => ({ default: m.TasbeehPage }))
);
const ReelsPage = lazyWithRetry(() =>
  import('./pages/ReelsPage').then((m) => ({ default: m.ReelsPage }))
);
const SettingsPage = lazyWithRetry(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AboutPage = lazyWithRetry(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const StudioPage = lazyWithRetry(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const SyncStudioPage = lazyWithRetry(() =>
  import('./pages/SyncStudioPage').then((m) => ({ default: m.SyncStudioPage }))
);
const OwnerPage = lazyWithRetry(() =>
  import('./pages/OwnerPage').then((m) => ({ default: m.OwnerPage }))
);
const SharedAyahPage = lazyWithRetry(() =>
  import('./pages/SharedAyahPage').then((m) => ({ default: m.SharedAyahPage }))
);
const SharedContentPage = lazyWithRetry(() =>
  import('./pages/SharedContentPage').then((m) => ({ default: m.SharedContentPage }))
);
const LegalPage = lazyWithRetry(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const AuthActionPage = lazyWithRetry(() =>
  import('./pages/AuthActionPage').then((m) => ({ default: m.AuthActionPage }))
);
const SyncStudioWorkspace = lazyWithRetry(() =>
  import('./components/SyncStudioOverlay').then((m) => ({ default: m.SyncStudioWorkspace }))
);

const NOTIF_PROMPT_DISMISSED_KEY = 'fareed_notif_prompt_dismissed_at_v1';
const SPLASH_SEEN_KEY = 'fareed_splash_seen_v1';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const favorites = useUserDataStore((s) => s.favorites);
  const bookmarks = useUserDataStore((s) => s.bookmarks);
  const history = useUserDataStore((s) => s.history);
  const setUser = useUserDataStore((s) => s.setUser);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const recordHistory = useUserDataStore((s) => s.recordHistory);
  const replaceUserData = useUserDataStore((s) => s.replaceUserData);

  const recitations = usePlayerStore((s) => s.recitations);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const adhanVoices = usePlayerStore((s) => s.adhanVoices);
  const selectedAdhanVoiceId = usePlayerStore((s) => s.selectedAdhanVoiceId);
  const selectedSurahNumber = usePlayerStore((s) => s.selectedSurahNumber);
  const resolvedAudioUrl = usePlayerStore((s) => s.resolvedAudioUrl);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const sleepTimer = usePlayerStore((s) => s.sleepTimer);
  const abLoop = usePlayerStore((s) => s.abLoop);

  const setRecitations = usePlayerStore((s) => s.setRecitations);
  const setReciterProfile = usePlayerStore((s) => s.setReciterProfile);
  const setMakerConfig = usePlayerStore((s) => s.setMakerConfig);
  const setAdhanVoices = usePlayerStore((s) => s.setAdhanVoices);
  const setSelectedSurahNumber = usePlayerStore((s) => s.setSelectedSurahNumber);
  const setDeepLinkAyah = usePlayerStore((s) => s.setDeepLinkAyah);
  const setResolvedAudioUrl = usePlayerStore((s) => s.setResolvedAudioUrl);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setDurationSec = usePlayerStore((s) => s.setDurationSec);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const clearSleepTimer = usePlayerStore((s) => s.clearSleepTimer);
  const clearAbLoop = usePlayerStore((s) => s.clearAbLoop);

  const refreshDownloadStats = useDownloadsStore((s) => s.refreshStats);

  const authSheetOpen = useUiStore((s) => s.authSheetOpen);
  const logoutModalOpen = useUiStore((s) => s.logoutModalOpen);
  const legalDoc = useUiStore((s) => s.legalDoc);
  const syncModalRec = useUiStore((s) => s.syncModalRecitation);
  const onboardingOpen = useUiStore((s) => s.onboardingOpen);
  const showToast = useUiStore((s) => s.showToast);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const setLogoutModalOpen = useUiStore((s) => s.setLogoutModalOpen);
  const setLegalDoc = useUiStore((s) => s.setLegalDoc);
  const setSyncModalRec = useUiStore((s) => s.setSyncModalRecitation);
  const setOnboardingOpen = useUiStore((s) => s.setOnboardingOpen);

  const [isRepeatSplashVisit] = useState(() => {
    try {
      return localStorage.getItem(SPLASH_SEEN_KEY) === '1';
    } catch (err) {
      console.warn('[App] failed to read splash seen flag:', err);
      return false;
    }
  });
  const [showSplash, setShowSplash] = useState(
    () => !(typeof window !== 'undefined' && window.location.pathname.includes('/auth/action'))
  );
  const handleDismissSplash = useCallback(() => {
    try {
      localStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch (err) {
      console.warn('[App] failed to persist splash seen flag:', err);
    }
    setShowSplash(false);
  }, []);
  const [roleTourOverride, setRoleTourOverride] = useState<TourRole | null>(null);
  const [notifPromptOpen, setNotifPromptOpen] = useState(false);
  const [appUpdateModal, setAppUpdateModal] = useState<UpdateEvaluation | null>(null);
  const notifCheckedRef = useRef(false);
  const appUpdateCheckedRef = useRef(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const pendingAutoPlayRef = useRef(false);
  const listenedSessionSetRef = useRef<Set<string>>(new Set());
  const lastHistorySaveAtRef = useRef<number>(0);

  const downloadTasks = useDownloadsStore((s) => s.tasks);
  const downloadMetadata = useDownloadsStore((s) => s.metadata);
  const [updateCheckTick, setUpdateCheckTick] = useState(0);
  const [updateBannerDismissedTick, setUpdateBannerDismissedTick] = useState(0);
  const [isBatchUpdating, setIsBatchUpdating] = useState(false);
  const lastServerManifestVersionRef = useRef<number>(0);

  // Initialize URL query deep links once (?surah=&ayah=, ?type=video/nasheed/dua/azkar/surah/link/reel)
  const handledInitialDeepLinkRef = useRef(false);
  useEffect(() => {
    if (handledInitialDeepLinkRef.current) return;
    handledInitialDeepLinkRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    const parsed = parseUniversalShareParams(params);

    if (parsed?.type === 'ayah') {
      setSelectedSurahNumber(parsed.surahNumber);
      setDeepLinkAyah(parsed.ayahNumber);
      if (!pathname.startsWith('/read/') && !pathname.startsWith('/ayah/')) {
        navigate(`/ayah/${parsed.surahNumber}/${parsed.ayahNumber}`, { replace: true });
      }
      return;
    }

    if (parsed?.type === 'reel') {
      if (!pathname.startsWith('/reels')) {
        navigate(`/reels?id=${encodeURIComponent(parsed.id)}`, { replace: true });
      }
      return;
    }

    if (parsed) {
      if (parsed.type === 'surah') {
        setSelectedSurahNumber(parsed.surahNumber);
      }
      if (!pathname.startsWith('/shared')) {
        navigate(`/shared${window.location.search}`, { replace: true });
      }
      return;
    }

    const s = Number(params.get('surah'));
    const a = Number(params.get('ayah'));
    if (Number.isInteger(s) && s >= 1 && s <= 114) {
      setSelectedSurahNumber(s);
    }
    if (Number.isInteger(a) && a >= 1) {
      setDeepLinkAyah(a);
    }
  }, [setSelectedSurahNumber, setDeepLinkAyah, navigate]);

  // Listen for native Android/iOS cold-start & warm-resume deep links (App Links & custom scheme)
  useEffect(() => {
    return registerNativeAppUrlListener((rawUrl) => {
      const targetRoute = parseIncomingDeepLinkToRoute(rawUrl);
      if (!targetRoute) return;
      const ayahMatch = targetRoute.match(/^\/ayah\/(\d+)\/(\d+)$/);
      if (ayahMatch) {
        setSelectedSurahNumber(Number(ayahMatch[1]));
        setDeepLinkAyah(Number(ayahMatch[2]));
      }
      navigate(targetRoute, { replace: false });
    });
  }, [navigate, setSelectedSurahNumber, setDeepLinkAyah]);

  // Apply Sakina theme and watch system theme changes when mode === 'system'
  useEffect(() => {
    applySakinaTheme(settings.theme);
    if (settings.theme !== 'system' && settings.theme !== 'living_horizon') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => applySakinaTheme(settings.theme);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [settings.theme]);

  // Online/offline watcher
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Permissions are requested strictly on demand (never auto-popped after 4.5s — B14 / N4).
  useEffect(() => {
    notifCheckedRef.current = true;
  }, []);

  // Preload only the two lightest core tabs during idle time to keep RAM lean;
  // all other routes prefetch on user intent (hover/touch/focus) via routePrefetch.
  useEffect(() => {
    const prefetchCore = () => {
      void import('./pages/QuranIndexPage');
      void import('./pages/NowPlayingPage');
    };
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetchCore, { timeout: 2600 });
      return () => {
        win.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(prefetchCore, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Startup check forcing update notifications on native/desktop apps only (web updates on refresh)
  useEffect(() => {
    if (!isAppUpdateCheckApplicable() || showSplash || isOffline || appUpdateCheckedRef.current) {
      return;
    }
    appUpdateCheckedRef.current = true;

    const timer = window.setTimeout(async () => {
      try {
        const res = await checkForLightweightUpdate();
        const ev = res.evaluation;
        if (!res.ok || !ev || ev.status === 'up_to_date') return;

        // Always surface mandatory updates immediately; notify all older versions too.
        const shouldNotify =
          Boolean(ev.mandatory) || shouldNotifyForAppUpdate(ev.latestVersionCode, ev.latestVersionName);
        if (shouldNotify) {
          markAppUpdateNotified(ev.latestVersionCode, ev.latestVersionName);
          const body = ev.releaseNotes
            ? `${ev.message} — ${ev.releaseNotes}`
            : ev.message;

          void notifySystemEvent(
            ev.mandatory ? 'تحديث إلزامي متوفر للتطبيق' : 'يتوفر تحديث جديد للتطبيق',
            body,
            {
              tag: `fareed-app-update-${ev.latestVersionCode}`,
              silent: false,
              addToInbox: true,
              onClick: () => setAppUpdateModal(ev),
            }
          );
          setAppUpdateModal(ev);
        }
      } catch {
        // Silent background check failure
      }
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [isOffline, showSplash]);

  // Firebase subscriptions
  const syncedUidRef = useRef<string | null>(null);
  const authSessionSeqRef = useRef<number>(0);

  useEffect(() => {
    let unsubRole: (() => void) | null = null;
    completeGoogleRedirectLogin()
      .then((profile) => {
        if (profile && authSessionSeqRef.current === 0) setUser(profile);
      })
      .catch((err) => {
        console.warn('[App] completeGoogleRedirectLogin failed:', err);
      });

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      const mySeq = ++authSessionSeqRef.current;
      if (unsubRole) {
        unsubRole();
        unsubRole = null;
      }
      if (fbUser && !fbUser.isAnonymous) {
        const providerId = fbUser.providerData?.[0]?.providerId;
        if (providerId === 'password' && !fbUser.emailVerified) {
          // Do not enter app or call ensureUserProfile until email is verified (A1/B9)
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'مستخدم جديد',
            photoURL: fbUser.photoURL,
            role: 'listener',
            emailVerified: false,
            providerId: 'password',
            createdAt: Date.now(),
          });
          return;
        }
        const profile = await ensureUserProfile(fbUser);
        if (authSessionSeqRef.current !== mySeq) return;
        setUser(profile);
        unsubRole = subscribeToCurrentUserRole(fbUser, (nextRole) => {
          if (authSessionSeqRef.current !== mySeq) return;
          const current = useUserDataStore.getState().user;
          if (current && current.uid === fbUser.uid && current.role !== nextRole) {
            useUserDataStore.getState().setUser({ ...current, role: nextRole });
          }
        });
        if (syncedUidRef.current !== fbUser.uid) {
          syncedUidRef.current = fbUser.uid;
          const localSnap = useUserDataStore.getState();
          const merged = await pullAndMergeUserCloudData(fbUser.uid, {
            settings: localSnap.settings,
            favorites: localSnap.favorites,
            bookmarks: localSnap.bookmarks,
            history: localSnap.history,
          });
          if (authSessionSeqRef.current !== mySeq) return;
          replaceUserData(merged);
        }
      } else {
        syncedUidRef.current = null;
        setUser(null);
      }
    });

    const unsubRecs = subscribeToRecitations(setRecitations);
    const unsubProfile = subscribeToReciterProfile(setReciterProfile);
    const unsubMaker = subscribeToMakerConfig(setMakerConfig);
    const unsubAdhan = subscribeToAdhanVoices(setAdhanVoices);

    return () => {
      authSessionSeqRef.current += 1;
      if (unsubRole) unsubRole();
      unsubAuth();
      unsubRecs();
      unsubProfile();
      unsubMaker();
      unsubAdhan();
    };
  }, [setUser, setRecitations, setReciterProfile, setMakerConfig, setAdhanVoices, replaceUserData]);

  // Apply the Owner-approved Quran display font globally to --font-quran so every screen honors it immediately
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const fontOpt = getLegalFontOption(makerConfig.readingFontFamily || 'amiri_quran');
    document.documentElement.style.setProperty('--font-quran', fontOpt.cssFamily);
  }, [makerConfig.readingFontFamily]);

  // Live urgent error alert notifier strictly for the Owner account
  const seenOwnerErrorIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (user?.role !== 'owner') {
      seenOwnerErrorIdsRef.current = null;
      return;
    }
    return subscribeToOwnerErrorReports((reports) => {
      const openReports = reports.filter((r) => r.status !== 'resolved');
      if (seenOwnerErrorIdsRef.current === null) {
        seenOwnerErrorIdsRef.current = new Set(openReports.map((r) => r.id));
        return;
      }
      const newlyArrived = openReports.filter(
        (r) => !seenOwnerErrorIdsRef.current!.has(r.id)
      );
      openReports.forEach((r) => seenOwnerErrorIdsRef.current!.add(r.id));
      if (newlyArrived.length > 0) {
        const latest = newlyArrived[0];
        const title =
          latest.severity === 'critical'
            ? 'تنبيه عاجل: عطل حرج في التطبيق'
            : 'تنبيه هام: خطأ تشغيل جديد';
        void notifySystemEvent(title, latest.message, {
          tag: `fareed-owner-err-${latest.id}`,
          addToInbox: true,
          onClick: () => navigate('/owner'),
        });
        showToast(`${title}: ${latest.message.slice(0, 72)}`, 'danger', 9000, {
          label: 'فتح الديوان',
          onClick: () => navigate('/owner'),
        });
      }
    });
  }, [user?.role, navigate, showToast]);

  // Trigger tailored role tour once per signed-in (uid, role) for owner & reader
  useEffect(() => {
    if (showSplash || !user?.uid) return;
    const role: TourRole | null =
      user.role === 'owner' ? 'owner' : user.role === 'reader' ? 'reader' : null;
    if (!role) return;
    const key = `fareed_role_tour_seen_v1_${role}_${user.uid}`;
    let seen = false;
    try {
      seen = localStorage.getItem(key) === '1';
    } catch {
      seen = false;
    }
    if (!seen) {
      try {
        localStorage.setItem(key, '1');
      } catch (err) {
        console.warn('[App] failed to persist role tour flag:', err);
      }
      const t = window.setTimeout(() => {
        setRoleTourOverride(role);
        setOnboardingOpen(true);
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [showSplash, user?.uid, user?.role, setOnboardingOpen]);

  // Native notification action buttons & foreground Adhan trigger
  const triggeredPrayersRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const detach = attachAdhanNotificationActionListener({
      onPlayPrayer: (label, explicitKey) => {
        const { adhanVoices, selectedAdhanVoiceId } = usePlayerStore.getState();
        const prefs = loadStoredPrayerPrefs();
        const prayerKey =
          explicitKey === 'fajr' ||
          explicitKey === 'dhuhr' ||
          explicitKey === 'asr' ||
          explicitKey === 'maghrib' ||
          explicitKey === 'isha'
            ? explicitKey
            : label.includes('الفجر')
              ? 'fajr'
              : label.includes('العصر')
                ? 'asr'
                : label.includes('المغرب')
                  ? 'maghrib'
                  : label.includes('العشاء')
                    ? 'isha'
                    : 'dhuhr';
        const active = resolveAdhanVoiceForPrayer(adhanVoices, selectedAdhanVoiceId, prayerKey, prefs.prayerVoiceIds);
        void adhanEngine.playAdhan(active, { label });
      },
      onStopAdhan: () => {
        adhanEngine.stop();
        showToast('تم إيقاف الأذان.', 'info');
      },
      onSnoozeAdhan: (label, minutes, explicitKey) => {
        adhanEngine.stop();
        void scheduleSnoozedAdhanNotification(label, minutes, () => {
          const { adhanVoices, selectedAdhanVoiceId } = usePlayerStore.getState();
          const prefs = loadStoredPrayerPrefs();
          const prayerKey =
            explicitKey === 'fajr' ||
            explicitKey === 'dhuhr' ||
            explicitKey === 'asr' ||
            explicitKey === 'maghrib' ||
            explicitKey === 'isha'
              ? explicitKey
              : label.includes('الفجر')
                ? 'fajr'
                : label.includes('العصر')
                  ? 'asr'
                  : label.includes('المغرب')
                    ? 'maghrib'
                    : label.includes('العشاء')
                      ? 'isha'
                      : 'dhuhr';
          const active = resolveAdhanVoiceForPrayer(adhanVoices, selectedAdhanVoiceId, prayerKey, prefs.prayerVoiceIds);
          void adhanEngine.playAdhan(active, { label: `تذكير: ${label}` });
        }).then((res) => {
          showToast(res.message, res.ok ? 'success' : 'warning');
        });
      },
      onSkipPrayer: (label) => {
        showToast(`تم تخطي ${label} لهذه المرة فقط.`, 'info', 4500);
      },
      onRemindPreAdhan10m: (label, prayerKey, skipKey) => {
        const key = prayerKey || 'dhuhr';
        const effectiveSkipKey = skipKey || buildSkipPrayerKey(Date.now(), key);
        void schedulePreAdhanReminder10m(label, key, effectiveSkipKey, () => {
          void notifySystemEvent(
            `تذكير: ${label}`,
            'هل ترغب في تخطي أذان هذه الصلاة أم إبقاؤه مفعّلًا؟',
            { tag: `fareed-pre-adhan-${effectiveSkipKey}`, addToInbox: true }
          );
          showToast(`تذكير: ${label}`, 'info', 9000, {
            label: 'تخطي الأذان',
            onClick: () => {
              markPrayerSkipped(effectiveSkipKey);
              showToast(`تم تخطي ${label} لهذه المرة.`, 'info');
            },
          });
        }).then((res) => {
          showToast(res.message, res.ok ? 'success' : 'warning');
        });
      },
      onOpenPrayer: () => {
        navigate('/prayer');
      },
    });
    return detach;
  }, [navigate, showToast]);

  // Sync double-press Power silence preference to native Android & listen across platforms
  useEffect(() => {
    const enabled = settings.doublePowerSilenceEnabled !== false;
    void setNativeDoublePowerSilenceEnabled(enabled);

    return attachPowerSilenceListener({
      enabled,
      onSilence: (reason) => {
        let stoppedAny = false;
        try {
          if (usePlayerStore.getState().isPlaying || audioEngine.isPlaying()) {
            stoppedAny = true;
          }
          audioEngine.pause();
          usePlayerStore.getState().setIsPlaying(false);
        } catch (err) {
          console.warn('[App] power silence failed for audioEngine:', err);
        }
        try {
          if (externalAudioEngine.getSnapshot().isPlaying) {
            stoppedAny = true;
          }
          externalAudioEngine.pause();
        } catch (err) {
          console.warn('[App] power silence failed for externalAudioEngine:', err);
        }
        try {
          if (adhanEngine.getState().isPlaying || reason === 'native-power') {
            stoppedAny = true;
          }
          adhanEngine.stop();
          void stopNativeAdhan();
        } catch (err) {
          console.warn('[App] power silence failed for adhanEngine:', err);
        }
        try {
          document.querySelectorAll('audio, video').forEach((node) => {
            const media = node as HTMLMediaElement;
            if (!media.paused && !media.ended) {
              media.pause();
              stoppedAny = true;
            }
          });
        } catch (err) {
          console.warn('[App] power silence failed for DOM media:', err);
        }
        if (stoppedAny) {
          showToast('تم إيقاف الصوت فورًا.', 'info', 2500);
        }
      },
    });
  }, [settings.doublePowerSilenceEnabled, showToast]);

  // Preload active non-Fajr Adhan voice so playback starts instantaneously (0ms delay)
  useEffect(() => {
    const prefs = loadStoredPrayerPrefs();
    const activeVoice = resolveAdhanVoiceForPrayer(adhanVoices, selectedAdhanVoiceId, 'dhuhr', prefs.prayerVoiceIds);
    adhanEngine.preloadVoice(activeVoice);
  }, [adhanVoices, selectedAdhanVoiceId]);

  // Silently keep native Android/iOS alarms synced whenever notification prefs or chosen Muezzin changes
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!settings.notifAdhan && !settings.notifAzkarMorning && !settings.notifAzkarEvening) return;
    const t = window.setTimeout(() => {
      const prefs = loadStoredPrayerPrefs();
      void planRollingNotifications({
        enabledPrayers: settings.notifAdhan ? prefs.enabledPrayers : {},
        azkarMorning: settings.notifAzkarMorning,
        azkarEvening: settings.notifAzkarEvening,
        silent: true,
      });
    }, 800);
    return () => window.clearTimeout(t);
  }, [
    settings.notifAdhan,
    settings.notifAzkarMorning,
    settings.notifAzkarEvening,
    selectedAdhanVoiceId,
  ]);

  useEffect(() => {
    if (!settings.notifAdhan && !settings.notifAzkarMorning && !settings.notifAzkarEvening) return;

    const checkPrayerAndAzkarNow = () => {
      // Battery saver: pause polling ticks while app/tab is hidden
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const prefs = loadStoredPrayerPrefs();
        const city = getResolvedCityFromPrefs(prefs);
        const lat = prefs.customCoords ? prefs.customCoords.lat : city.latitude;
        const lng = prefs.customCoords ? prefs.customCoords.lng : city.longitude;
        const tz = prefs.customCoords ? prefs.customCoords.timeZone : city.timeZone;
        const now = new Date();
        const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

        // On native Android, exact AlarmManager already delivers Adhan notifications reliably
        if (settings.notifAdhan && !isAndroidNative()) {
          const pt = getPrayerTimes(
            lat,
            lng,
            prefs.method || city.method,
            tz,
            prefs.madhab,
            prefs.offsets,
            'arabic',
            now
          );
          const prayerKeys = Object.keys(PRAYER_LABELS) as Array<keyof typeof PRAYER_LABELS>;

          for (const key of prayerKeys) {
            if (!prefs.enabledPrayers[key]) continue;
            const fireTs = pt.timestamps[key];
            const skipKey = buildSkipPrayerKey(fireTs, key);
            const untilMs = fireTs - now.getTime();
            const preDedupeKey = `pre_${skipKey}`;

            // Foreground 10-minute pre-Adhan warning with Skip or Remind-in-10m action
            if (
              untilMs > 9 * 60_000 &&
              untilMs <= PRE_ADHAN_LEAD_MS &&
              !isPrayerSkipped(skipKey) &&
              !triggeredPrayersRef.current.has(preDedupeKey)
            ) {
              triggeredPrayersRef.current.add(preDedupeKey);
              const preTitle = `باقي ١٠ دقائق على ${PRAYER_LABELS[key]}`;
              void notifySystemEvent(
                preTitle,
                `${city.name} · يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير بعد ١٠ دقائق`,
                {
                  tag: `fareed-pre-adhan-${skipKey}`,
                  silent: false,
                  addToInbox: true,
                  onClick: () => navigate('/prayer'),
                }
              );
              showToast(preTitle, 'info', 10000, {
                label: 'تخطي الأذان',
                onClick: () => {
                  markPrayerSkipped(skipKey);
                  showToast(`تم تخطي ${PRAYER_LABELS[key]} لهذه المرة فقط.`, 'info');
                },
              });
            }

            const diffMs = now.getTime() - fireTs;
            const dedupeKey = `${dateKey}_${key}`;
            if (diffMs >= 0 && diffMs < 60_000 && !triggeredPrayersRef.current.has(dedupeKey)) {
              triggeredPrayersRef.current.add(dedupeKey);
              if (isPrayerSkipped(skipKey)) {
                return;
              }
              const label = `حان وقت ${PRAYER_LABELS[key]}`;
              const { adhanVoices: liveVoices, selectedAdhanVoiceId: liveId } = usePlayerStore.getState();
              const activeVoice = resolveAdhanVoiceForPrayer(liveVoices, liveId, key, prefs.prayerVoiceIds);
              pushInboxNotification(label, `${city.name} · ${activeVoice.name}`);
              void triggerWebAdhanNotification(label, `${city.name} · حيّ على الصلاة`, {
                onClick: () => navigate('/prayer'),
              });
              void adhanEngine.playAdhan(activeVoice, { label });
              return;
            }
          }
        }

        // Foreground silent text-only Azkar reminders (no spoken audio alarms)
        const hh = now.getHours();
        const mm = now.getMinutes();
        if (settings.notifAzkarMorning && hh === 6 && mm === 30) {
          const dedupeKey = `${dateKey}_azkar_morning`;
          if (!triggeredPrayersRef.current.has(dedupeKey)) {
            triggeredPrayersRef.current.add(dedupeKey);
            pushInboxNotification(LOCAL_AZKAR_AUDIO.morning.title, LOCAL_AZKAR_AUDIO.morning.body);
            void triggerWebAdhanNotification(
              LOCAL_AZKAR_AUDIO.morning.title,
              LOCAL_AZKAR_AUDIO.morning.body,
              { onClick: () => navigate(LOCAL_AZKAR_AUDIO.morning.route) }
            );
            return;
          }
        }
        if (settings.notifAzkarEvening && hh === 17 && mm === 15) {
          const dedupeKey = `${dateKey}_azkar_evening`;
          if (!triggeredPrayersRef.current.has(dedupeKey)) {
            triggeredPrayersRef.current.add(dedupeKey);
            pushInboxNotification(LOCAL_AZKAR_AUDIO.evening.title, LOCAL_AZKAR_AUDIO.evening.body);
            void triggerWebAdhanNotification(
              LOCAL_AZKAR_AUDIO.evening.title,
              LOCAL_AZKAR_AUDIO.evening.body,
              { onClick: () => navigate(LOCAL_AZKAR_AUDIO.evening.route) }
            );
          }
        }
      } catch (err) {
        console.warn('[App] checkPrayerAndAzkarNow failed:', err);
      }
    };

    // On native Android we only need a light check for silent Azkar text reminders (60s vs 20s)
    const intervalMs = isAndroidNative() ? 60_000 : 20_000;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPrayerAndAzkarNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const intervalId = window.setInterval(checkPrayerAndAzkarNow, intervalMs);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [settings.notifAdhan, settings.notifAzkarMorning, settings.notifAzkarEvening, navigate]);

  // Debounced cross-device user cloud sync on data changes
  useEffect(() => {
    if (!user?.uid) return;
    const t = window.setTimeout(() => {
      pushUserCloudData(user.uid, {
        settings,
        favorites,
        bookmarks,
        history,
      });
    }, 1500);
    return () => window.clearTimeout(t);
  }, [user?.uid, settings, favorites, bookmarks, history]);

  const currentRecitation = useMemo(() => {
    return (
      recitations.find((r) => r.surahNumber === selectedSurahNumber && r.status !== 'draft') ||
      null
    );
  }, [recitations, selectedSurahNumber]);

  const activeBlobUrlRef = useRef<string | null>(null);
  const currentTrackKeyRef = useRef<string>('');
  const loadedFirestoreKeyRef = useRef<string>('');
  const blobRecoveryAttemptedRef = useRef<string>('');
  const blobRecoveryInFlightRef = useRef<boolean>(false);

  const replaceActiveBlobUrl = useCallback((nextBlobUrl: string | null) => {
    const prev = activeBlobUrlRef.current;
    if (prev && prev !== nextBlobUrl) {
      try {
        URL.revokeObjectURL(prev);
      } catch {
        // ignore
      }
    }
    activeBlobUrlRef.current = nextBlobUrl;
  }, []);

  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        try {
          URL.revokeObjectURL(activeBlobUrlRef.current);
        } catch {
          // ignore
        }
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

  // Resolve cached audio URL when recitation changes & load into audioEngine
  useEffect(() => {
    let active = true;
    const trackKey = currentRecitation?.audioUrl
      ? `${currentRecitation.id}:${currentRecitation.audioUrl}`
      : '';
    const isTrackChange = currentTrackKeyRef.current !== trackKey;
    currentTrackKeyRef.current = trackKey;
    if (isTrackChange) {
      blobRecoveryAttemptedRef.current = '';
      loadedFirestoreKeyRef.current = '';
      clearAbLoop();
    }

    if (!currentRecitation?.audioUrl) {
      loadedFirestoreKeyRef.current = '';
      replaceActiveBlobUrl(null);
      setResolvedAudioUrl('');
      setIsPlaying(false);
      setDurationSec(0);
      audioEngine.loadTrack('');
      return;
    }

    const isBundledLocal = /^\/?audio\/recitations\//i.test(currentRecitation.audioUrl);
    const isLocalPath = /^\/?(?:audio|uploads)\//i.test(currentRecitation.audioUrl);
    const shouldStreamDirectly = isBundledLocal || (isLocalPath && !isOffline);

    if (shouldStreamDirectly) {
      loadedFirestoreKeyRef.current = '';
      replaceActiveBlobUrl(null);
      const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
      const cleanRel = currentRecitation.audioUrl.replace(/^\/+/, '');
      const resolvedLocal =
        isBundledLocal && base ? `${base}/${cleanRel}` : currentRecitation.audioUrl;
      setResolvedAudioUrl(resolvedLocal);
      setDurationSec(currentRecitation.duration || 0);
      const shouldAutoPlay = pendingAutoPlayRef.current;
      pendingAutoPlayRef.current = false;
      audioEngine.loadTrack(resolvedLocal, {
        autoPlay: shouldAutoPlay,
        durationHintSec: currentRecitation.duration || 0,
        fallbackUrls:
          resolvedLocal !== currentRecitation.audioUrl ? [currentRecitation.audioUrl] : [],
      });
      return () => {
        active = false;
      };
    }

    if (isFirestoreAudioUrl(currentRecitation.audioUrl)) {
      if (!isTrackChange && loadedFirestoreKeyRef.current === trackKey) {
        // Avoid tearing down an active Firestore audio track on duration/isOffline flickers
        if (currentRecitation.duration) {
          setDurationSec(currentRecitation.duration);
        }
        return () => {
          active = false;
        };
      }
      loadedFirestoreKeyRef.current = '';
      replaceActiveBlobUrl(null);
      // Clear any previous surah audio immediately while the new surah resolves
      audioEngine.loadTrack('');
      setResolvedAudioUrl('');
      setDurationSec(currentRecitation.duration || 0);
      resolvePlayableFirestoreAudioUrl(currentRecitation.audioUrl, {
        chunkCount: currentRecitation.audioChunkCount,
        mimeType: currentRecitation.audioMimeType,
      })
        .then((url) => {
          if (!active) return;
          loadedFirestoreKeyRef.current = trackKey;
          // Note: memory blob URLs are managed & evicted by firestoreAudioStore
          setResolvedAudioUrl(url);
          setDurationSec(currentRecitation.duration || 0);
          const shouldAutoPlay = pendingAutoPlayRef.current;
          pendingAutoPlayRef.current = false;
          audioEngine.loadTrack(url, {
            autoPlay: shouldAutoPlay,
            durationHintSec: currentRecitation.duration || 0,
          });
        })
        .catch(() => {
          if (!active) return;
          loadedFirestoreKeyRef.current = '';
          setResolvedAudioUrl('');
          setIsPlaying(false);
          setDurationSec(0);
          audioEngine.loadTrack('');
          showToast('تعذّر تحميل ملف التلاوة من السحابة. تحقق من الاتصال وحاول مجددًا.', 'danger');
        });

      return () => {
        active = false;
      };
    }

    // If the exact same track already holds an active cached blob URL, keep it alive across metadata/network flickers
    if (!isTrackChange && activeBlobUrlRef.current) {
      if (currentRecitation.duration) {
        setDurationSec(currentRecitation.duration);
      }
      return () => {
        active = false;
      };
    }

    // Clear any previous surah audio immediately while resolving cached/remote audio
    loadedFirestoreKeyRef.current = '';
    replaceActiveBlobUrl(null);
    audioEngine.loadTrack('');
    setResolvedAudioUrl('');
    setDurationSec(currentRecitation.duration || 0);
    getCachedAudioUrl(currentRecitation.audioUrl)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        replaceActiveBlobUrl(url.startsWith('blob:') ? url : null);
        const driveId = extractGoogleDriveFileId(currentRecitation.audioUrl);
        const driveFallbacks = driveId
          ? getGoogleDrivePlaybackCandidates(currentRecitation.audioUrl)
          : [];
        const isRawDrivePrefix = /^gdrive:/i.test(currentRecitation.audioUrl.trim());
        const primaryUrl =
          isRawDrivePrefix && driveFallbacks.length > 0 && url === currentRecitation.audioUrl
            ? driveFallbacks[0]
            : url;
        setResolvedAudioUrl(primaryUrl);
        setDurationSec(currentRecitation.duration || 0);
        const shouldAutoPlay = pendingAutoPlayRef.current;
        pendingAutoPlayRef.current = false;
        const fallbackUrls = Array.from(
          new Set(
            [
              ...driveFallbacks,
              ...(!isRawDrivePrefix ? [currentRecitation.audioUrl] : []),
            ].filter((u) => u && u !== primaryUrl)
          )
        );
        audioEngine.loadTrack(primaryUrl, {
          autoPlay: shouldAutoPlay,
          durationHintSec: currentRecitation.duration || 0,
          fallbackUrls,
        });
      })
      .catch(() => {
        if (!active) return;
        setResolvedAudioUrl('');
        setIsPlaying(false);
        setDurationSec(0);
        audioEngine.loadTrack('');
      });

    return () => {
      active = false;
    };
  }, [
    currentRecitation?.id,
    currentRecitation?.audioUrl,
    currentRecitation?.audioChunkCount,
    currentRecitation?.audioMimeType,
    currentRecitation?.duration,
    isOffline,
    setResolvedAudioUrl,
    setIsPlaying,
    setDurationSec,
    clearAbLoop,
    replaceActiveBlobUrl,
    showToast,
  ]);

  // Sync playbackRate, volume, A-B loop & timing config to engines outside React
  useEffect(() => {
    audioEngine.setPlaybackRate(settings.playbackRate);
    audioEngine.setVolume(settings.volume);
  }, [settings.playbackRate, settings.volume]);

  useEffect(() => {
    audioEngine.setAbLoop(abLoop.enabled, abLoop.startSec, abLoop.endSec);
  }, [abLoop.enabled, abLoop.startSec, abLoop.endSec]);

  useEffect(() => {
    const hasVerifiedTiming = Boolean(
      currentRecitation?.timing &&
        currentRecitation.timing.timingMode !== 'none' &&
        Array.isArray(currentRecitation.timing.segments) &&
        currentRecitation.timing.segments.length > 0
    );

    if (hasVerifiedTiming && currentRecitation?.timing) {
      syncEngine.setTiming(currentRecitation.timing, settings.syncOffsetMs);
      return undefined;
    }

    if (!currentRecitation?.audioUrl) {
      syncEngine.setTiming(null, settings.syncOffsetMs);
      return undefined;
    }

    // Smart auto-tracking fallback so bundled Surah 76 and newly uploaded surahs
    // immediately illuminate verses & words while the reciter reads.
    let active = true;
    const surahMeta = getSurahMeta(currentRecitation.surahNumber);
    const estDurationMs = Math.round(
      (durationSec > 0
        ? durationSec
        : currentRecitation.durationMs
          ? currentRecitation.durationMs / 1000
          : currentRecitation.duration || 0) * 1000
    );

    getSurahVerses(currentRecitation.surahNumber)
      .then(async (verses) => {
        if (!active) return;
        let estimated = buildSmartEstimatedTiming({
          recitationId: currentRecitation.id,
          surahNumber: currentRecitation.surahNumber,
          verses,
          durationMs: estDurationMs,
          hasBasmalahHeader: surahMeta.hasBasmalahHeader,
        });
        if (!estimated) {
          syncEngine.setTiming(null, settings.syncOffsetMs);
          return;
        }
        syncEngine.setTiming(estimated, settings.syncOffsetMs);

        // Acoustic breath-pause snapping for same-origin audio (/audio/ or /uploads/)
        const url = currentRecitation.audioUrl;
        if (url.startsWith('/audio/') || url.startsWith('/uploads/')) {
          try {
            const valleyCache =
              (window as unknown as { __fareedValleyCache?: Map<string, number[]> })
                .__fareedValleyCache ??
              ((window as unknown as { __fareedValleyCache: Map<string, number[]> })
                .__fareedValleyCache = new Map());
            let valleys = valleyCache.get(url);
            if (!valleys) {
              const resp = await fetch(url);
              if (resp.ok) {
                const len = Number(resp.headers.get('content-length') || 0);
                if (len === 0 || len <= 16 * 1024 * 1024) {
                  const blob = await resp.blob();
                  if (blob.size <= 16 * 1024 * 1024) {
                    const analyzed = await analyzeAudioBlob(blob, 60);
                    valleys = analyzed.valleysMs;
                    if (valleyCache.size >= 12) {
                      const oldestKey = valleyCache.keys().next().value;
                      if (oldestKey) valleyCache.delete(oldestKey);
                    }
                    valleyCache.set(url, valleys);
                  }
                }
              }
            }
            if (active && valleys && valleys.length >= 2) {
              const refined = refineTimingWithSilenceValleys(estimated, valleys, 950);
              const withWords = {
                ...refined,
                segments: refined.segments.map((seg) => {
                  if (seg.kind !== 'ayah' || !seg.ayahNumber) return seg;
                  const verse = verses.find((v) => v.id === seg.ayahNumber);
                  return verse
                    ? {
                        ...seg,
                        words: buildAssistedWordTimings(seg, verse.words, 'auto_estimated', 0.56),
                      }
                    : seg;
                }),
              };
              syncEngine.setTiming(withWords, settings.syncOffsetMs);
            }
          } catch {
            // Keep proportional smart estimate cleanly if audio decoding is unavailable
          }
        }
      })
      .catch((err) => {
        console.warn('[App] failed to load verses/timing for sync:', err);
        if (active) syncEngine.setTiming(null, settings.syncOffsetMs);
      });

    return () => {
      active = false;
    };
  }, [
    currentRecitation?.id,
    currentRecitation?.surahNumber,
    currentRecitation?.audioUrl,
    currentRecitation?.duration,
    currentRecitation?.durationMs,
    currentRecitation?.timing,
    durationSec,
    settings.syncOffsetMs,
  ]);

  useEffect(() => {
    syncEngine.setAutoScroll(settings.autoScrollToAyah);
  }, [settings.autoScrollToAyah]);

  // Sleep Timer deadline countdown with smooth fade-out & visibilitychange reconciliation
  useEffect(() => {
    if (sleepTimer.mode !== 'minutes' || !sleepTimer.endsAtEpochMs) return;
    const deadlineMs = sleepTimer.endsAtEpochMs;
    const fadeSec = Math.max(1, sleepTimer.fadeOutSeconds || 10);
    const fadeMs = fadeSec * 1000;

    const triggerDeadlineStop = () => {
      audioEngine.pause();
      setIsPlaying(false);
      clearSleepTimer();
    };

    const remainingMs = deadlineMs - Date.now();
    if (remainingMs <= 0) {
      triggerDeadlineStop();
      return;
    }

    const actualFadeMs = Math.min(fadeMs, Math.round(remainingMs * 0.5));
    const timeout = window.setTimeout(() => {
      audioEngine.startFadeOut(actualFadeMs, () => {
        setIsPlaying(false);
        clearSleepTimer();
      });
    }, Math.max(0, remainingMs - actualFadeMs));

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() >= deadlineMs) {
        triggerDeadlineStop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [sleepTimer.mode, sleepTimer.endsAtEpochMs, sleepTimer.fadeOutSeconds, setIsPlaying, clearSleepTimer]);

  // Low-frequency audio telemetry (10s listen counter + throttled history saving, zero React ticks)
  useEffect(() => {
    if (!currentRecitation) return;
    return audioEngine.subscribeTime((sec, dur) => {
      if (
        audioEngine.isPlaying() &&
        sec >= 10 &&
        !currentRecitation.isBundled &&
        !listenedSessionSetRef.current.has(currentRecitation.id)
      ) {
        listenedSessionSetRef.current.add(currentRecitation.id);
        void incrementRecitationListenCount(currentRecitation.id);
      }
      const now = Date.now();
      if (sec > 1 && now - lastHistorySaveAtRef.current > 10_000) {
        lastHistorySaveAtRef.current = now;
        recordHistory({
          surahNumber: currentRecitation.surahNumber,
          recitationId: currentRecitation.id,
          positionSec: Math.round(sec),
          durationSec: Math.round(dur || currentRecitation.duration || 0),
        });
      }
    });
  }, [currentRecitation, recordHistory]);

  // Refresh offline cache stats
  useEffect(() => {
    const urls = recitations
      .filter((r) => r.status !== 'draft' && r.audioUrl)
      .map((r) => r.audioUrl);
    refreshDownloadStats(urls);
    const onUpdate = () => refreshDownloadStats(urls);
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, onUpdate);
  }, [recitations, refreshDownloadStats]);

  // Seed initial catalog once so only newly uploaded/updated recitations trigger the WhatsApp-style update card
  useEffect(() => {
    if (recitations.length > 0) {
      seedInitialAcknowledgedRecitations(recitations);
    }
  }, [recitations]);

  // WhatsApp-style 5-second online checker (uses zero-Firestore-cost /api/recitations/version endpoint)
  useEffect(() => {
    if (isOffline) return;
    let active = true;

    const checkOnce = async () => {
      if (!navigator.onLine) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const manifest = await fetchRecitationsVersionManifest();
      if (!active || !manifest) return;
      if (lastServerManifestVersionRef.current === 0) {
        lastServerManifestVersionRef.current = manifest.version;
        return;
      }
      if (manifest.version > lastServerManifestVersionRef.current) {
        lastServerManifestVersionRef.current = manifest.version;
        setUpdateCheckTick((t) => t + 1);
      }
    };

    void checkOnce();
    const timer = window.setInterval(() => {
      void checkOnce();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isOffline]);

  const pendingRecitationUpdates = useMemo(() => {
    void updateCheckTick;
    void updateBannerDismissedTick;
    return findPendingRecitationUpdates(recitations, downloadMetadata);
  }, [recitations, downloadMetadata, updateCheckTick, updateBannerDismissedTick]);

  // Track completion of batch updates and mark downloaded recitations as up-to-date
  useEffect(() => {
    if (!isBatchUpdating || pendingRecitationUpdates.length === 0) return;
    let stillActive = false;
    let completedAny = false;
    let failedAny = false;
    let firstError = '';
    for (const rec of pendingRecitationUpdates) {
      const t = downloadTasks[rec.id];
      if (!t) continue;
      if (t.status === 'queued' || t.status === 'downloading') {
        stillActive = true;
      } else if (t.status === 'completed') {
        markRecitationUpdated(rec);
        completedAny = true;
      } else if (t.status === 'failed') {
        failedAny = true;
        if (!firstError && t.error) firstError = t.error;
      }
    }
    if (!stillActive && completedAny) {
      setIsBatchUpdating(false);
      setUpdateCheckTick((t) => t + 1);
      showToast('تم تنزيل التلاوات الجديدة بنجاح وأصبحت جاهزة دون إنترنت.', 'success');
    } else if (!stillActive && failedAny) {
      setIsBatchUpdating(false);
      showToast(
        firstError || 'تعذّر تنزيل التلاوة. تأكد من صلاحية مشاركة الملف والاتصال ثم أعد المحاولة.',
        'danger'
      );
    } else if (!stillActive && !pendingRecitationUpdates.some((r) => downloadTasks[r.id]?.status === 'queued' || downloadTasks[r.id]?.status === 'downloading')) {
      setIsBatchUpdating(false);
    }
  }, [isBatchUpdating, pendingRecitationUpdates, downloadTasks, showToast]);

  const handleApplyRecitationUpdates = useCallback(() => {
    if (pendingRecitationUpdates.length === 0) return;
    setIsBatchUpdating(true);
    for (const rec of pendingRecitationUpdates) {
      downloadManager.enqueue(rec);
    }
  }, [pendingRecitationUpdates]);

  const handleDismissRecitationUpdates = useCallback(() => {
    dismissRecitationUpdates(pendingRecitationUpdates);
    setUpdateBannerDismissedTick((t) => t + 1);
  }, [pendingRecitationUpdates]);

  // Android back-stack: close top overlay -> go back if idx > 0 -> go home -> double-tap exit (B5)
  const lastBackPressRef = useRef(0);
  const handleNativeBack = useCallback(() => {
    if (closeTopOverlay()) {
      return true;
    }
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) {
      navigate(-1);
      return true;
    }
    if (location.pathname !== '/') {
      navigate('/', { replace: true });
      return true;
    }
    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      lastBackPressRef.current = 0;
      return false;
    }
    lastBackPressRef.current = now;
    showToast('اضغط مرة أخرى للخروج', 'info', 2000);
    return true;
  }, [navigate, location.pathname, showToast]);

  useEffect(() => {
    return registerNativeBackListener(handleNativeBack);
  }, [handleNativeBack]);

  const handleUpdateSettings = useCallback(
    (partial: Partial<SettingsState>) => {
      updateSettings(partial);
    },
    [updateSettings]
  );

  const handleSelectSurah = useCallback(
    (surahNum: number, autoPlay = false, targetRoute: 'now' | 'read' = 'read') => {
      setDeepLinkAyah(null);
      const targetRec = recitations.find(
        (r) => r.surahNumber === surahNum && r.status !== 'draft' && r.audioUrl
      );
      if (surahNum !== selectedSurahNumber) {
        setSelectedSurahNumber(surahNum);
        pendingAutoPlayRef.current = autoPlay;
        if (autoPlay && targetRec?.audioUrl && /^\/?(?:audio|uploads)\//i.test(targetRec.audioUrl) && !isOffline) {
          // Load and kick off playback synchronously inside the user click gesture
          pendingAutoPlayRef.current = false;
          const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
          const isBundledLocal = /^\/?audio\/recitations\//i.test(targetRec.audioUrl);
          const cleanRel = targetRec.audioUrl.replace(/^\/+/, '');
          const resolvedLocal =
            isBundledLocal && base ? `${base}/${cleanRel}` : targetRec.audioUrl;
          audioEngine.loadTrack(resolvedLocal, {
            autoPlay: true,
            durationHintSec: targetRec.duration || 0,
            fallbackUrls:
              resolvedLocal !== targetRec.audioUrl ? [targetRec.audioUrl] : [],
          });
        } else {
          // Immediately unload previous surah audio so it never keeps playing under the new surah
          audioEngine.loadTrack('');
          setResolvedAudioUrl('');
          setIsPlaying(false);
        }
      } else if (autoPlay && targetRec?.audioUrl) {
        if (resolvedAudioUrl) {
          void audioEngine.play();
        } else if (
          !isFirestoreAudioUrl(targetRec.audioUrl) &&
          !extractGoogleDriveFileId(targetRec.audioUrl)
        ) {
          audioEngine.loadTrack(targetRec.audioUrl, {
            autoPlay: true,
            durationHintSec: targetRec.duration || 0,
          });
        } else {
          pendingAutoPlayRef.current = true;
        }
      }
      navigate(targetRoute === 'now' ? '/now' : `/read/${surahNum}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      recitations,
      selectedSurahNumber,
      resolvedAudioUrl,
      isOffline,
      setDeepLinkAyah,
      setSelectedSurahNumber,
      navigate,
    ]
  );

  const handleTogglePlayPause = useCallback(() => {
    audioEngine.togglePlayPause();
  }, []);

  const handleSeekSec = useCallback((sec: number) => {
    audioEngine.seek(sec);
    syncEngine.evaluateOnce();
  }, []);

  const handleNextSurah = useCallback(() => {
    const nextNum = selectedSurahNumber >= 114 ? 1 : selectedSurahNumber + 1;
    const hasAudio = recitations.some((r) => r.surahNumber === nextNum && r.status !== 'draft');
    handleSelectSurah(nextNum, hasAudio);
  }, [selectedSurahNumber, recitations, handleSelectSurah]);

  const handlePrevSurah = useCallback(() => {
    const prevNum = selectedSurahNumber <= 1 ? 114 : selectedSurahNumber - 1;
    const hasAudio = recitations.some((r) => r.surahNumber === prevNum && r.status !== 'draft');
    handleSelectSurah(prevNum, hasAudio);
  }, [selectedSurahNumber, recitations, handleSelectSurah]);

  // Wire audioEngine singleton callbacks
  useEffect(() => {
    audioEngine.setCallbacks({
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
        if (playing) {
          syncEngine.startLoop();
        } else {
          syncEngine.stopLoop();
          if (currentRecitation) {
            recordHistory({
              surahNumber: currentRecitation.surahNumber,
              recitationId: currentRecitation.id,
              positionSec: Math.round(audioEngine.getCurrentTimeSec()),
              durationSec: Math.round(audioEngine.getDurationSec() || currentRecitation.duration || 0),
            });
          }
        }
      },
      onDurationChange: (dur) => {
        setDurationSec(dur);
      },
      onEnded: () => {
        setIsPlaying(false);
        syncEngine.stopLoop();
        if (sleepTimer.mode === 'end_of_surah') {
          clearSleepTimer();
          return;
        }
        if (settings.repeatOne) {
          audioEngine.seek(0);
          audioEngine.play();
          return;
        }
        if (settings.autoPlayNextSurah) {
          handleNextSurah();
        }
      },
      onBlobRecovery: async ({ resumeAtSec, autoPlay }) => {
        if (!currentRecitation?.audioUrl || blobRecoveryInFlightRef.current) {
          return false;
        }
        const trackKey = `${currentRecitation.id}:${currentRecitation.audioUrl}`;
        if (blobRecoveryAttemptedRef.current === trackKey) {
          return false;
        }
        blobRecoveryAttemptedRef.current = trackKey;
        blobRecoveryInFlightRef.current = true;
        try {
          if (isFirestoreAudioUrl(currentRecitation.audioUrl)) {
            const freshUrl = await resolvePlayableFirestoreAudioUrl(currentRecitation.audioUrl, {
              chunkCount: currentRecitation.audioChunkCount,
              mimeType: currentRecitation.audioMimeType,
              forceRefresh: true,
            });
            if (currentTrackKeyRef.current !== trackKey) return true;
            setResolvedAudioUrl(freshUrl);
            audioEngine.loadTrack(freshUrl, {
              autoPlay,
              initialSeekSec: resumeAtSec > 0 ? resumeAtSec : undefined,
              durationHintSec: currentRecitation.duration || 0,
            });
            return true;
          }

          await removeCachedAudio(currentRecitation.audioUrl);
          if (currentTrackKeyRef.current !== trackKey) return true;
          replaceActiveBlobUrl(null);
          const driveId = extractGoogleDriveFileId(currentRecitation.audioUrl);
          const driveFallbacks = driveId
            ? getGoogleDrivePlaybackCandidates(currentRecitation.audioUrl)
            : [];
          const isRawDrivePrefix = /^gdrive:/i.test(currentRecitation.audioUrl.trim());
          const primaryUrl =
            isRawDrivePrefix && driveFallbacks.length > 0
              ? driveFallbacks[0]
              : currentRecitation.audioUrl;
          const fallbackUrls = Array.from(
            new Set(
              [
                ...driveFallbacks,
                ...(!isRawDrivePrefix ? [currentRecitation.audioUrl] : []),
              ].filter((u) => u && u !== primaryUrl)
            )
          );
          setResolvedAudioUrl(primaryUrl);
          audioEngine.loadTrack(primaryUrl, {
            autoPlay,
            initialSeekSec: resumeAtSec > 0 ? resumeAtSec : undefined,
            durationHintSec: currentRecitation.duration || 0,
            fallbackUrls,
          });
          return true;
        } catch (err) {
          console.warn('[App] onBlobRecovery failed:', err);
          return false;
        } finally {
          blobRecoveryInFlightRef.current = false;
        }
      },
      onError: (msg) => {
        showToast(msg, 'danger');
        if (!/التشغيل التلقائي|اضغط زر التشغيل/.test(msg)) {
          void reportAppError({
            source: 'audio_engine',
            severity: 'medium',
            error: msg,
            userRole: useUserDataStore.getState().user?.role || 'guest',
          });
        }
      },
    });
  }, [
    currentRecitation,
    sleepTimer.mode,
    settings.repeatOne,
    settings.autoPlayNextSurah,
    setIsPlaying,
    setDurationSec,
    setResolvedAudioUrl,
    clearSleepTimer,
    handleNextSurah,
    recordHistory,
    replaceActiveBlobUrl,
    showToast,
  ]);

  const handleSelectSleepTimer = useCallback(
    (minutes: number | null) => {
      audioEngine.resetFade();
      if (minutes === null) {
        clearSleepTimer();
        return;
      }
      if (minutes === -1) {
        setSleepTimer({
          mode: 'end_of_surah',
          minutes: -1,
          endsAtEpochMs: null,
          fadeOutSeconds: 10,
        });
        return;
      }
      setSleepTimer({
        mode: 'minutes',
        minutes,
        endsAtEpochMs: Date.now() + minutes * 60_000,
        fadeOutSeconds: 10,
      });
    },
    [setSleepTimer, clearSleepTimer]
  );

  // Live sync favicon, touch icon, OG image, and PWA manifest with active theme
  useEffect(() => {
    syncDynamicAppIcon(reciterProfile.avatarUrl, reciterProfile.name, false, settings.theme);
  }, [reciterProfile.avatarUrl, reciterProfile.name, settings.theme]);

  // OS Lockscreen Media Session
  useEffect(() => {
    if (!currentRecitation) {
      clearMediaSession('primary');
      return;
    }
    const meta = SURAHS_META.find((s) => s.number === currentRecitation.surahNumber);
    const liveArtwork =
      reciterProfile.avatarUrl && /^(https?:\/\/|data:image\/)/i.test(reciterProfile.avatarUrl)
        ? reciterProfile.avatarUrl
        : getThemeAppIcon(settings.theme, true);
    const trackTitle = `سورة ${meta?.name || currentRecitation.surahName}`;
    audioEngine.setTrackMeta({
      title: trackTitle,
      artist: reciterProfile.name,
    });
    updateMediaSession({
      owner: 'primary',
      title: trackTitle,
      artist: reciterProfile.name,
      album: `القارئ فريد حسين — ${currentRecitation.rewaya}`,
      artworkUrl: liveArtwork,
      isPlaying,
      durationSec,
      currentSec: audioEngine.getCurrentTimeSec(),
      playbackRate: settings.playbackRate,
      onPlay: () => audioEngine.play(),
      onPause: () => audioEngine.pause(),
      onStop: () => {
        audioEngine.pause();
        clearMediaSession('primary');
      },
      onPrev: handlePrevSurah,
      onNext: handleNextSurah,
      onSeekTo: handleSeekSec,
    });
  }, [
    currentRecitation,
    reciterProfile.name,
    reciterProfile.avatarUrl,
    isPlaying,
    durationSec,
    settings.playbackRate,
    settings.theme,
    handlePrevSurah,
    handleNextSurah,
    handleSeekSec,
  ]);

  const renderNowPlaying = () => (
    <NowPlayingPage
      onSelectSurah={handleSelectSurah}
      onNextSurah={handleNextSurah}
      onPrevSurah={handlePrevSurah}
      onTogglePlayPause={handleTogglePlayPause}
      onSeekSec={handleSeekSec}
      onSelectSleepTimer={handleSelectSleepTimer}
    />
  );


  return (
    <>
      <AppShell
        isOffline={isOffline}
        reciterProfile={reciterProfile}
        user={user}
        makerConfig={makerConfig}
        hapticsEnabled={settings.hapticsEnabled}
        currentRecitation={currentRecitation}
        isPlaying={isPlaying}
        durationSec={durationSec}
        onOpenAuth={() => setAuthSheetOpen(true)}
        onOpenLogout={() => setLogoutModalOpen(true)}
        onTogglePlayPause={handleTogglePlayPause}
        onNextSurah={handleNextSurah}
        topBanner={
          <RecitationUpdateBanner
            pendingRecitations={showSplash ? [] : pendingRecitationUpdates}
            tasks={downloadTasks}
            updating={isBatchUpdating}
            onUpdateAll={handleApplyRecitationUpdates}
            onDismiss={handleDismissRecitationUpdates}
          />
        }
      >
        <ErrorBoundary
          resetKey={location.pathname}
          onGoHome={() => navigate('/', { replace: true })}
          onError={(err, info) => {
            void reportAppError({
              source: 'react_boundary',
              severity: 'critical',
              error: err,
              stack: info?.componentStack || err.stack,
              userRole: useUserDataStore.getState().user?.role || 'guest',
            });
          }}
        >
          <Suspense
            fallback={
              <div className="min-h-[55vh] flex items-center justify-center" aria-live="polite">
                <div
                  className="w-7 h-7 rounded-full border-2 border-[var(--line-strong)] border-t-[var(--primary)] animate-spin"
                  aria-label="جارٍ التحميل"
                />
              </div>
            }
          >
            <Routes>
              <Route
                path="/"
                element={
                  <HomePage
                    onSelectSurah={handleSelectSurah}
                    onTogglePlayPause={handleTogglePlayPause}
                  />
                }
              />
              <Route path="/now" element={renderNowPlaying()} />
              <Route
                path="/read/:surah"
                element={
                  <ReaderPage
                    onSelectSurah={handleSelectSurah}
                    onTogglePlayPause={handleTogglePlayPause}
                    onSeekSec={handleSeekSec}
                  />
                }
              />
              <Route
                path="/quran"
                element={
                  <QuranIndexPage
                    onSelectSurah={handleSelectSurah}
                    onTogglePlayPause={handleTogglePlayPause}
                  />
                }
              />
              <Route path="/prayer" element={<PrayerTimesPage />} />
              <Route path="/prayer/qibla" element={<QiblaPage />} />
              <Route path="/prayer/month" element={<MonthlyPrayerPage />} />
              <Route path="/azkar" element={<AzkarPage />} />
              <Route path="/azkar/:categoryId" element={<AzkarPage />} />
              <Route path="/duas" element={<DuasPage />} />
              <Route path="/hadith" element={<HadithPage />} />
              <Route path="/tafsir" element={<TafsirPage />} />
              <Route path="/books" element={<BooksPage />} />
              <Route path="/reciters" element={<RecitersPage />} />
              <Route path="/nasheeds" element={<NasheedsPage />} />
              <Route path="/islamiyat" element={<IslamiyatPage />} />
              <Route path="/tasbeeh" element={<TasbeehPage />} />
              <Route path="/reels" element={<ReelsPage />} />
              <Route path="/more" element={<MorePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/studio/sync/:id" element={<SyncStudioPage />} />
              <Route path="/owner" element={<OwnerPage />} />
              <Route
                path="/ayah/:surah/:ayah"
                element={<SharedAyahPage onSelectSurah={handleSelectSurah} />}
              />
              <Route
                path="/shared"
                element={<SharedContentPage onSelectSurah={handleSelectSurah} />}
              />
              <Route path="/privacy" element={<LegalPage defaultDoc="privacy" />} />
              <Route path="/terms" element={<LegalPage defaultDoc="terms" />} />
              <Route path="/auth/action" element={<AuthActionPage />} />
              <Route path="/legal" element={<Navigate to="/privacy" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </AppShell>

      <OnboardingSheet
        open={onboardingOpen}
        tourRole={
          roleTourOverride ??
          (user?.role === 'owner' ? 'owner' : user?.role === 'reader' ? 'reader' : 'user')
        }
        userName={user?.displayName ?? undefined}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onClose={() => {
          setRoleTourOverride(null);
          setOnboardingOpen(false);
        }}
      />

      <NotificationPromptSheet
        open={notifPromptOpen}
        onUpdateSettings={handleUpdateSettings}
        onFeedback={(msg, tone) => useUiStore.getState().showToast(msg, tone)}
        onDismiss={(cooldownDays = 3) => {
          setNotifPromptOpen(false);
          if (cooldownDays > 0) {
            try {
              localStorage.setItem(NOTIF_PROMPT_DISMISSED_KEY, String(Date.now()));
            } catch (err) {
              console.warn('[App] failed to persist notification prompt cooldown:', err);
            }
          }
        }}
      />

      <SleepOverlay onCancelTimer={() => handleSelectSleepTimer(null)} />

      <AuthSheet
        open={authSheetOpen}
        onClose={() => setAuthSheetOpen(false)}
        onOpenLegal={() => {
          setAuthSheetOpen(false);
          setLegalDoc('privacy');
        }}
      />

      <LogoutSheet
        open={logoutModalOpen}
        userName={user?.displayName}
        userEmail={user?.email}
        onCancel={() => setLogoutModalOpen(false)}
        onCompleteLogout={() => {
          setLogoutModalOpen(false);
          setUser(null);
          if (
            window.location.pathname.includes('/studio') ||
            window.location.pathname.includes('/owner')
          ) {
            navigate('/', { replace: true });
          }
        }}
        onAccountDeleted={() => {
          setLogoutModalOpen(false);
          setUser(null);
          navigate('/', { replace: true });
        }}
      />

      <LegalSheet
        open={Boolean(legalDoc)}
        activeDoc={legalDoc || 'privacy'}
        onSwitchDoc={setLegalDoc}
        onClose={() => setLegalDoc(null)}
      />

      <AppShareSheet />

      <AppUpdateModal
        evaluation={showSplash ? null : appUpdateModal}
        onDismiss={() => setAppUpdateModal(null)}
      />

      {syncModalRec && (
        <Suspense fallback={null}>
          <SyncStudioWorkspace
            isOpen={true}
            recitation={syncModalRec}
            settings={settings}
            currentUserId={user?.uid}
            onClose={() => setSyncModalRec(null)}
            onSaved={() => {}}
          />
        </Suspense>
      )}
      <ConfirmSheetHost />

      <WhatsNewModal disabled={showSplash || onboardingOpen || Boolean(appUpdateModal)} />

      {!showSplash &&
        user &&
        user.providerId === 'password' &&
        user.emailVerified === false && (
          <EmailVerificationGate
            user={user}
            onVerified={(profile) => {
              setUser(profile);
              showToast('تم تأكيد بريدك الإلكتروني بنجاح.', 'success');
            }}
            onChangeEmail={() => {
              setAuthSheetOpen(true);
            }}
            onSignedOut={() => {
              setUser(null);
            }}
          />
        )}

      {showSplash && (
        <SplashScreen
          makerConfig={makerConfig}
          reciterProfile={reciterProfile}
          isRepeatVisit={isRepeatSplashVisit}
          onDismiss={handleDismissSplash}
        />
      )}
    </>
  );
}

export function App() {
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';
  return (
    <ErrorBoundary
      fallbackTitle="تعذّر تشغيل واجهة التطبيق مؤقتًا"
      onError={(err, info) => {
        void reportAppError({
          source: 'react_boundary',
          severity: 'critical',
          error: err,
          stack: info?.componentStack || err.stack,
          userRole: useUserDataStore.getState().user?.role || 'guest',
        });
      }}
    >
      <BrowserRouter basename={basePath}>
        <AppContent />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
