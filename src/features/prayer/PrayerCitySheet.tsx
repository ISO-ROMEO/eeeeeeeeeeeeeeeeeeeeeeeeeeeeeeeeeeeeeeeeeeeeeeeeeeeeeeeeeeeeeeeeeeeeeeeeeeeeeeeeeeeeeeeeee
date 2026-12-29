import React from 'react';
import { MapPin, Search } from 'lucide-react';
import type { PrayerCity } from '../../services/prayerTimes';
import { Button, ListGroup, ListRow, Sheet } from '../../design/ui';

export interface PrayerCitySheetProps {
  open: boolean;
  onClose: () => void;
  locating: boolean;
  cityQuery: string;
  onChangeCityQuery: (q: string) => void;
  cityResults: PrayerCity[];
  manualLat: string;
  manualLng: string;
  onChangeManualLat: (v: string) => void;
  onChangeManualLng: (v: string) => void;
  onRequestGPS: () => void;
  onSelectCity: (city: PrayerCity) => void;
  onApplyManualCoords: () => void;
}

export const PrayerCitySheet: React.FC<PrayerCitySheetProps> = ({
  open,
  onClose,
  locating,
  cityQuery,
  onChangeCityQuery,
  cityResults,
  manualLat,
  manualLng,
  onChangeManualLat,
  onChangeManualLng,
  onRequestGPS,
  onSelectCity,
  onApplyManualCoords,
}) => (
  <Sheet open={open} onClose={onClose} title="اختيار المدينة أو الموقع">
    <div className="space-y-4">
      <Button
        variant="primary"
        fullWidth
        loading={locating}
        icon={<MapPin className="w-4 h-4" />}
        onClick={onRequestGPS}
      >
        {locating ? 'جاري تحديد موقعك...' : 'تحديد موقعي تلقائيًا (GPS / الشبكة)'}
      </Button>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--ink-2)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={cityQuery}
          onChange={(e) => onChangeCityQuery(e.target.value)}
          placeholder="ابحث في ٥٠٠٠ مدينة حول العالم..."
          aria-label="البحث عن مدينة"
          className="w-full h-11 ps-9 pe-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]"
        />
      </div>

      <ListGroup>
        {cityResults.map((c) => (
          <ListRow
            key={`${c.name}|${c.country}|${c.latitude}`}
            title={c.name}
            subtitle={`${c.country} · ${c.timeZone}`}
            onClick={() => onSelectCity(c)}
          />
        ))}
      </ListGroup>

      <div className="pt-3 border-t border-[var(--line)] space-y-2">
        <p className="text-xs font-semibold text-[var(--ink-2)]">إدخال إحداثيات يدوية</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            step="0.0001"
            value={manualLat}
            onChange={(e) => onChangeManualLat(e.target.value)}
            aria-label="خط العرض"
            className="h-11 min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm tabular-nums text-[var(--ink)]"
            placeholder="خط العرض"
          />
          <input
            type="number"
            step="0.0001"
            value={manualLng}
            onChange={(e) => onChangeManualLng(e.target.value)}
            aria-label="خط الطول"
            className="h-11 min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm tabular-nums text-[var(--ink)]"
            placeholder="خط الطول"
          />
        </div>
        <Button variant="secondary" size="sm" fullWidth onClick={onApplyManualCoords}>
          تطبيق الإحداثيات
        </Button>
      </div>
    </div>
  </Sheet>
);
