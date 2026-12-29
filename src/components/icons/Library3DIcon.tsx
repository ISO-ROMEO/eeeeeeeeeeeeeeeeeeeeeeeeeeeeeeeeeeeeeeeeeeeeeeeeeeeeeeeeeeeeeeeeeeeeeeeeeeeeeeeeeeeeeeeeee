import React, { useId } from 'react';

export interface Library3DIconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Tactile 3D layered Islamic library & stacked books emblem using theme CSS tokens.
 * Scales crisply from 16px inside navigation medallions up to 48px hero headers.
 */
export const Library3DIcon: React.FC<Library3DIconProps> = ({ className = 'w-5 h-5' }) => {
  const rawId = useId().replace(/:/g, '');
  const coverTopId = `lib3d-cover-top-${rawId}`;
  const coverMidId = `lib3d-cover-mid-${rawId}`;
  const pagesId = `lib3d-pages-${rawId}`;
  const sheenId = `lib3d-sheen-${rawId}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={coverTopId} x1="4" y1="6" x2="28" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--primary-deep)" />
        </linearGradient>
        <linearGradient id={coverMidId} x1="3" y1="14" x2="29" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--gold-soft)" />
          <stop offset="100%" stopColor="var(--gold)" />
        </linearGradient>
        <linearGradient id={pagesId} x1="8" y1="12" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--surface)" />
          <stop offset="100%" stopColor="var(--surface-2)" />
        </linearGradient>
        <linearGradient id={sheenId} x1="6" y1="4" x2="20" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--on-primary)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--on-primary)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle 3D ground contact shadow */}
      <ellipse cx="16" cy="27.2" rx="11.5" ry="2.2" fill="var(--ink)" fillOpacity="0.18" />

      {/* Bottom leather volume (gold-gilt accent book) */}
      <path
        d="M5 21.5L16.5 17.6L27 21.2V24.6L16.5 28L5 24.5V21.5Z"
        fill={`url(#${coverMidId})`}
      />
      {/* Bottom book cream page block */}
      <path
        d="M6.6 22.1L16.5 25.1L25.8 22V23.8L16.5 26.8L6.6 23.8V22.1Z"
        fill={`url(#${pagesId})`}
      />
      {/* Bottom book spine bevel */}
      <path
        d="M5 21.5L16.5 25.1V28L5 24.5V21.5Z"
        fill="var(--gold)"
        fillOpacity="0.9"
      />

      {/* Middle deep emerald volume */}
      <path
        d="M4.2 15.6L16 11.4L27.8 15.4V18.8L16 22.9L4.2 18.8V15.6Z"
        fill={`url(#${coverTopId})`}
      />
      {/* Middle volume cream page edges */}
      <path
        d="M16 19.6L26.6 16V17.9L16 21.6V19.6Z"
        fill={`url(#${pagesId})`}
      />
      {/* Spine gold inlay lines */}
      <path d="M5.6 16.4L15.1 19.6" stroke="var(--gold-soft)" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M5.6 18L15.1 21.2" stroke="var(--gold-soft)" strokeWidth="0.7" strokeLinecap="round" strokeOpacity="0.55" />

      {/* Top open-perspective illuminated volume */}
      <path
        d="M6 10.6L16 5.2L26 10.6L16 15.8L6 10.6Z"
        fill={`url(#${coverTopId})`}
        stroke="var(--gold-soft)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Top specular bevel highlight */}
      <path
        d="M7.6 10.6L16 6.2L24.4 10.6L16 14.4L7.6 10.6Z"
        fill={`url(#${sheenId})`}
      />
      {/* Central gold geometric diamond medallion on top cover */}
      <path
        d="M16 7.8L19.1 10.5L16 13.2L12.9 10.5L16 7.8Z"
        fill="var(--gold-soft)"
        fillOpacity="0.92"
      />
      <circle cx="16" cy="10.5" r="1" fill="var(--primary-deep)" />

      {/* Top volume spine + page block */}
      <path
        d="M6 10.6L16 15.8V18.1L6 12.9V10.6Z"
        fill="var(--primary-deep)"
      />
      <path
        d="M16 15.8L26 10.6V12.8L16 18.1V15.8Z"
        fill={`url(#${pagesId})`}
      />
      {/* Hanging gold silk bookmark ribbon */}
      <path
        d="M21 14.1V22.4L22.6 21.1L24.2 22.4V12.5L21 14.1Z"
        fill="var(--gold-soft)"
        stroke="var(--gold)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  );
};
