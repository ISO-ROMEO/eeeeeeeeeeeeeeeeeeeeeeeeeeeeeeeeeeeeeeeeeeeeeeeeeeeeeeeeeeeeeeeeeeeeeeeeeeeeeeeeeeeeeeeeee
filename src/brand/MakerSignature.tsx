import React from 'react';

export interface MakerSignatureProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
  label?: string;
  writeDurationMs?: number;
  className?: string;
  tone?: 'default' | 'light';
}

const COMPACT_MAIN_SIZE: Record<'sm' | 'md', string> = {
  sm: 'text-[15px]',
  md: 'text-lg sm:text-xl',
};

const COMPACT_PREFIX_SIZE: Record<'sm' | 'md', string> = {
  sm: 'text-xs',
  md: 'text-sm',
};

const MONUMENTAL_MAIN_SIZE: Record<'lg' | 'xl', string> = {
  lg: 'text-3xl sm:text-4xl',
  xl: 'text-4xl sm:text-5xl',
};

const MONUMENTAL_PREFIX_SIZE: Record<'lg' | 'xl', string> = {
  lg: 'text-sm sm:text-base',
  xl: 'text-base sm:text-lg',
};

function splitSignatureLabel(raw: string): { prefix: string | null; main: string } {
  const trimmed = raw.trim();
  if (trimmed.startsWith('بقلم ')) {
    const rest = trimmed.slice('بقلم '.length).trim();
    if (rest.length > 0) {
      return { prefix: 'بقلم', main: rest };
    }
  }
  return { prefix: null, main: trimmed || 'إسلام رمضان' };
}

/**
 * Regal geometric-Kufi typographic signature lockup for «بقلم إسلام رمضان».
 * Uses crisp architectural Reem Kufi paired with classical print Amiri prefix,
 * metallic gold-leaf gradients, and symmetrical geometric framing — intentionally
 * formal and refined rather than handwritten.
 */
