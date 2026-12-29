import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Info, MapPin, Navigation, RotateCw } from 'lucide-react';
import {
  getQiblaBearing,
  getResolvedCityFromPrefs,
  loadStoredPrayerPrefs,
  type StoredPrayerPrefs,
} from '../../services/prayerTimes';
import {
  PRAYER_PREFS_UPDATED_EVENT,
  requestAndSaveCurrentLocation,
} from '../../services/permissions';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { triggerHaptic } from '../../platform';
import {
  Button,
  IconButton,
  ScreenHeader,
  Segmented,
  Slider,
  Surface,
} from '../../design/ui';
import { QiblaKaaba3D } from '../../components/QiblaKaaba3D';
import { useUiStore, useUserDataStore } from '../../stores';
import {
  formatDistanceLabel,
  getScreenOrientationDeg,
  normalizeDeg360,
  signedAngleDiff,
} from './prayerConstants';

export const QiblaPage: React.FC = () => {
  const settings = useUserDataStore((s) => s.settings);
  const digitsMode = settings.digitsMode;
  const showToast = useUiStore((s) => s.showToast);

  const [prefs, setPrefs] = useState<StoredPrayerPrefs>(() => loadStoredPrayerPrefs());
  useEffect(() => {
    const onPrefsUpdated = () => setPrefs(loadStoredPrayerPrefs());
    window.addEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
    return () => window.removeEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
  }, []);

  const city = getResolvedCityFromPrefs(prefs);
  const lat = prefs.customCoords ? prefs.customCoords.lat : city.latitude;
  const lng = prefs.customCoords ? prefs.customCoords.lng : city.longitude;
  const qibla = useMemo(() => getQiblaBearing(lat, lng), [lat, lng]);

  const [viewMode, setViewMode] = useState<'3d' | 'compass'>('3d');
  const [liveHeading, setLiveHeading] = useState<number | null>(null);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [useManualMode, setUseManualMode] = useState<boolean>(false);
  const [sensorSource, setSensorSource] = useState<
    'idle' | 'ios_true' | 'android_abs' | 'relative_only' | 'unsupported'
  >('idle');
  const [compassAccuracyDeg, setCompassAccuracyDeg] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);

  const isDarkTheme = useMemo(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.getAttribute('data-theme-mode') === 'dark';
  }, [settings.theme]);

  // Circular low-pass smoothing vector (prevents 359° -> 0° snap & jitter)
  const smoothVecRef = useRef<{ sin: number; cos: number } | null>(null);
  const hasAbsoluteRef = useRef<boolean>(false);
  const wasAlignedRef = useRef<boolean>(false);

  const pushRawHeading = useCallback(
    (rawDeg: number, source: 'ios_true' | 'android_abs', accuracy?: number | null) => {
      const normalized = normalizeDeg360(rawDeg);
      const rad = (normalized * Math.PI) / 180;
      const alpha = 0.2;
      if (!smoothVecRef.current) {
        smoothVecRef.current = { sin: Math.sin(rad), cos: Math.cos(rad) };
      } else {
        smoothVecRef.current = {
          sin: smoothVecRef.current.sin + alpha * (Math.sin(rad) - smoothVecRef.current.sin),
          cos: smoothVecRef.current.cos + alpha * (Math.cos(rad) - smoothVecRef.current.cos),
        };
      }
      const smoothed = normalizeDeg360(
        (Math.atan2(smoothVecRef.current.sin, smoothVecRef.current.cos) * 180) / Math.PI
      );
      setLiveHeading(smoothed);
      setSensorSource(source);
      if (typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0) {
        setCompassAccuracyDeg(Math.round(accuracy));
      }
    },
    []
  );

  useEffect(() => {
    hasAbsoluteRef.current = false;

    const handleAbsolute = (ev: DeviceOrientationEvent) => {
      if (typeof ev.alpha !== 'number' || !Number.isFinite(ev.alpha)) return;
      hasAbsoluteRef.current = true;
      const screenAngle = getScreenOrientationDeg();
      const compassHeading = normalizeDeg360(360 - ev.alpha + screenAngle);
      pushRawHeading(compassHeading, 'android_abs');
    };

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const ext = ev as unknown as {
        webkitCompassHeading?: number;
        webkitCompassAccuracy?: number;
      };
      if (typeof ext.webkitCompassHeading === 'number' && Number.isFinite(ext.webkitCompassHeading)) {
        hasAbsoluteRef.current = true;
        pushRawHeading(ext.webkitCompassHeading, 'ios_true', ext.webkitCompassAccuracy ?? null);
        return;
      }
      if (ev.absolute === true && typeof ev.alpha === 'number' && Number.isFinite(ev.alpha)) {
        hasAbsoluteRef.current = true;
        const screenAngle = getScreenOrientationDeg();
        pushRawHeading(normalizeDeg360(360 - ev.alpha + screenAngle), 'android_abs');
        return;
      }
      if (!hasAbsoluteRef.current && typeof ev.alpha === 'number') {
        setSensorSource((prev) => (prev === 'idle' ? 'relative_only' : prev));
      }
    };

    window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleAbsolute as EventListener);
    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleAbsolute as EventListener);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [pushRawHeading]);

  const requestCompassPermission = async () => {
    setUseManualMode(false);
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res !== 'granted') {
          setSensorSource('unsupported');
          showToast('تم رفض إذن حساس البوصلة — يمكنك التوجيه يدويًا.', 'warning');
          return;
        }
        showToast('تم تفعيل حساس البوصلة الحية.', 'success');
      } catch (err) {
        console.warn('[QiblaPage] Compass permission request failed:', err);
        setSensorSource('unsupported');
      }
    } else if (liveHeading === null) {
      if (sensorSource === 'relative_only') {
        showToast('المتصفح يوفّر اتجاهًا نسبيًا فقط دون شمال مغناطيسي حقيقي — استخدم التوجيه اليدوي أو GPS على الهاتف.', 'warning');
      } else {
        setSensorSource('unsupported');
        showToast('جهازك الحالي لا يوفّر حساس بوصلة مغناطيسية — يمكنك التدوير يدويًا.', 'info');
      }
    }
  };

  const handleRefreshGPS = async () => {
    setLocating(true);
    try {
      const res = await requestAndSaveCurrentLocation();
      if (res.granted) {
        setPrefs(loadStoredPrayerPrefs());
        showToast('تم تحديث موقعك بدقة لحساب اتجاه القبلة والمسافة.', 'success');
      } else {
        showToast(res.message, 'warning');
      }
    } finally {
      setLocating(false);
    }
  };

  const usingLiveCompass =
    !useManualMode &&
    liveHeading !== null &&
    (sensorSource === 'ios_true' || sensorSource === 'android_abs');

  const activeHeading = usingLiveCompass ? liveHeading : manualHeading;
  const relativeAngle = signedAngleDiff(qibla.degrees, activeHeading);
  const absDelta = Math.abs(relativeAngle);
  const isAligned = absDelta <= 5;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current && usingLiveCompass) {
      triggerHaptic('medium', settings.hapticsEnabled);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned, usingLiveCompass, settings.hapticsEnabled]);

  const guidanceText = isAligned
    ? 'أنت تواجه القبلة الشريفة الآن'
    : relativeAngle > 0
    ? `استدر ${toArabicDigits(Math.round(absDelta), digitsMode)}° يمينًا`
    : `استدر ${toArabicDigits(Math.round(absDelta), digitsMode)}° يسارًا`;

  const handleManualDrag = useCallback((deltaDeg: number) => {
    setUseManualMode(true);
    setManualHeading((prev) => normalizeDeg360(prev - deltaDeg));
  }, []);

  const dialRotation = usingLiveCompass
    ? signedAngleDiff(qibla.degrees, liveHeading)
    : signedAngleDiff(qibla.degrees, manualHeading);

  const sensorBadgeLabel =
    sensorSource === 'ios_true'
      ? `بوصلة حية (شمال حقيقي${compassAccuracyDeg !== null ? ` ±${toArabicDigits(compassAccuracyDeg, digitsMode)}°` : ''})`
      : sensorSource === 'android_abs'
      ? 'بوصلة مغناطيسية مطلقة (حية)'
      : sensorSource === 'relative_only'
      ? 'تنبيه: المتصفح يرسل اتجاهًا نسبيًا فقط'
      : sensorSource === 'unsupported'
      ? 'وضع التوجيه اليدوي (لا يوجد حساس)'
      : 'وضع المعاينة التفاعلي';

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="اتجاه القبلة الشريفة"
        backTo="/prayer"
        action={
          <IconButton
            label="تحديث موقعي الدقيق GPS"
            variant="ghost"
            disabled={locating}
            onClick={() => void handleRefreshGPS()}
          >
            <RotateCw className={`w-5 h-5 ${locating ? 'animate-spin' : ''}`} />
          </IconButton>
        }
      />

      <div className="max-w-2xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Distance, Bearing & Location Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <Surface variant="elevated" padding="sm" className="text-center space-y-0.5">
            <span className="block text-xs text-[var(--ink-2)]">المسافة إلى الكعبة</span>
            <span className="block font-amiri text-base sm:text-lg font-bold text-[var(--primary)] tabular-nums">
              {formatDistanceLabel(qibla.distanceKm, digitsMode)}
            </span>
          </Surface>
          <Surface variant="elevated" padding="sm" className="text-center space-y-0.5">
            <span className="block text-xs text-[var(--ink-2)]">زاوية القبلة</span>
            <span className="block font-amiri text-base sm:text-lg font-bold text-[var(--ink)] tabular-nums">
              {toArabicDigits(qibla.degrees, digitsMode)}°
            </span>
          </Surface>
          <Surface variant="elevated" padding="sm" className="text-center space-y-0.5">
            <span className="block text-xs text-[var(--ink-2)]">الاتجاه</span>
            <span className="block font-amiri text-sm sm:text-base font-bold text-[var(--ink)] truncate">
              {qibla.directionLabel}
            </span>
          </Surface>
        </div>

        {/* Location Bar + View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[var(--ink-2)] min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
            <span className="font-semibold text-[var(--ink)] truncate">
              {prefs.cityName || city.name}
            </span>
            <span className="hidden sm:inline tabular-nums opacity-80">
              ({toArabicDigits(lat.toFixed(3), digitsMode)}, {toArabicDigits(lng.toFixed(3), digitsMode)})
            </span>
          </div>

          <Segmented
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="طريقة عرض القبلة"
            options={[
              { value: '3d', label: 'الكعبة ٣D' },
              { value: 'compass', label: 'البوصلة' },
            ]}
          />
        </div>

        {/* Main Qibla Visual: 3D Kaaba or 2D Compass Dial */}
        <Surface variant="elevated" padding="md" className="space-y-4">
          {viewMode === '3d' ? (
            <div className="relative">
              <QiblaKaaba3D
                relativeAngleDeg={relativeAngle}
                isAligned={isAligned}
                isDarkTheme={isDarkTheme}
                onManualRotateDelta={usingLiveCompass ? undefined : handleManualDrag}
              />
              <div
                className={`mt-3 py-2.5 px-4 rounded-sm border text-center flex items-center justify-center gap-2 transition-colors ${
                  isAligned
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                <Navigation
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isAligned ? '' : 'text-[var(--primary)]'
                  }`}
                  style={{ transform: `rotate(${relativeAngle}deg)` }}
                />
                <span className="text-sm font-semibold">{guidanceText}</span>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center space-y-5">
              <div
                className={`relative w-64 h-64 mx-auto rounded-full border-2 flex items-center justify-center transition-colors ${
                  isAligned
                    ? 'border-[var(--primary)] bg-[var(--primary-tint)]/35'
                    : 'border-[var(--line-strong)] bg-[var(--surface-2)]'
                }`}
              >
                <span className="absolute top-2.5 text-xs font-semibold text-[var(--primary)]">ش</span>
                <span className="absolute bottom-2.5 text-xs font-semibold text-[var(--ink-2)]">ج</span>
                <span className="absolute end-3 text-xs font-semibold text-[var(--ink-2)]">شر</span>
                <span className="absolute start-3 text-xs font-semibold text-[var(--ink-2)]">غ</span>

                <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full" aria-hidden="true">
                  {Array.from({ length: 36 }).map((_, i) => {
                    const deg = i * 10;
                    const isMajor = deg % 90 === 0;
                    return (
                      <line
                        key={deg}
                        x1="100"
                        y1={isMajor ? '14' : '18'}
                        x2="100"
                        y2={isMajor ? '24' : '22'}
                        stroke={isMajor ? 'var(--primary)' : 'var(--line-strong)'}
                        strokeWidth={isMajor ? '2.5' : '1.2'}
                        transform={`rotate(${deg} 100 100)`}
                      />
                    );
                  })}
                </svg>

                <div
                  className="w-44 h-44 transition-transform duration-150 flex items-center justify-center"
                  style={{ transform: `rotate(${dialRotation}deg)` }}
                >
                  <svg viewBox="0 0 120 120" className="w-40 h-40" aria-hidden="true">
                    <rect
                      x="51"
                      y="6"
                      width="18"
                      height="18"
                      rx="2"
                      fill="#121317"
                      stroke={isAligned ? '#10B981' : 'var(--gold)'}
                      strokeWidth="2"
                    />
                    <rect x="51" y="10" width="18" height="3.2" fill="var(--gold)" />
                    <polygon
                      points="60,26 70,62 60,55 50,62"
                      fill={isAligned ? '#10B981' : 'var(--primary)'}
                    />
                    <polygon points="60,104 67,62 60,68 53,62" fill="var(--line-strong)" />
                    <circle cx="60" cy="60" r="6" fill="var(--gold)" />
                  </svg>
                </div>
              </div>

              <div
                className={`inline-flex items-center gap-2 py-2 px-4 rounded-sm border text-sm font-semibold ${
                  isAligned
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>{guidanceText}</span>
              </div>
            </div>
          )}

          {/* Action Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              variant="primary"
              size="sm"
              loading={locating}
              icon={<MapPin className="w-4 h-4" />}
              onClick={() => void handleRefreshGPS()}
            >
              {locating ? 'جاري تحديد موقعك...' : 'تحديث موقعي الدقيق (GPS)'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Compass className="w-4 h-4" />}
              onClick={() => void requestCompassPermission()}
            >
              {usingLiveCompass ? 'البوصلة الحية نشطة' : 'تفعيل حساس البوصلة الحية'}
            </Button>
          </div>

          {/* Manual rotation control */}
          <div className="pt-2 border-t border-[var(--line)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink-2)]">
                {usingLiveCompass
                  ? 'المعايرة اليدوية (تُوقف الحساس مؤقتًا)'
                  : 'التوجيه اليدوي حول الكعبة'}
              </span>
              <span className="tabular-nums font-semibold text-[var(--primary)]">
                {toArabicDigits(Math.round(activeHeading), digitsMode)}°
              </span>
            </div>
            <Slider
              min={0}
              max={359}
              step={1}
              value={Math.round(activeHeading)}
              showSteppers
              stepSize={5}
              ariaLabel="زاوية التوجيه اليدوي بالدرجات"
              onChange={(val) => {
                setUseManualMode(true);
                setManualHeading(val);
              }}
            />
            {usingLiveCompass && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setUseManualMode(false)}
                  className="min-h-[44px] px-2 inline-flex items-center text-xs font-semibold text-[var(--primary)] cursor-pointer"
                >
                  العودة للبوصلة الحية
                </button>
              </div>
            )}
          </div>

          {/* Status & Calibration guidance */}
          <div className="rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 flex items-start gap-2.5 text-start">
            <Info className="w-4 h-4 text-[var(--gold)] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-[var(--ink-2)] leading-relaxed">
              <p className="font-semibold text-[var(--ink)]">{sensorBadgeLabel}</p>
              <p>
                لأعلى دقة: اضغط «تحديث موقعي الدقيق GPS»، أبقِ الهاتف مسطحًا، وابتعد عن المعادن أو المغناطيس وحرّك الهاتف على شكل الرقم ٨ لمعايرة البوصلة.
              </p>
            </div>
          </div>
        </Surface>
      </div>
    </div>
  );
};
