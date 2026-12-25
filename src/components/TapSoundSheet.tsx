import React from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import type { SettingsState, TapSoundProfile } from '../types';
import { TAP_SOUND_PROFILES, tapSoundEngine } from '../services/tapSoundEngine';
import { triggerHaptic } from '../platform';
import { Sheet, Slider, Surface, Switch } from '../design/ui';
import { toArabicDigits } from '../utils/arabicNumbers';

interface TapSoundSheetProps {
  open: boolean;
  onClose: () => void;
  settings: SettingsState;
  onUpdateSettings: (partial: Partial<SettingsState>) => void;
}

const VOLUME_PRESETS = [0.25, 0.5, 0.75, 1];

export const TapSoundSheet: React.FC<TapSoundSheetProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
}) => {
  const activeProfile: TapSoundProfile = settings.masbahaSoundProfile || 'wood_bead';
  const activeVolume = settings.masbahaSoundVolume ?? 0.75;

  const handleSelectProfile = (id: TapSoundProfile) => {
    onUpdateSettings({
      masbahaSoundProfile: id,
      masbahaSoundEnabled: true,
    });
    tapSoundEngine.playTap(id, activeVolume);
    triggerHaptic('light', settings.hapticsEnabled);
  };

  const handleVolumeCommit = (val: number) => {
    onUpdateSettings({ masbahaSoundVolume: val });
    tapSoundEngine.playTap(activeProfile, val);
    triggerHaptic('light', settings.hapticsEnabled);
  };

  return (
    <Sheet open={open} onClose={onClose} title="أصوات المسبحة واللمس">
      <div className="space-y-4">
        <Surface variant="inset" padding="md" className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  settings.masbahaSoundEnabled
                    ? 'bg-[var(--primary-tint)] text-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                }`}
              >
                {settings.masbahaSoundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </span>
              <span className="text-sm font-semibold text-[var(--ink)]">
                تفعيل صوت النقر
              </span>
            </div>
            <Switch
              checked={settings.masbahaSoundEnabled}
              onChange={(checked) => {
                onUpdateSettings({ masbahaSoundEnabled: checked });
                if (checked) {
                  tapSoundEngine.playTap(activeProfile, activeVolume);
                }
              }}
              ariaLabel="تفعيل صوت النقر"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--line)]">
            <span className="text-sm font-semibold text-[var(--ink)]">
              اهتزاز لمسي خفيف
            </span>
            <Switch
              checked={settings.hapticsEnabled}
              onChange={(checked) => {
                onUpdateSettings({ hapticsEnabled: checked });
                if (checked) triggerHaptic('light', true);
              }}
              ariaLabel="تفعيل الاهتزاز"
            />
          </div>

          {settings.masbahaSoundEnabled && (
            <div className="space-y-2.5 pt-2.5 border-t border-[var(--line)]" data-no-sheet-drag="true">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink-2)]">مستوى الصوت</span>
                <span className="font-semibold text-[var(--primary)] tabular-nums px-2 py-0.5 rounded-full bg-[var(--primary-tint)]">
                  {toArabicDigits(Math.round(activeVolume * 100), settings.digitsMode)}٪
                </span>
              </div>
              <Slider
                ariaLabel="مستوى صوت المسبحة"
                min={0.1}
                max={1}
                step={0.05}
                value={activeVolume}
                showSteppers
                onChange={(val) => {
                  onUpdateSettings({ masbahaSoundVolume: val });
                }}
                onCommit={handleVolumeCommit}
              />
              <div className="grid grid-cols-4 gap-2 pt-0.5">
                {VOLUME_PRESETS.map((preset) => {
                  const isActive = Math.abs(activeVolume - preset) < 0.03;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleVolumeCommit(preset)}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                        isActive ? 'btn-3d-primary' : 'btn-3d-secondary text-[var(--ink)]'
                      }`}
                    >
                      {toArabicDigits(Math.round(preset * 100), settings.digitsMode)}٪
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Surface>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[var(--ink-2)] px-1">
            اختر خامة الصوت (اضغط للاستماع والمعاينة):
          </p>
          <div className="space-y-2.5">
            {TAP_SOUND_PROFILES.map((item) => {
              const selected = activeProfile === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectProfile(item.id)}
                  className={`azkar-card-3d w-full min-h-[58px] px-3.5 py-2.5 rounded-2xl text-start flex items-center justify-between gap-3 cursor-pointer ${
                    selected
                      ? '!border-[var(--primary)] !bg-[var(--primary-tint)] ring-1 ring-[var(--primary)]/25'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold ${
                        selected ? 'text-[var(--primary)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-[var(--ink-2)] mt-0.5 leading-snug">
                      {item.description}
                    </div>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      selected
                        ? 'btn-3d-primary !p-0'
                        : 'bg-[var(--surface-2)] text-[var(--ink-2)] border border-[var(--line)]'
                    }`}
                  >
                    {selected ? (
                      <Check className="w-4 h-4" strokeWidth={2.5} />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Sheet>
  );
};
