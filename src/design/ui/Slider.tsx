import React, { useRef } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  ariaLabel?: string;
  className?: string;
  showSteppers?: boolean;
  stepSize?: number;
  tone?: 'primary' | 'gold';
}

function roundToStep(val: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) return val;
  const parts = String(step).split('.');
  const decimals = parts.length > 1 ? Math.min(6, parts[1].length) : 0;
  return Number(val.toFixed(decimals));
}

export const Slider: React.FC<SliderProps> = ({
  value,
  min,
  max,
  step = 1,
  disabled = false,
  onChange,
  onCommit,
  ariaLabel,
  className = '',
  showSteppers = false,
  stepSize,
  tone = 'primary',
}) => {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max >= safeMin ? max : safeMin;
  const range = safeMax - safeMin;
  const clampedValue = Number.isFinite(value)
    ? Math.min(safeMax, Math.max(safeMin, value))
    : safeMin;
  const pct = range > 0 ? Math.min(100, Math.max(0, ((clampedValue - safeMin) / range) * 100)) : 0;
  const latestValueRef = useRef(clampedValue);
  latestValueRef.current = clampedValue;

  const delta = stepSize && stepSize > 0 ? stepSize : step;
  const isGold = tone === 'gold';

  const commitCurrent = () => {
    if (onCommit && !disabled) {
      onCommit(latestValueRef.current);
    }
  };

  const applyStep = (dir: -1 | 1) => {
    if (disabled) return;
    const next = Math.min(
      safeMax,
      Math.max(safeMin, roundToStep(clampedValue + dir * delta, step))
    );
    if (next === clampedValue) return;
    latestValueRef.current = next;
    onChange(next);
    onCommit?.(next);
  };

  const canDecrement = !disabled && clampedValue > safeMin + 1e-9;
  const canIncrement = !disabled && clampedValue < safeMax - 1e-9;

  return (
    <div
      data-no-sheet-drag="true"
      className={`flex items-center gap-2.5 w-full select-none ${
        disabled ? 'opacity-50' : ''
      } ${className}`}
    >
      {showSteppers && (
        <button
          type="button"
          onClick={() => applyStep(-1)}
          disabled={!canDecrement}
          aria-label={ariaLabel ? `تقليل ${ariaLabel}` : 'تقليل'}
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isGold ? 'sakina-slider-stepper-gold' : 'btn-3d-secondary text-[var(--ink)]'
          }`}
        >
          <Minus className="w-4 h-4" strokeWidth={2.5} />
        </button>
      )}

      <div className="relative flex-1 min-w-0 h-11 flex items-center">
        <div
          aria-hidden="true"
          className={`sakina-slider-track w-full ${isGold ? 'sakina-slider-track-gold' : ''}`}
        >
          <div
            className={`sakina-slider-fill ${isGold ? 'sakina-slider-fill-gold' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <input
          type="range"
          min={safeMin}
          max={safeMax}
          step={step}
          value={clampedValue}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => {
            const next = Number(e.target.value);
            latestValueRef.current = next;
            onChange(next);
          }}
          onPointerUp={commitCurrent}
          onTouchEnd={commitCurrent}
          onKeyUp={(e) => {
            if (
              e.key === 'ArrowLeft' ||
              e.key === 'ArrowRight' ||
              e.key === 'ArrowUp' ||
              e.key === 'ArrowDown' ||
              e.key === 'Home' ||
              e.key === 'End'
            ) {
              commitCurrent();
            }
          }}
          className={`sakina-slider-input ${
            isGold ? 'sakina-slider-input-gold' : ''
          } absolute inset-0 w-full h-full cursor-pointer disabled:cursor-not-allowed`}
        />
      </div>

      {showSteppers && (
        <button
          type="button"
          onClick={() => applyStep(1)}
          disabled={!canIncrement}
          aria-label={ariaLabel ? `زيادة ${ariaLabel}` : 'زيادة'}
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isGold ? 'sakina-slider-stepper-gold' : 'btn-3d-secondary text-[var(--primary)]'
          }`}
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
};
