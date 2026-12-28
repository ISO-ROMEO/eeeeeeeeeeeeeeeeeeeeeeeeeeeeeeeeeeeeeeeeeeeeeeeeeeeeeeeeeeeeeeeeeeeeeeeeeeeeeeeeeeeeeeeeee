import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getMonthlyPrayerSchedule,
  getResolvedCityFromPrefs,
  loadStoredPrayerPrefs,
  type StoredPrayerPrefs,
} from '../../services/prayerTimes';
import { PRAYER_PREFS_UPDATED_EVENT } from '../../services/permissions';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { IconButton, ScreenHeader } from '../../design/ui';
import { useUserDataStore } from '../../stores';

export const MonthlyPrayerPage: React.FC = () => {
  const digitsMode = useUserDataStore((s) => s.settings.digitsMode);
  const [prefs, setPrefs] = useState<StoredPrayerPrefs>(() => loadStoredPrayerPrefs());
  useEffect(() => {
    const onPrefsUpdated = () => setPrefs(loadStoredPrayerPrefs());
    window.addEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
    return () => window.removeEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
  }, []);
  const city = getResolvedCityFromPrefs(prefs);
  const lat = prefs.customCoords ? prefs.customCoords.lat : city.latitude;
  const lng = prefs.customCoords ? prefs.customCoords.lng : city.longitude;
  const timeZone = prefs.customCoords ? prefs.customCoords.timeZone : city.timeZone;

  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const rows = useMemo(
    () =>
      getMonthlyPrayerSchedule(
        cursor.year,
        cursor.month,
        lat,
        lng,
        prefs.method || city.method,
        timeZone,
        prefs.madhab,
        prefs.offsets,
        digitsMode
      ),
    [cursor, lat, lng, prefs.method, city.method, timeZone, prefs.madhab, prefs.offsets, digitsMode]
  );

  const monthLabel = useMemo(() => {
    const d = new Date(cursor.year, cursor.month, 1);
    return toArabicDigits(
      d.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }),
      digitsMode
    );
  }, [cursor, digitsMode]);

  const stepMonth = (delta: number) => {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader title="التقويم الشهري للصلاة" backTo="/prayer" />

      <div className="max-w-4xl w-full mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center justify-between bg-[var(--surface)] border border-[var(--line)] rounded-md px-3 py-2">
          <IconButton label="الشهر السابق" variant="ghost" onClick={() => stepMonth(-1)}>
            <ChevronRight className="w-5 h-5" />
          </IconButton>
          <div className="text-center">
            <div className="font-amiri text-lg font-bold text-[var(--ink)]">{monthLabel}</div>
            <div className="text-xs text-[var(--ink-2)]">{city.name}</div>
          </div>
          <IconButton label="الشهر التالي" variant="ghost" onClick={() => stepMonth(1)}>
            <ChevronLeft className="w-5 h-5" />
          </IconButton>
        </div>

        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-md overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-[var(--surface-2)] text-[var(--ink-2)] border-b border-[var(--line)]">
              <tr>
                <th className="py-2.5 px-2 font-semibold text-start">التاريخ</th>
                <th className="py-2.5 px-2 font-semibold text-start">الفجر</th>
                <th className="py-2.5 px-2 font-semibold text-start">الظهر</th>
                <th className="py-2.5 px-2 font-semibold text-start">العصر</th>
                <th className="py-2.5 px-2 font-semibold text-start">المغرب</th>
                <th className="py-2.5 px-2 font-semibold text-start">العشاء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {rows.map((r) => (
                <tr
                  key={r.day}
                  className={
                    r.isToday
                      ? 'bg-[var(--primary-tint)] font-semibold'
                      : r.isFriday
                      ? 'bg-[var(--surface-2)]/60'
                      : ''
                  }
                >
                  <td className="py-2 px-2 whitespace-nowrap">
                    <div className="text-[var(--ink)]">{r.hijriLabel}</div>
                    <div className="text-[var(--ink-2)]">
                      {r.gregorianLabel}
                      {r.isFriday ? ' · الجمعة' : ''}
                    </div>
                  </td>
                  <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.fajr}</td>
                  <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.dhuhr}</td>
                  <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.asr}</td>
                  <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.maghrib}</td>
                  <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.isha}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
