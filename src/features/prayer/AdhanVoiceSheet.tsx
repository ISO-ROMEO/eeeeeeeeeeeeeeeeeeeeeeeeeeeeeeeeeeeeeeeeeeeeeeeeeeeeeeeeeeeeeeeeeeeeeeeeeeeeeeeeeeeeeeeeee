import React from 'react';
import { Check, Play, Square, Star } from 'lucide-react';
import {
  ADHAN_CATEGORY_LABELS,
  isFajrOnlyVoice,
  resolveAdhanVoiceForPrayer,
} from '../../data/adhanVoices';
import type { PrayerNameKey, StoredPrayerPrefs } from '../../services/prayerTimes';
import type { AdhanPlaybackState } from '../../services/adhanEngine';
import type { AdhanCategory, AdhanVoice, DigitsMode } from '../../types';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { Button, IconButton, Sheet } from '../../design/ui';
import { PRAYER_LIST } from './prayerConstants';

export interface AdhanVoiceSheetProps {
  open: boolean;
  onClose: () => void;
  adhanTargetPrayer: 'default' | PrayerNameKey;
  onChangeTargetPrayer: (target: 'default' | PrayerNameKey) => void;
  adhanCategory: 'all' | 'top_rated' | AdhanCategory;
  onChangeCategory: (cat: 'all' | 'top_rated' | AdhanCategory) => void;
  isTargetNonFajr: boolean;
  enabledAdhanVoices: AdhanVoice[];
  filteredAdhanVoices: AdhanVoice[];
  adhanVoices: AdhanVoice[];
  activeAdhanVoice: AdhanVoice;
  selectedAdhanVoiceId: string | null;
  prefs: StoredPrayerPrefs;
  adhanState: AdhanPlaybackState;
  voiceRatings: Record<string, number>;
  digitsMode: DigitsMode;
  onAssignVoice: (voice: AdhanVoice, fajrOnly: boolean) => void;
  onPreviewVoice: (voice: AdhanVoice) => void;
  onRateVoice: (voiceId: string, stars: number) => void;
}

