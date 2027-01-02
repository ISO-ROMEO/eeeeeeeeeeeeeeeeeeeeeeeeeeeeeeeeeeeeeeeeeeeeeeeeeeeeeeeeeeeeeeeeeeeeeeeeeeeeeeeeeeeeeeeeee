/**
 * Centralized overlay / modal / fullscreen back-stack (B5 / X2).
 * Android back button and Escape close the top-most registered overlay first.
 */

type OverlayCloser = () => void;

interface OverlayEntry {
  id: string;
  close: OverlayCloser;
}

const stack: OverlayEntry[] = [];

export function pushOverlayClose(id: string, close: OverlayCloser): () => void {
  const existingIdx = stack.findIndex((item) => item.id === id);
  if (existingIdx !== -1) {
    stack.splice(existingIdx, 1);
  }
  stack.push({ id, close });

  return () => {
    const idx = stack.findIndex((item) => item.id === id);
    if (idx !== -1) {
      stack.splice(idx, 1);
    }
  };
}

export function closeTopOverlay(): boolean {
  const top = stack.pop();
  if (!top) return false;
  try {
    top.close();
  } catch (err) {
    console.warn('[overlayStack] failed to close overlay:', top.id, err);
  }
  return true;
}

export function hasOpenOverlay(): boolean {
  return stack.length > 0;
}

export function getOpenOverlayCount(): number {
  return stack.length;
}
