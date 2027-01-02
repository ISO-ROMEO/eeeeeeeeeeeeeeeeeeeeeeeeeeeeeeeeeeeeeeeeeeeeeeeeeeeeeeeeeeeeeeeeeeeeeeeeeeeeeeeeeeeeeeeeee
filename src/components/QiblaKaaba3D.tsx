import React, { useCallback, useRef } from 'react';

export interface QiblaKaaba3DProps {
  /** Signed rotation delta from current facing direction to Qibla in degrees (-180..180). */
  relativeAngleDeg: number;
  /** True when user is aligned with Qibla within ±5°. */
  isAligned: boolean;
  /** Optional legacy flag kept for call-site compatibility; styling follows active theme tokens. */
  isDarkTheme?: boolean;
  /** Optional drag callback allowing desktop users to rotate manually without compass sensors. */
  onManualRotateDelta?: (deltaDeg: number) => void;
}

/**
 * Lightweight, theme-aware isometric SVG Kaaba & compass dial.
 * Replaces Three.js WebGL to save bundle size and battery on low-memory devices
 * while keeping smooth directional guidance and pointer drag rotation.
 */
export const QiblaKaaba3D: React.FC<QiblaKaaba3DProps> = ({
  relativeAngleDeg,
  isAligned,
  onManualRotateDelta,
}) => {
  const dragStartXRef = useRef<number | null>(null);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!onManualRotateDelta) return;
      dragStartXRef.current = e.clientX;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [onManualRotateDelta]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!onManualRotateDelta || dragStartXRef.current === null) return;
      const dx = e.clientX - dragStartXRef.current;
      if (Math.abs(dx) >= 1) {
        dragStartXRef.current = e.clientX;
        onManualRotateDelta(dx * 0.65);
      }
    },
    [onManualRotateDelta]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);

  const normalizedAngle = Number.isFinite(relativeAngleDeg) ? relativeAngleDeg : 0;

  return (
    <div
      className={`relative w-full h-[290px] sm:h-[320px] rounded-lg border overflow-hidden select-none flex items-center justify-center transition-colors duration-200 ${
        isAligned
          ? 'bg-[var(--primary-tint)] border-[var(--primary)]'
          : 'bg-[var(--surface-2)] border-[var(--line)]'
      } ${onManualRotateDelta ? 'cursor-grab active:cursor-grabbing touch-pan-y' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="img"
      aria-label={isAligned ? 'أنت الآن متجه نحو الكعبة المشرفة' : 'مؤشر اتجاه الكعبة المشرفة'}
    >
      {/* Subtle radial glow when aligned ("نورٌ في مِشكاة") */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
          isAligned ? 'opacity-100' : 'opacity-40'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--light) 30%, transparent) 0%, transparent 62%)',
        }}
      />

      {/* Rotating compass ring pointing toward Qibla */}
      <svg
        viewBox="0 0 280 280"
        className="relative w-[240px] h-[240px] sm:w-[264px] sm:h-[264px]"
        aria-hidden="true"
      >
        {/* Outer Mataf rings */}
        <circle
          cx="140"
          cy="140"
          r="122"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <circle
          cx="140"
          cy="140"
          r="98"
          fill="var(--surface)"
          fillOpacity="0.65"
          stroke={isAligned ? 'var(--primary)' : 'var(--line)'}
          strokeWidth={isAligned ? '2.2' : '1.2'}
        />
        <circle
          cx="140"
          cy="140"
          r="76"
          fill="none"
          stroke="var(--line)"
          strokeWidth="1"
        />

        {/* Rotating Qibla direction arrow */}
        <g
          className="motion-reduce:transition-none transition-transform duration-200 ease-out"
          style={{
            transformOrigin: '140px 140px',
            transform: `rotate(${normalizedAngle}deg)`,
          }}
        >
          <path
            d="M140 16 L151 39 L140 33 L129 39 Z"
            fill={isAligned ? 'var(--primary)' : 'var(--light-ink)'}
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            fill="none"
            stroke={isAligned ? 'var(--primary)' : 'var(--light)'}
            strokeWidth="2"
            strokeOpacity="0.5"
            strokeDasharray="24 680"
            strokeDashoffset="12"
            transform="rotate(-90 140 140)"
          />
        </g>

        {/* Ground contact shadow under Kaaba */}
        <ellipse
          cx="140"
          cy="182"
          rx="52"
          ry="16"
          fill="var(--ink)"
          fillOpacity="0.14"
        />

        {/* Isometric Kaaba cube (theme-token rendered, zero hex literals) */}
        <g transform="translate(140, 140)">
          {/* Top roof face */}
          <polygon
            points="0,-54 48,-30 0,-6 -48,-30"
            fill="var(--ink-2)"
            stroke="var(--surface)"
            strokeWidth="1.2"
          />
          {/* Left wall (shaded) */}
          <polygon
            points="-48,-30 0,-6 0,44 -48,20"
            fill="var(--ink)"
            stroke="var(--surface)"
            strokeWidth="1"
          />
          {/* Right wall (primary lit) */}
          <polygon
            points="48,-30 0,-6 0,44 48,20"
            fill="var(--ink)"
            fillOpacity="0.88"
            stroke="var(--surface)"
            strokeWidth="1"
          />
          {/* Hizam (gilded belt band) */}
          <polygon
            points="-48,-16 0,8 0,16 -48,-8"
            fill="var(--light)"
            fillOpacity="0.9"
          />
          <polygon
            points="48,-16 0,8 0,16 48,-8"
            fill="var(--light)"
            fillOpacity="0.78"
          />
          {/* Bab al-Kaaba (golden door on right face) */}
          <polygon
            points="16,4 32,-4 32,26 16,34"
            fill="var(--light)"
            stroke="var(--ink)"
            strokeWidth="0.9"
          />
          {/* Subtle inner door arch */}
          <polygon
            points="19,8 29,3 29,24 19,29"
            fill="var(--light-ink)"
            fillOpacity="0.35"
          />
          {/* Hatim / Hijr Ismail semi-circular marble arc */}
          <path
            d="M-36,-42 C-52,-54 -22,-72 6,-62"
            fill="none"
            stroke="var(--surface)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M-36,-42 C-52,-54 -22,-72 6,-62"
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Alignment center star (rub al-hizb motif) */}
          {isAligned && (
            <g transform="translate(0, -30)">
              <rect
                x="-6"
                y="-6"
                width="12"
                height="12"
                fill="var(--light)"
                fillOpacity="0.85"
              />
              <rect
                x="-6"
                y="-6"
                width="12"
                height="12"
                fill="var(--light)"
                fillOpacity="0.85"
                transform="rotate(45)"
              />
            </g>
          )}
        </g>
      </svg>

      {onManualRotateDelta && (
        <p className="pointer-events-none absolute bottom-2.5 inset-x-0 text-center text-xs text-[var(--ink-2)]">
          اسحب يمينًا أو يسارًا لتجربة الدوران
        </p>
      )}
    </div>
  );
};