export const MakerSignature: React.FC<MakerSignatureProps> = ({
  size = 'md',
  animate = false,
  label = 'بقلم إسلام رمضان',
  writeDurationMs = 1800,
  className = '',
  tone = 'default',
}) => {
  const isLight = tone === 'light';
  const isMonumental = size === 'lg' || size === 'xl';
  const { prefix, main } = splitSignatureLabel(label);

  // Keep royal unveiling crisp and snappy even if a caller passes a long splash duration
  const unveilMs = Math.max(700, Math.min(1800, Math.round(writeDurationMs * 0.62)));

  const timingStyle = animate
    ? ({
        '--maker-write-ms': `${unveilMs}ms`,
        '--maker-write-delay': '180ms',
        '--maker-sheen-delay': `${Math.round(unveilMs * 0.45)}ms`,
        '--maker-rule-delay': '90ms',
        '--maker-emblem-delay': '40ms',
      } as React.CSSProperties)
    : undefined;

  const goldTextClass = isLight
    ? 'bg-[linear-gradient(105deg,#C89B3C_0%,#F6DF9B_24%,#FFF6D8_48%,#DFB559_72%,#F7E5AE_100%)] bg-clip-text text-transparent'
    : 'bg-[linear-gradient(105deg,var(--primary)_0%,var(--gold)_32%,color-mix(in_srgb,var(--gold)_75%,#FFF4D2)_52%,var(--gold)_72%,var(--primary)_100%)] bg-clip-text text-transparent';

  const ruleColorClass = isLight ? 'text-[var(--reels-gold-soft)]' : 'text-[var(--gold)]';

  if (!isMonumental) {
    return (
      <div
        style={timingStyle}
        aria-label={label}
        dir="rtl"
        className={`inline-flex items-center gap-2 select-none ${className}`}
      >
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rotate-45 bg-current opacity-85 shrink-0 ${ruleColorClass}`}
        />
        <span className="inline-flex items-baseline gap-1.5 leading-none">
          {prefix && (
            <span
              className={`font-amiri font-semibold opacity-85 ${COMPACT_PREFIX_SIZE[size]} ${
                isLight ? 'text-[var(--reels-gold-soft)]' : 'text-[var(--ink-2)]'
              }`}
            >
              {prefix}
            </span>
          )}
          <span
            className={`font-signature font-semibold tracking-tight whitespace-nowrap ${COMPACT_MAIN_SIZE[size]} ${goldTextClass} ${
              animate ? 'maker-wordmark-unveil maker-gold-sheen' : ''
            }`}
          >
            {main}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rotate-45 bg-current opacity-85 shrink-0 ${ruleColorClass}`}
        />
      </div>
    );
  }

  return (
    <div
      style={timingStyle}
      aria-label={label}
      dir="rtl"
      className={`relative inline-flex flex-col items-center select-none ${className}`}
    >
      {/* Subtle radial backlight (zero blur filter for 60fps mobile) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-8 -inset-y-4 rounded-full opacity-45"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse at center, color-mix(in srgb, var(--reels-gold) 28%, transparent) 0%, transparent 68%)'
            : 'radial-gradient(ellipse at center, color-mix(in srgb, var(--gold) 18%, transparent) 0%, transparent 68%)',
        }}
      />

      {/* Top Editorial Crest + Classical Print Prefix («بقلم») */}
      <div
        className={`relative flex items-center justify-center gap-3 ${
          size === 'xl' ? 'w-56 sm:w-72 mb-1.5' : 'w-44 sm:w-52 mb-1'
        } ${ruleColorClass} ${animate ? 'maker-emblem-settle' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`h-px flex-1 bg-gradient-to-l from-current/75 to-transparent ${
            animate ? 'maker-rule-expand' : ''
          }`}
        />
        {prefix ? (
          <span className="inline-flex items-center gap-2 shrink-0">
            <span className="w-1.5 h-1.5 rotate-45 bg-current opacity-80" aria-hidden="true" />
            <span
              className={`font-amiri font-semibold leading-none ${MONUMENTAL_PREFIX_SIZE[size]} ${
                isLight ? 'text-[var(--reels-gold-soft)]' : 'text-[var(--ink-2)]'
              }`}
            >
              {prefix}
            </span>
            <span className="w-1.5 h-1.5 rotate-45 bg-current opacity-80" aria-hidden="true" />
          </span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 shrink-0 opacity-95"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
          </svg>
        )}
        <span
          aria-hidden="true"
          className={`h-px flex-1 bg-gradient-to-r from-current/75 to-transparent ${
            animate ? 'maker-rule-expand' : ''
          }`}
        />
      </div>

      {/* Main Monumental Royal Kufi Wordmark («إسلام رمضان») */}
      <div
        className={`relative px-2 py-0.5 ${
          isLight ? 'drop-shadow-[0_4px_16px_rgba(0,0,0,0.72)]' : ''
        }`}
      >
        <span
          className={`block font-signature font-semibold leading-[1.35] whitespace-nowrap tracking-[0.01em] ${MONUMENTAL_MAIN_SIZE[size]} ${goldTextClass} ${
            animate ? 'maker-wordmark-unveil maker-gold-sheen' : ''
          }`}
        >
          {main}
        </span>
      </div>

      {/* Architectural Double-Hairline Geometric Base */}
      <div
        aria-hidden="true"
        className={`relative mt-1.5 flex flex-col items-center gap-1 ${
          size === 'xl' ? 'w-64 sm:w-80' : 'w-48 sm:w-60'
        } ${ruleColorClass}`}
      >
        <div className="w-full flex items-center justify-center gap-2">
          <span
            className={`h-[1.5px] flex-1 bg-gradient-to-l from-current/85 via-current/45 to-transparent ${
              animate ? 'maker-rule-expand' : ''
            }`}
          />
          <span
            className={`relative w-2.5 h-2.5 rotate-45 border border-current flex items-center justify-center shrink-0 ${
              animate ? 'maker-emblem-settle' : ''
            }`}
          >
            <span className="w-1 h-1 bg-current" />
          </span>
          <span
            className={`h-[1.5px] flex-1 bg-gradient-to-r from-current/85 via-current/45 to-transparent ${
              animate ? 'maker-rule-expand' : ''
            }`}
          />
        </div>
        <span
          className={`h-px w-2/3 bg-gradient-to-r from-transparent via-current/55 to-transparent ${
            animate ? 'maker-rule-expand' : ''
          }`}
        />
      </div>
    </div>
  );
};
