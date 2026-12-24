import type { AppMakerConfig } from '../types';
import {
  DEFAULT_APP_SHARE_LABEL,
  DEFAULT_APP_SHARE_MESSAGE,
  DEFAULT_APP_SHARE_URL,
} from '../services/firebase';

export function resolveSafeShareUrl(rawUrl?: string): string {
  const candidate = (rawUrl || '').trim();
  if (!candidate) return DEFAULT_APP_SHARE_URL;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `https://${candidate}`;
}

export function getEffectiveShareConfig(makerConfig: AppMakerConfig) {
  return {
    enabled: makerConfig.shareEnabled !== false,
    label: (makerConfig.shareButtonLabel || '').trim() || DEFAULT_APP_SHARE_LABEL,
    url: resolveSafeShareUrl(makerConfig.shareUrl),
    message: (makerConfig.shareMessage || '').trim() || DEFAULT_APP_SHARE_MESSAGE,
  };
}

/**
 * Shares the official app download link configured by the Owner.
 * Uses native Web Share sheet when available, otherwise copies cleanly to clipboard.
 */
export async function shareAppDownloadLink(
  makerConfig: AppMakerConfig
): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const cfg = getEffectiveShareConfig(makerConfig);
  const fullText = `${cfg.message}\n${cfg.url}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'تطبيق القارئ فريد حسين',
        text: cfg.message,
        url: cfg.url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share sheet fails
    }
  }

  try {
    await navigator.clipboard.writeText(fullText);
    return 'copied';
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
