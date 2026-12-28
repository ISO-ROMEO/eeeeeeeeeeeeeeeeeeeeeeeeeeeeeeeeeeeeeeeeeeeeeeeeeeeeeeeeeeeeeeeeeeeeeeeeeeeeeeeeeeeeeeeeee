import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import {
  Bell,
  Clock,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { adhanEngine, type AdhanPlaybackState } from '../services/adhanEngine';
import { scheduleSnoozedAdhanNotification } from '../services/notificationPlanner';
import { resolveActiveAdhanVoice } from '../data/adhanVoices';
import { formatArabicClock, toArabicDigits } from '../utils/arabicNumbers';
import { useBodyScrollLock } from '../utils/scrollLock';
import { Button, IconButton, Slider } from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';

export const AdhanControlBar: React.FC = () => {
  const navigate = useNavigate();
  const adhanVoices = usePlayerStore((s) => s.adhanVoices);
  const setSelectedAdhanVoiceId = usePlayerStore((s) => s.setSelectedAdhanVoiceId);
  const showToast = useUiStore((s) => s.showToast);
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);

  const [state, setState] = useState<AdhanPlaybackState>(() => adhanEngine.getState());
  const [snoozing, setSnoozing] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    return adhanEngine.subscribe(setState);
  }, []);

  // Automatically open full-screen sanctuary page whenever a new Adhan begins
  useEffect(() => {
    if (state.visible && !wasVisibleRef.current) {
      setMinimized(false);
    }
    wasVisibleRef.current = state.visible;
  }, [state.visible]);

  const showFullScreen = state.visible && !!state.voice && !minimized;
  useBodyScrollLock(showFullScreen);

  const handleSnooze = async () => {
    setSnoozing(true);
    try {
      const label = state.label || 'حان وقت الأذان';
      const res = await scheduleSnoozedAdhanNotification(label, 5, () => {
        const active = resolveActiveAdhanVoice(usePlayerStore.getState().adhanVoices);
        void adhanEngine.playAdhan(active, { label: `تذكير: ${label}` });
      });
      if (res.ok) {
        adhanEngine.stop();
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'warning');
      }
    } finally {
      setSnoozing(false);
    }
  };

  const handleNextMuezzin = () => {
    const enabled = adhanVoices.filter((v) => v.enabled !== false);
    if (enabled.length < 2) {
      setMinimized(true);
      navigate('/prayer');
      return;
    }
    const idx = enabled.findIndex((v) => v.id === state.voice?.id);
    const next = enabled[(idx + 1) % enabled.length];
    setSelectedAdhanVoiceId(next.id);
    void adhanEngine.playAdhan(next, {
      label: state.label,
      isTest: state.isTest,
    });
  };

  const handleSeekValue = (target: number) => {
    if (Number.isFinite(target)) {
      adhanEngine.seek(target);
    }
  };

  const handleVolumeValue = (target: number) => {
    if (Number.isFinite(target)) {
      adhanEngine.setVolume(target);
    }
  };

  if (!state.visible || !state.voice) return null;

  const progressPct =
    state.durationSec > 0
      ? Math.min(100, Math.max(0, (state.currentTimeSec / state.durationSec) * 100))
      : 0;

  const isPlayingOrLoading = state.isPlaying || state.isLoading;

  // Compact minimized floating 3D pill ONLY when user explicitly minimizes to browse while listening
  if (minimized) {
    const pill = (
      <div
        dir="rtl"
        role="region"
        aria-label="شريط الأذان المصغّر"
        className="fixed top-[max(0.75rem,calc(var(--safe-top)+0.4rem))] inset-x-0 z-layer-adhan-bar flex justify-center px-3 pointer-events-none"
      >
        <div className="pointer-events-auto miniplayer-3d-card max-w-md w-full rounded-lg px-3 py-2 flex items-center gap-2.5 overflow-hidden relative">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex items-center gap-2.5 flex-1 min-w-0 text-start cursor-pointer"
          >
            <div className="w-10 h-10 rounded-md btn-3d-primary flex items-center justify-center shrink-0">
              <Bell className={`w-4.5 h-4.5 ${state.isPlaying ? 'animate-pulse' : ''}`} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="font-amiri text-sm font-bold text-[var(--ink)] truncate">
                  {state.label}
                </p>
                {state.isPlaying && (
                  <span className="flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
                    <span className="w-0.5 rounded-full bg-[var(--primary)] nav-eq-bar-1" />
                    <span className="w-0.5 rounded-full bg-[var(--gold)] nav-eq-bar-2" />
                    <span className="w-0.5 rounded-full bg-[var(--primary)] nav-eq-bar-3" />
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--ink-2)] truncate">
                {state.voice.name} · {formatArabicClock(state.currentTimeSec, digitsMode)}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <IconButton
              label={isPlayingOrLoading ? 'إيقاف مؤقت' : 'تشغيل الأذان'}
              variant="primary"
              onClick={() => adhanEngine.togglePlayPause()}
              className="w-9 h-9 min-w-[36px] min-h-[36px]"
            >
              {state.isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : state.isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </IconButton>

            <IconButton
              label="فتح صفحة الأذان الكاملة"
              variant="gold"
              onClick={() => setMinimized(false)}
              className="w-9 h-9 min-w-[36px] min-h-[36px]"
            >
              <Maximize2 className="w-4 h-4" />
            </IconButton>

            <IconButton
              label="إيقاف وإغلاق الأذان"
              variant="danger"
              onClick={() => adhanEngine.stop()}
              className="w-9 h-9 min-w-[36px] min-h-[36px]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </IconButton>
          </div>

          <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[var(--surface-2)]/60" aria-hidden="true">
            <div
              className="h-full bg-gradient-to-l from-[var(--primary)] to-[var(--gold)] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(pill, document.body) : pill;
  }

  // Dedicated Full-Screen Adhan Sanctuary Page
  const sanctuaryPage = (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`صفحة ${state.label}`}
      className="fixed inset-0 z-layer-adhan-takeover flex flex-col justify-between overflow-y-auto overscroll-none bg-[radial-gradient(ellipse_at_top,var(--sanctuary-bg-start)_0%,var(--sanctuary-bg-mid)_46%,var(--sanctuary-bg-end)_100%)] text-[var(--sanctuary-ink)]"
    >
      {/* Decorative Islamic Corner Glows & Filigree Geometry */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 inset-x-0 mx-auto w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle,rgba(229,191,105,0.20)_0%,rgba(24,139,114,0.12)_45%,transparent_72%)] blur-2xl" />
        <div className="absolute -bottom-32 inset-x-0 h-80 bg-[radial-gradient(ellipse_at_bottom,rgba(229,191,105,0.12)_0%,transparent_70%)]" />
        <svg
          className="absolute top-6 end-6 w-28 h-28 text-[var(--sanctuary-gold)]/20"
          viewBox="0 0 120 120"
          fill="none"
        >
          <path d="M60 8L74 46L112 60L74 74L60 112L46 74L8 60L46 46L60 8Z" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="34" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 4" />
        </svg>
        <svg
          className="absolute bottom-28 start-6 w-24 h-24 text-[var(--sanctuary-accent)]/20"
          viewBox="0 0 120 120"
          fill="none"
        >
          <path d="M60 12L73 47L108 60L73 73L60 108L47 73L12 60L47 47L60 12Z" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="28" stroke="currentColor" strokeWidth="0.8" />
        </svg>
      </div>

      {/* Top Safe-Area Header */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 pt-[max(1.25rem,var(--status-pad-top))] pb-3">
        <Button
          size="sm"
          variant="secondary"
          icon={<Minimize2 className="w-4 h-4" />}
          onClick={() => setMinimized(true)}
          className="!bg-[var(--sanctuary-surface)]/90 !text-[var(--sanctuary-ink)] !border-[var(--sanctuary-gold)]/45 !shadow-[0_4px_0_var(--sanctuary-shadow)]"
        >
          تصغير للخلفية
        </Button>

        <span className="text-xs font-semibold tracking-wide text-[var(--sanctuary-gold-soft)] px-3.5 py-1.5 rounded-full border border-[var(--sanctuary-gold)]/35 bg-[var(--sanctuary-surface-deep)]/80">
          {state.isTest ? 'تجربة صوت الأذان' : 'نداء الصلاة'}
        </span>

        <Button
          size="sm"
          variant="danger"
          icon={<Square className="w-3.5 h-3.5 fill-current" />}
          onClick={() => adhanEngine.stop()}
        >
          إيقاف
        </Button>
      </header>

      {/* Center Sanctuary Visual & Calligraphy */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-4 text-center gap-6 max-w-lg mx-auto w-full">
        {/* Acoustic Expanding Halo Rings + Medallion */}
        <div className="relative flex items-center justify-center w-52 h-52 sm:w-60 sm:h-60">
          {state.isPlaying && (
            <>
              <span
                className="absolute inset-0 rounded-full border-2 border-[var(--sanctuary-gold)]/40 animate-adhan-ripple"
                aria-hidden="true"
              />
              <span
                className="absolute inset-0 rounded-full border-2 border-[var(--sanctuary-accent)]/45 animate-adhan-ripple"
                style={{ animationDelay: '0.9s' }}
                aria-hidden="true"
              />
              <span
                className="absolute inset-0 rounded-full border border-[var(--sanctuary-gold-soft)]/35 animate-adhan-ripple"
                style={{ animationDelay: '1.8s' }}
                aria-hidden="true"
              />
            </>
          )}

          {/* Outer Gold Engraved Ring */}
          <div className="absolute inset-5 rounded-full border border-[var(--sanctuary-gold)]/45 bg-[radial-gradient(circle,rgba(229,191,105,0.16)_0%,rgba(14,90,74,0.22)_60%,transparent_100%)] shadow-[0_0_50px_rgba(229,191,105,0.22)]" />

          {/* Main 3D Sanctuary Emblem Button */}
          <button
            type="button"
            onClick={() => adhanEngine.togglePlayPause()}
            aria-label={isPlayingOrLoading ? 'إيقاف الأذان مؤقتًا' : 'تشغيل الأذان'}
            className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full btn-3d-primary border-2 border-[var(--sanctuary-gold-soft)]/70 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
          >
            {state.isLoading ? (
              <Loader2 className="w-11 h-11 animate-spin text-[var(--sanctuary-ink-soft)]" />
            ) : (
              <Bell className={`w-11 h-11 text-[var(--sanctuary-gold-soft)] drop-shadow-md ${state.isPlaying ? 'animate-pulse' : ''}`} />
            )}
            <span className="text-xs font-semibold text-[var(--sanctuary-ink-soft)]/90">
              {state.isLoading ? 'جارٍ التشغيل' : state.isPlaying ? 'يُرفع الآن' : 'متوقف مؤقتًا'}
            </span>
          </button>
        </div>

        {/* Reverent Takbeer & Prayer Heading */}
        <div className="space-y-2.5">
          <p className="font-amiri text-xl sm:text-2xl text-[var(--sanctuary-gold-soft)]/95 tracking-wide drop-shadow-sm">
            اللَّهُ أَكْبَرُ • اللَّهُ أَكْبَرُ
          </p>
          <h1 className="font-amiri text-4xl sm:text-5xl font-bold text-[var(--sanctuary-ink-bright)] leading-tight drop-shadow">
            {state.label}
          </h1>
          <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[var(--sanctuary-pill-bg)]/80 border border-[var(--sanctuary-gold)]/30 text-sm text-[var(--sanctuary-ink-muted)]">
            <span className="font-semibold">{state.voice.name}</span>
            {state.voice.location && (
              <>
                <span className="text-[var(--sanctuary-gold)]/70">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--sanctuary-ink-dim)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--sanctuary-gold)]" />
                  {state.voice.location}
                </span>
              </>
            )}
          </div>
        </div>

        {state.error && (
          <p className="text-xs font-semibold text-[var(--sanctuary-warn-ink)] bg-[var(--sanctuary-warn-bg)]/90 border border-[var(--sanctuary-warn-border)]/50 rounded-lg px-4 py-2.5 leading-relaxed max-w-md shadow-lg">
            {state.error}
          </p>
        )}

        {/* Reminder Sunnah Line */}
        <p className="text-xs text-[var(--sanctuary-ink-hint)]/85 max-w-sm leading-relaxed">
          «إِذَا سَمِعْتُمُ الْمُؤَذِّنَ فَقُولُوا مِثْلَ مَا يَقُولُ ثُمَّ صَلُّوا عَلَيَّ» — صحيح مسلم
        </p>
      </main>

      {/* Bottom Sculpted 3D Control Deck */}
      <footer className="relative z-10 px-4 sm:px-6 pb-[max(1.75rem,var(--nav-pad-bottom))] pt-2 max-w-xl mx-auto w-full">
        <div className="rounded-lg border border-[var(--sanctuary-gold)]/40 bg-[linear-gradient(180deg,rgba(19,61,50,0.94)_0%,rgba(9,33,27,0.97)_100%)] backdrop-blur-md transform-gpu shadow-[0_-18px_46px_rgba(0,0,0,0.48),inset_0_1.5px_0_rgba(243,220,153,0.32)] p-4 sm:p-5 space-y-4">
          {/* Scrubbable 3D Progress Track */}
          <div className="space-y-1">
            {state.durationSec > 0 ? (
              <Slider
                tone="gold"
                min={0}
                max={state.durationSec}
                step={0.5}
                value={Math.min(state.durationSec, state.currentTimeSec)}
                onChange={handleSeekValue}
                ariaLabel="تقديم أو تأخير صوت الأذان"
              />
            ) : (
              <div className="relative h-11 flex items-center">
                <div className="sakina-slider-track sakina-slider-track-gold w-full">
                  <div
                    className="sakina-slider-fill sakina-slider-fill-gold"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--sanctuary-gold)]/90 tabular-nums">
              <span>{formatArabicClock(state.currentTimeSec, digitsMode)}</span>
              <span>{state.durationSec > 0 ? formatArabicClock(state.durationSec, digitsMode) : '--:--'}</span>
            </div>
          </div>

          {/* Primary Colored 3D Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              size="lg"
              variant="primary"
              fullWidth
              icon={
                state.isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : state.isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )
              }
              onClick={() => adhanEngine.togglePlayPause()}
            >
              {state.isPlaying ? 'إيقاف مؤقت' : 'تشغيل الأذان'}
            </Button>

            <Button
              size="lg"
              variant="danger"
              fullWidth
              icon={<Square className="w-4.5 h-4.5 fill-current" />}
              onClick={() => adhanEngine.stop()}
            >
              إيقاف الأذان
            </Button>
          </div>

          {/* Secondary Colored 3D Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              size="sm"
              variant={state.isMuted ? 'amber' : 'secondary'}
              fullWidth
              icon={state.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              onClick={() => adhanEngine.toggleMute()}
              className={!state.isMuted ? '!bg-[var(--sanctuary-btn)] !text-[var(--sanctuary-ink)] !border-[var(--sanctuary-gold)]/35 !shadow-[0_4px_0_var(--sanctuary-shadow)]' : ''}
            >
              {state.isMuted ? 'إلغاء الكتم' : 'كتم'}
            </Button>

            <Button
              size="sm"
              variant="gold"
              fullWidth
              loading={snoozing}
              icon={<Clock className="w-4 h-4" />}
              onClick={handleSnooze}
            >
              تأجيل ٥ د
            </Button>

            <Button
              size="sm"
              variant="secondary"
              fullWidth
              icon={<SkipForward className="w-4 h-4" />}
              onClick={handleNextMuezzin}
              className="!bg-[var(--sanctuary-btn)] !text-[var(--sanctuary-ink)] !border-[var(--sanctuary-gold)]/35 !shadow-[0_4px_0_var(--sanctuary-shadow)]"
            >
              مؤذن آخر
            </Button>
          </div>

          {/* Tactile 3D Volume Strip */}
          <div className="flex items-center gap-2.5 pt-1 px-0.5">
            <Volume2 className="w-4 h-4 text-[var(--sanctuary-gold)] shrink-0" aria-hidden="true" />
            <Slider
              tone="gold"
              min={0}
              max={1}
              step={0.05}
              value={state.isMuted ? 0 : state.volume}
              onChange={handleVolumeValue}
              showSteppers
              ariaLabel="مستوى صوت الأذان"
              className="flex-1"
            />
            <span className="text-xs font-semibold text-[var(--sanctuary-gold-soft)] tabular-nums w-10 text-end shrink-0">
              {toArabicDigits(Math.round((state.isMuted ? 0 : state.volume) * 100), digitsMode)}٪
            </span>
          </div>
        </div>
      </footer>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sanctuaryPage, document.body) : sanctuaryPage;
};
