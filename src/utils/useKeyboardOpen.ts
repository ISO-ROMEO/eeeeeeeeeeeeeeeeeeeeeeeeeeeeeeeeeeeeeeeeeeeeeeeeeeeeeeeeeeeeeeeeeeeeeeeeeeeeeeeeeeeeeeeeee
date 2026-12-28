import { useEffect, useState } from 'react';

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'file',
  'color',
  'image',
  'hidden',
]);

function isTextEditableElement(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') {
    return !(el as HTMLTextAreaElement).readOnly && !(el as HTMLTextAreaElement).disabled;
  }
  if (el.tagName === 'INPUT') {
    const input = el as HTMLInputElement;
    if (input.readOnly || input.disabled) return false;
    const type = (input.type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

function isLikelyMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return coarse || window.innerWidth <= 1024;
}

/**
 * Tracks whether a soft/on-screen keyboard is likely open (mobile/tablet/iframe typing).
 * Sets `data-keyboard-open="true"` on `<html>` so fixed bottom chrome (BottomNav,
 * MiniPlayer, update banners, docked players) can hide cleanly instead of floating
 * over the keyboard.
 */
export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const root = document.documentElement;
    let lastOrientationLandscape = window.innerWidth > window.innerHeight;
    let baselineHeight = Math.max(
      window.innerHeight,
      window.visualViewport?.height ?? window.innerHeight
    );
    let blurTimer: number | null = null;

    const applyState = (open: boolean) => {
      setKeyboardOpen(open);
      if (open) {
        root.setAttribute('data-keyboard-open', 'true');
      } else {
        root.removeAttribute('data-keyboard-open');
      }
    };

    const evaluate = () => {
      const landscape = window.innerWidth > window.innerHeight;
      if (landscape !== lastOrientationLandscape) {
        lastOrientationLandscape = landscape;
        baselineHeight = Math.max(
          window.innerHeight,
          window.visualViewport?.height ?? window.innerHeight
        );
      }

      const vvHeight = window.visualViewport?.height ?? window.innerHeight;
      if (vvHeight > baselineHeight) {
        baselineHeight = vvHeight;
      }

      const activeEditable = isTextEditableElement(document.activeElement);
      const shrinkPx = Math.max(window.innerHeight - vvHeight, baselineHeight - vvHeight);
      const shrunkForKeyboard = shrinkPx > 130 && vvHeight / baselineHeight < 0.82;

      // On touch/mobile viewports (or whenever visualViewport clearly shrank), hide bottom chrome
      const open = shrunkForKeyboard || (activeEditable && isLikelyMobileViewport());
      applyState(open);
    };

    const handleFocusIn = () => {
      if (blurTimer !== null) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
      evaluate();
    };

    const handleFocusOut = () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        blurTimer = null;
        evaluate();
      }, 120);
    };

    evaluate();

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    window.addEventListener('resize', evaluate);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', evaluate);
      vv.addEventListener('scroll', evaluate);
    }

    return () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      window.removeEventListener('resize', evaluate);
      if (vv) {
        vv.removeEventListener('resize', evaluate);
        vv.removeEventListener('scroll', evaluate);
      }
      root.removeAttribute('data-keyboard-open');
    };
  }, []);

  return keyboardOpen;
}
