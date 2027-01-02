import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { WifiOffIcon } from '../../icons';
import type { AppMakerConfig, Recitation, ReciterProfile, UserProfile } from '../../types';
import { syncSystemBarsForRoute } from '../../design/theme';
import { ToastContainer } from '../../design/ui';
import { useUserDataStore } from '../../stores';
import { BottomNav } from './BottomNav';
import { SideRail } from './SideRail';
import { MiniPlayer } from './MiniPlayer';
import { ExternalMiniPlayer } from './ExternalMiniPlayer';
import { externalAudioEngine } from '../../engines';
import { AdhanControlBar } from '../AdhanControlBar';
import { LocalSyncFloatingBar } from '../LocalSyncFloatingBar';
import { IslamiyatMiniPlayer } from '../IslamiyatMiniPlayer';
import { RouteTransition } from './RouteTransition';
import { useKeyboardOpen } from '../../utils/useKeyboardOpen';

export interface AppShellProps {
  children: React.ReactNode;
  isOffline: boolean;
  reciterProfile: ReciterProfile;
  user: UserProfile | null;
  makerConfig: AppMakerConfig;
  hapticsEnabled: boolean;
  currentRecitation: Recitation | null;
  isPlaying: boolean;
  durationSec: number;
  onOpenAuth: () => void;
  onOpenLogout: () => void;
  onTogglePlayPause: () => void;
  onNextSurah: () => void;
  topBanner?: React.ReactNode;
}

const RAIL_STORAGE_KEY = 'fh_nav_rail_collapsed';

