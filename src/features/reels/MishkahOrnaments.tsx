import React from 'react';

/** Eight-point Rub-el-Hizb ornamental crest */
export const RubElHizbCrest: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
    <rect x="7" y="7" width="18" height="18" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <rect
      x="7"
      y="7"
      width="18"
      height="18"
      rx="1.5"
      transform="rotate(45 16 16)"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <circle cx="16" cy="16" r="3" fill="currentColor" fillOpacity="0.82" />
  </svg>
);

/** Delicate corner filigree for sanctuary frames */
export const ArabesqueCorner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`pointer-events-none select-none w-6 h-6 ${className}`}>
    <path d="M2 26V8C2 4.686 4.686 2 8 2h18" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
    <path d="M6 20V9a3 3 0 0 1 3-3h11" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
    <rect x="6.5" y="6.5" width="3" height="3" transform="rotate(45 8 8)" fill="currentColor" fillOpacity="0.75" />
  </svg>
);
