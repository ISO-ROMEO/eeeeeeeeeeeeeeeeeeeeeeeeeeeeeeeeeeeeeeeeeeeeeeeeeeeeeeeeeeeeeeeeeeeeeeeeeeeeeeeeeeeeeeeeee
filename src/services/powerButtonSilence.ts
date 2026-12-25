export interface PowerSilenceOptions {
  enabled: boolean;
  onSilence: (reason: 'native-power' | 'visibility-double' | 'escape-double') => void;
}

const DOUBLE_VISIBILITY_WINDOW_MS = 1800;
const DOUBLE_ESCAPE_WINDOW_MS = 650;

/**
 * Listens for rapid double-press silence triggers across platforms:
 * - Android native: `fareed:power-silence` event dispatched by MainActivity / AdhanPlaybackService
 *   when the user rapidly double-presses the physical power button.
 * - Web / PWA fallback: rapid double screen-lock/visibility toggle within 1.8s.
 * - Desktop keyboard shortcut: double-pressing Escape when no input or modal dialog is focused.
 */
export function attachPowerSilenceListener(options: PowerSilenceOptions): () => void {
  if (!options.enabled || typeof window === 'undefined') {
    return () => {};
  }

  let lastVisibilityToggleAt = 0;
  let lastEscapeAt = 0;

  const handleNativePowerSilence = () => {
    options.onSilence('native-power');
  };

  const handleVisibilityChange = () => {
    const now = Date.now();
    if (lastVisibilityToggleAt > 0 && now - lastVisibilityToggleAt <= DOUBLE_VISIBILITY_WINDOW_MS) {
      lastVisibilityToggleAt = 0;
      options.onSilence('visibility-double');
    } else {
      lastVisibilityToggleAt = now;
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
      return;
    }
    const now = Date.now();
    if (lastEscapeAt > 0 && now - lastEscapeAt <= DOUBLE_ESCAPE_WINDOW_MS) {
      lastEscapeAt = 0;
      options.onSilence('escape-double');
    } else {
      lastEscapeAt = now;
    }
  };

  window.addEventListener('fareed:power-silence', handleNativePowerSilence);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('keydown', handleKeyDown);

  return () => {
    window.removeEventListener('fareed:power-silence', handleNativePowerSilence);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('keydown', handleKeyDown);
  };
}
