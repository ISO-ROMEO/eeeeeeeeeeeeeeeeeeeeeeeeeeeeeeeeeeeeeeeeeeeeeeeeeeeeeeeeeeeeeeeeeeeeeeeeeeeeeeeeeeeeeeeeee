import React from 'react';

export interface MakerSignatureProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
  label?: string;
  writeDurationMs?: number;
  className?: string;
  tone?: 'default' | 'light';
}

const SIZE_CLASSES: Record<NonNullable<MakerSignatureProps['size']>, string> = {
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-4xl sm:text-5xl',
};

export const MakerSignature: React.FC<MakerSignatureProps> = ({
  size = 'md',
  animate = false,
  label = 'بقلم إسلام رمضان',
  writeDurationMs = 4600,
  className = '',
  tone = 'default',
}) => {
  const safeWriteMs = Math.max(600, Math.min(12000, writeDurationMs));
  const flourishMs = Math.max(800, Math.round(safeWriteMs * 0.52));
  const flourishDelayMs = Math.round(safeWriteMs * 0.44);

  const isLight = tone === 'light';
  const showCrest = size === 'lg' || size === 'xl';

  const timingStyle = animate
    ? ({
        '--pen-write-ms': `${safeWriteMs}ms`,
        '--pen-write-delay-ms': '100ms',
        '--pen-flourish-ms': `${flourishMs}ms`,
        '--pen-flourish-delay-ms': `${flourishDelayMs}ms`,
      } as React.CSSProperties)
    : undefined;

  return (
    <div
      style={timingStyle}
      className={`inline-flex flex-col items-center gap-2 select-none ${className}`}
    >
      {showCrest && (
        <div
          aria-hidden="true"
          className={`flex items-center justify-center gap-2.5 ${
            size === 'xl' ? 'w-44 sm:w-56' : 'w-32'
          } ${isLight ? 'text-[var(--reels-gold-soft)]' : 'text-[var(--gold)]'}`}
        >
          <span className="h-px flex-1 bg-gradient-to-l from-current/70 to-transparent" />
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 shrink-0 opacity-90"
            fill="currentColor"
          >
            <path d="M12 2L14.7 9.3L22 12L14.7 14.7L12 22L9.3 14.7L2 12L9.3 9.3Z" />
          </svg>
          <span className="h-px flex-1 bg-gradient-to-r from-current/70 to-transparent" />
        </div>
      )}

      <div className="relative inline-block">
        {/* Soft calligraphic backlight behind the signature */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-4 -inset-y-1 rounded-full blur-2xl opacity-30 ${
            isLight
              ? 'bg-[var(--reels-gold)]'
              : 'bg-[var(--gold)]'
          }`}
        />

        <span
          className={`relative inline-block font-signature leading-relaxed whitespace-nowrap px-3 tracking-wide ${
            isLight
              ? 'text-[var(--reels-gold-bright)] drop-shadow-[0_3px_14px_rgba(0,0,0,0.75)]'
              : 'bg-gradient-to-l from-[var(--primary)] via-[var(--gold)] to-[var(--primary)] bg-clip-text text-transparent'
          } ${SIZE_CLASSES[size]} ${animate ? 'animate-pen-write' : ''}`}
        >
          {label}
        </span>

        {animate && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 inset-x-0 overflow-visible"
          >
            <span className="w-full h-full flex items-center animate-pen-tip">
              <span
                className={`block w-2 h-2 rounded-full shrink-0 ${
                  isLight
                    ? 'bg-[var(--reels-gold-bright)] shadow-[0_0_12px_var(--reels-gold-bright)]'
                    : 'bg-[var(--gold)] shadow-[0_0_10px_var(--gold)]'
                }`}
              />
            </span>
          </span>
        )}
      </div>

      {/* Double-stroke ornamental calligraphic flourish */}
      <svg
        viewBox="0 0 220 20"
        fill="none"
        aria-hidden="true"
        className={`h-3.5 ${isLight ? 'text-[var(--reels-gold)]' : 'text-[var(--gold)]'} ${
          size === 'sm'
            ? 'w-28'
            : size === 'xl'
              ? 'w-64 sm:w-80'
              : size === 'lg'
                ? 'w-48'
                : 'w-36'
        }`}
      >
        <path
          d="M212 6 C162 15, 58 15, 8 6"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          className={animate ? 'animate-pen-flourish' : ''}
        />
        <path
          d="M172 13 C136 18, 84 18, 48 13"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.6"
          className={animate ? 'animate-pen-flourish' : ''}
        />
        <circle cx="110" cy="14" r="1.8" fill="currentColor" opacity="0.85" />
      </svg>
    </div>
  );
};