export const AdhanVoiceSheet: React.FC<AdhanVoiceSheetProps> = ({
  open,
  onClose,
  adhanTargetPrayer,
  onChangeTargetPrayer,
  adhanCategory,
  onChangeCategory,
  isTargetNonFajr,
  enabledAdhanVoices,
  filteredAdhanVoices,
  adhanVoices,
  activeAdhanVoice,
  selectedAdhanVoiceId,
  prefs,
  adhanState,
  voiceRatings,
  digitsMode,
  onAssignVoice,
  onPreviewVoice,
  onRateVoice,
}) => (
  <Sheet
    open={open}
    onClose={onClose}
    title={
      adhanTargetPrayer === 'default'
        ? `اختيار صوت الأذان (${toArabicDigits(enabledAdhanVoices.length, digitsMode)})`
        : `تعيين مؤذن لـ ${PRAYER_LIST.find((x) => x.key === adhanTargetPrayer)?.label || ''}`
    }
  >
    <div className="space-y-4">
      {/* Target prayer selector */}
      <div className="flex flex-wrap gap-1.5">
        {([
          { key: 'default' as const, label: 'الكل (الافتراضي)' },
          { key: 'fajr' as const, label: 'الفجر' },
          { key: 'dhuhr' as const, label: 'الظهر' },
          { key: 'asr' as const, label: 'العصر' },
          { key: 'maghrib' as const, label: 'المغرب' },
          { key: 'isha' as const, label: 'العشاء' },
        ]).map((opt) => (
          <button
            key={opt.key}
            type="button"
            aria-pressed={adhanTargetPrayer === opt.key}
            onClick={() => onChangeTargetPrayer(opt.key)}
            className={`min-h-[44px] px-3 rounded-sm text-xs font-semibold border cursor-pointer ${
              adhanTargetPrayer === opt.key
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                : 'bg-[var(--surface-2)] text-[var(--ink-2)] border-[var(--line)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {isTargetNonFajr && (
        <p className="text-xs text-[var(--primary)] bg-[var(--primary-tint)] border border-[var(--line)] rounded-sm px-3 py-2">
          تم إخفاء أصوات الفجر تلقائيًا حتى لا يُقال «الصلاة خير من النوم» في هذا الفرض.
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'top_rated', 'haramain', 'egypt', 'aqsa', 'gulf', 'maghreb', 'custom'] as const).map(
          (cat) => {
            const count =
              cat === 'all' || cat === 'top_rated'
                ? filteredAdhanVoices.length
                : enabledAdhanVoices.filter(
                    (v) => v.category === cat && (!isTargetNonFajr || !isFajrOnlyVoice(v))
                  ).length;
            if (cat !== 'all' && cat !== 'top_rated' && count === 0) return null;
            const active = adhanCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeCategory(cat)}
                className={`min-h-[44px] px-3 rounded-sm text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-2)] border-[var(--line)]'
                }`}
              >
                {cat === 'all'
                  ? 'الكل'
                  : cat === 'top_rated'
                  ? 'الأعلى تقييمًا'
                  : ADHAN_CATEGORY_LABELS[cat]}
              </button>
            );
          }
        )}
      </div>

      <div className="space-y-2">
        {filteredAdhanVoices.map((voice) => {
          const selected =
            adhanTargetPrayer === 'default'
              ? activeAdhanVoice.id === voice.id
              : (prefs.prayerVoiceIds?.[adhanTargetPrayer] ||
                  resolveAdhanVoiceForPrayer(
                    adhanVoices,
                    selectedAdhanVoiceId,
                    adhanTargetPrayer,
                    prefs.prayerVoiceIds
                  ).id) === voice.id;
          const isPlayingThis =
            adhanState.visible && adhanState.voice?.id === voice.id && adhanState.isPlaying;
          const fajrOnly = isFajrOnlyVoice(voice);
          const rating = voiceRatings[voice.id] || 0;

          return (
            <div
              key={voice.id}
              className={`p-3 rounded-md border space-y-2 ${
                selected
                  ? 'bg-[var(--primary-tint)] border-[var(--primary)]'
                  : 'bg-[var(--surface)] border-[var(--line)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onAssignVoice(voice, fajrOnly)}
                  className="min-w-0 min-h-[44px] flex-1 text-start cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-amiri text-sm font-bold text-[var(--ink)]">
                      {voice.name}
                    </p>
                    {fajrOnly && (
                      <span className="px-1.5 py-0.5 rounded-sm bg-[var(--warning-tint)] text-[var(--warning)] text-xs font-semibold">
                        الفجر فقط
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-2)]">
                    {ADHAN_CATEGORY_LABELS[voice.category] || 'عام'}
                    {voice.location ? ` · ${voice.location}` : ''}
                  </p>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <IconButton
                    label={isPlayingThis ? 'إيقاف الاستماع' : 'معاينة الصوت'}
                    variant="surface"
                    onClick={() => onPreviewVoice(voice)}
                    className={isPlayingThis ? 'text-[var(--primary)]' : ''}
                  >
                    {isPlayingThis ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </IconButton>
                  <Button
                    size="sm"
                    variant={selected ? 'primary' : 'ghost'}
                    icon={selected ? <Check className="w-3.5 h-3.5" /> : undefined}
                    onClick={() => onAssignVoice(voice, fajrOnly)}
                  >
                    {selected ? 'مختار' : 'تعيين'}
                  </Button>
                </div>
              </div>

              {/* 1-5 Star Rating Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]/60">
                <span className="text-xs text-[var(--ink-2)]">
                  {rating > 0
                    ? `تقييمك: ${toArabicDigits(rating, digitsMode)} / ٥`
                    : 'قيّم صوت المؤذن'}
                </span>
                <div className="flex items-center" dir="ltr">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-pressed={star <= rating}
                      onClick={() => onRateVoice(voice.id, star)}
                      aria-label={`تقييم ${star} من 5`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= rating
                            ? 'text-[var(--gold)] fill-[var(--gold)]'
                            : 'text-[var(--ink-2)]/40'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </Sheet>
);
