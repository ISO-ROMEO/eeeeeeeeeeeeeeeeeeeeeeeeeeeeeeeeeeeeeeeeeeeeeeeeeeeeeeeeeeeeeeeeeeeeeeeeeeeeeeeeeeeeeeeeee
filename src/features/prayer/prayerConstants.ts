import type { PrayerNameKey } from '../../services/prayerTimes';
import { toArabicDigits } from '../../utils/arabicNumbers';

export const PRAYER_LIST: Array<{ key: PrayerNameKey; label: string }> = [
  { key: 'fajr', label: 'الفجر' },
  { key: 'sunrise', label: 'الشروق' },
  { key: 'dhuhr', label: 'الظهر' },
  { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' },
  { key: 'isha', label: 'العشاء' },
];

export function getScreenOrientationDeg(): number {
  if (typeof window === 'undefined') return 0;
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === 'number' && Number.isFinite(angle)) return angle;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' && Number.isFinite(legacy) ? legacy : 0;
}

export function normalizeDeg360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function signedAngleDiff(targetDeg: number, currentDeg: number): number {
  return ((targetDeg - currentDeg + 540) % 360) - 180;
}

export function formatDistanceLabel(distanceKm: number, digitsMode: 'arabic' | 'latin'): string {
  if (!Number.isFinite(distanceKm)) return '—';
  if (distanceKm < 1) {
    const meters = Math.max(1, Math.round(distanceKm * 1000));
    return `${toArabicDigits(meters, digitsMode)} م`;
  }
  const formatted = new Intl.NumberFormat(digitsMode === 'latin' ? 'en-US' : 'ar-EG', {
    maximumFractionDigits: distanceKm < 10 ? 1 : 0,
  }).format(distanceKm);
  return `${formatted} كم`;
}
