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

export interface DirectShareLink {
  id: 'whatsapp' | 'telegram' | 'facebook' | 'x' | 'email' | 'sms';
  label: string;
  href: string;
  hint: string;
}

export function buildDirectShareLinks(payload: {
  title: string;
  message: string;
  url: string;
}): DirectShareLink[] {
  const safeUrl = resolveSafeShareUrl(payload.url);
  const title = (payload.title || 'تطبيق القارئ فريد حسين').trim();
  const message = (payload.message || DEFAULT_APP_SHARE_MESSAGE).trim();
  const combined = `${message}\n${safeUrl}`;
  const encCombined = encodeURIComponent(combined);
  const encUrl = encodeURIComponent(safeUrl);
  const encText = encodeURIComponent(message);
  const encTitle = encodeURIComponent(title);

  return [
    {
      id: 'whatsapp',
      label: 'واتساب',
      hint: 'إرسال لمحادثة أو مجموعة',
      href: `https://wa.me/?text=${encCombined}`,
    },
    {
      id: 'telegram',
      label: 'تيليجرام',
      hint: 'مشاركة عبر قناة أو جهة اتصال',
      href: `https://t.me/share/url?url=${encUrl}&text=${encText}`,
    },
    {
      id: 'facebook',
      label: 'فيسبوك',
      hint: 'نشر على صفحتك أو مجموعة',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encText}`,
    },
    {
      id: 'x',
      label: 'إكس (X)',
      hint: 'تغريدة سريعة مع الرابط',
      href: `https://twitter.com/intent/tweet?text=${encText}&url=${encUrl}`,
    },
    {
      id: 'email',
      label: 'البريد',
      hint: 'إرسال رسالة بريد إلكتروني',
      href: `mailto:?subject=${encTitle}&body=${encCombined}`,
    },
    {
      id: 'sms',
      label: 'رسالة نصية',
      hint: 'مشاركة عبر الرسائل (SMS)',
      href: `sms:?body=${encCombined}`,
    },
  ];
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(ta);
      return copied;
    } catch (err) {
      console.warn('[shareApp] Fallback clipboard copy failed:', err);
      return false;
    }
  }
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

  return (await copyTextSafely(fullText)) ? 'copied' : 'failed';
}
