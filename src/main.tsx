import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/amiri-quran/400.css';
import '@fontsource/aref-ruqaa/400.css';
import '@fontsource/aref-ruqaa/700.css';
import '@fontsource/reem-kufi/400.css';
import '@fontsource/reem-kufi/600.css';
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import App from './App.tsx';
import './design/tokens.css';

import { isNativePlatform } from './platform';
import { installGlobalErrorHandlers } from './services/errorReporter';
import { useUserDataStore } from './stores';

installGlobalErrorHandlers(() => useUserDataStore.getState().user?.role || 'guest');

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  if (isNativePlatform()) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister().catch((err) => {
            console.warn('[main] Service worker unregister failed:', err);
          });
        });
      })
      .catch((err) => {
        console.warn('[main] Failed to list service worker registrations:', err);
      });
  } else {
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        registerSW({ immediate: true });
      })
      .catch((err) => {
        console.warn('[main] PWA service worker registration failed:', err);
      });
  }
}

// Protect app UI against unintended pinch-zoom, text copying, and casual source inspection
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const isEditableTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest('input, textarea, select, [contenteditable="true"], .allow-select')
    );
  };

  document.addEventListener(
    'contextmenu',
    (e) => {
      if (e.target instanceof HTMLImageElement || !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    'copy',
    (e) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    'cut',
    (e) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    'dragstart',
    (e) => {
      if (e.target instanceof HTMLImageElement) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // Prevent browser pinch-zoom via wheel + Ctrl/Meta or multi-touch gesturestart (Safari)
  document.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
  document.addEventListener(
    'gesturestart',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  // Block casual source/devtools shortcuts in production builds
  if (import.meta.env.PROD) {
    document.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const blockedShortcut =
        e.key === 'F12' ||
        (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (mod && (key === 'u' || key === 's'));
      if (blockedShortcut && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