export const AppShell: React.FC<AppShellProps> = ({
  children,
  isOffline,
  reciterProfile,
  user,
  makerConfig,
  hapticsEnabled,
  currentRecitation,
  isPlaying,
  durationSec,
  onOpenAuth,
  onOpenLogout,
  onTogglePlayPause,
  onNextSurah,
  topBanner,
}) => {
  const { pathname } = useLocation();
  useKeyboardOpen();
  const activeTheme = useUserDataStore((s) => s.settings.theme);
  const isReelsRoute = pathname.startsWith('/reels');
  const isNowPlayingRoute = pathname === '/now';
  const isMediaHubRoute =
    pathname.startsWith('/islamiyat') ||
    pathname.startsWith('/reciters') ||
    pathname.startsWith('/nasheeds');

  useEffect(() => {
    syncSystemBarsForRoute(activeTheme, isReelsRoute);
  }, [activeTheme, isReelsRoute]);

  const [hasExternalTrack, setHasExternalTrack] = useState<boolean>(() =>
    Boolean(externalAudioEngine.getSnapshot().track)
  );
  useEffect(() => {
    return externalAudioEngine.subscribe((snap) => {
      setHasExternalTrack(Boolean(snap.track));
    });
  }, []);

  const [railCollapsed, setRailCollapsed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(RAIL_STORAGE_KEY) === '1';
    } catch (err) {
      console.warn('[AppShell] failed to read rail collapse preference:', err);
      return false;
    }
  });

  useLayoutEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty(
        '--rail-desktop-width',
        railCollapsed ? '98px' : '280px'
      );
    }
  }, [railCollapsed]);

  const handleToggleCollapse = () => {
    const next = !railCollapsed;
    setRailCollapsed(next);
    try {
      window.localStorage.setItem(RAIL_STORAGE_KEY, next ? '1' : '0');
    } catch (err) {
      console.warn('[AppShell] failed to save rail collapse preference:', err);
    }
  };

  return (
    <div dir="rtl" className="min-h-dvh w-full max-w-full bg-[var(--canvas)] text-[var(--ink)]">
      {!isNowPlayingRoute && (
        <SideRail
          reciterProfile={reciterProfile}
          user={user}
          makerConfig={makerConfig}
          hapticsEnabled={hapticsEnabled}
          collapsed={railCollapsed}
          currentRecitation={currentRecitation}
          isPlaying={isPlaying}
          onToggleCollapse={handleToggleCollapse}
          onTogglePlayPause={onTogglePlayPause}
          onOpenAuth={onOpenAuth}
          onOpenLogout={onOpenLogout}
        />
      )}

      {/* Exact backdrop behind the OS status bar (clock, battery, icons) */}
      {isReelsRoute ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 inset-x-0 h-[var(--safe-top)] z-30 bg-[var(--sanctuary-bar)] transform-gpu"
        />
      ) : (
        !isNowPlayingRoute && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none fixed top-0 inset-x-0 h-[var(--safe-top)] z-30 bg-[var(--canvas)] transform-gpu"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none fixed top-[var(--safe-top)] inset-x-0 h-2.5 z-30 bg-gradient-to-b from-[var(--canvas)] to-transparent transform-gpu"
            />
          </>
        )
      )}

      {/* Exact backdrop behind OS bottom system navigation bar (back/home/recents or gesture pill) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-0 inset-x-0 h-[var(--safe-bottom)] z-20 transform-gpu ${
          isReelsRoute ? 'bg-[var(--sanctuary-bar)]' : 'bg-[var(--canvas)]'
        }`}
      />
      {!isReelsRoute && (
        <div
          aria-hidden="true"
          className="hide-when-keyboard pointer-events-none fixed bottom-[var(--safe-bottom)] inset-x-0 h-3 z-10 bg-gradient-to-t from-[var(--canvas)] to-transparent transform-gpu"
        />
      )}

      {isOffline && !isReelsRoute && !isNowPlayingRoute && (
        <div className="lg:ps-[var(--rail-width)] transition-[padding-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pt-safe bg-[var(--warning-tint)] border-b border-[var(--line)]">
          <div className="px-4 py-2 text-center text-xs font-medium text-[var(--warning)] flex items-center justify-center gap-2">
            <WifiOffIcon size={16} className="shrink-0" />
            <span>أنت تتصفح الآن دون اتصال — المصحف والأذكار والمواقيت متاحة بالكامل</span>
          </div>
        </div>
      )}

      {topBanner && !isReelsRoute && !isNowPlayingRoute && (
        <div
          className={`lg:ps-[var(--rail-width)] transition-[padding-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOffline ? '' : 'pt-safe'
          }`}
        >
          {topBanner}
        </div>
      )}

      <main
        className={
          isNowPlayingRoute
            ? 'min-h-dvh w-full max-w-full overflow-x-clip'
            : isMediaHubRoute
              ? 'lg:ps-[var(--rail-width)] transition-[padding-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] min-h-dvh min-w-0 max-w-full overflow-x-clip pb-6 lg:pb-8'
              : 'lg:ps-[var(--rail-width)] transition-[padding-inline-start] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] min-h-dvh min-w-0 max-w-full overflow-x-clip pb-[calc(var(--bottom-chrome)+var(--miniplayer-height)+var(--nav-pad-bottom)+1.25rem)] lg:pb-[calc(var(--miniplayer-height)+2rem)]'
        }
      >
        <RouteTransition>{children}</RouteTransition>
      </main>

      {!isReelsRoute && !isNowPlayingRoute && !isMediaHubRoute && (!hasExternalTrack || isPlaying) && (
        <MiniPlayer
          currentRecitation={currentRecitation}
          reciterProfile={reciterProfile}
          isPlaying={isPlaying}
          durationSec={durationSec}
          onTogglePlayPause={onTogglePlayPause}
          onNextSurah={onNextSurah}
        />
      )}

      {!isPlaying && <ExternalMiniPlayer />}

      {!isNowPlayingRoute && !isMediaHubRoute && (
        <BottomNav
          hapticsEnabled={hapticsEnabled}
          isPlaying={isPlaying}
          hasActiveTrack={Boolean(currentRecitation) || hasExternalTrack}
        />
      )}
      <IslamiyatMiniPlayer isMediaHubRoute={isMediaHubRoute} />
      <LocalSyncFloatingBar />
      <AdhanControlBar />
      <ToastContainer />
    </div>
  );
};
