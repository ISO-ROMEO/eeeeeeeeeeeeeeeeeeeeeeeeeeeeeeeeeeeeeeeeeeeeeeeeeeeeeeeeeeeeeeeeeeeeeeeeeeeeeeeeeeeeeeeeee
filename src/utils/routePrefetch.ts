const prefetchedRoutes = new Set<string>();

type RouteLoader = () => Promise<unknown>;

const ROUTE_LOADERS: Array<{ match: (path: string) => boolean; key: string; load: RouteLoader }> = [
  {
    key: 'quran',
    match: (p) => p === '/quran',
    load: () => import('../pages/QuranIndexPage'),
  },
  {
    key: 'read',
    match: (p) => p.startsWith('/read'),
    load: () => import('../pages/ReaderPage'),
  },
  {
    key: 'now',
    match: (p) => p === '/now',
    load: () => import('../pages/NowPlayingPage'),
  },
  {
    key: 'reels',
    match: (p) => p.startsWith('/reels'),
    load: () => import('../pages/ReelsPage'),
  },
  {
    key: 'prayer',
    match: (p) => p.startsWith('/prayer'),
    load: () => import('../pages/PrayerTimesPage'),
  },
  {
    key: 'azkar',
    match: (p) => p.startsWith('/azkar'),
    load: () => import('../pages/AzkarPage'),
  },
  {
    key: 'duas',
    match: (p) => p.startsWith('/duas'),
    load: () => import('../pages/DuasPage'),
  },
  {
    key: 'hadith',
    match: (p) => p.startsWith('/hadith'),
    load: () => import('../pages/HadithPage'),
  },
  {
    key: 'tafsir',
    match: (p) => p.startsWith('/tafsir'),
    load: () => import('../pages/TafsirPage'),
  },
  {
    key: 'books',
    match: (p) => p.startsWith('/books'),
    load: () => import('../pages/BooksPage'),
  },
  {
    key: 'tasbeeh',
    match: (p) => p.startsWith('/tasbeeh'),
    load: () => import('../pages/TasbeehPage'),
  },
  {
    key: 'reciters',
    match: (p) => p.startsWith('/reciters'),
    load: () => import('../pages/RecitersPage'),
  },
  {
    key: 'nasheeds',
    match: (p) => p.startsWith('/nasheeds'),
    load: () => import('../pages/NasheedsPage'),
  },
  {
    key: 'islamiyat',
    match: (p) => p.startsWith('/islamiyat'),
    load: () => import('../pages/IslamiyatPage'),
  },
  {
    key: 'settings',
    match: (p) => p.startsWith('/settings'),
    load: () => import('../pages/SettingsPage'),
  },
  {
    key: 'about',
    match: (p) => p.startsWith('/about'),
    load: () => import('../pages/AboutPage'),
  },
  {
    key: 'studio',
    match: (p) => p.startsWith('/studio'),
    load: () => import('../pages/StudioPage'),
  },
  {
    key: 'owner',
    match: (p) => p.startsWith('/owner'),
    load: () => import('../pages/OwnerPage'),
  },
];

/**
 * Prefetches a lazy route chunk on user intent (hover/touch/focus)
 * without eagerly allocating memory for every screen on app boot.
 */
export function prefetchRoute(path: string): void {
  if (!path || path === '/' || path === '/more') return;
  const entry = ROUTE_LOADERS.find((r) => r.match(path));
  if (!entry || prefetchedRoutes.has(entry.key)) return;
  prefetchedRoutes.add(entry.key);
  entry.load().catch((err) => {
    console.warn(`[routePrefetch] Failed to prefetch "${entry.key}":`, err);
    prefetchedRoutes.delete(entry.key);
  });
}
