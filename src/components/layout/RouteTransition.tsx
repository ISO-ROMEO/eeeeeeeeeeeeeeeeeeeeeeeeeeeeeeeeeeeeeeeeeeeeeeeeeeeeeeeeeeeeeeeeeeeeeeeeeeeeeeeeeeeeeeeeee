import React from 'react';
import { useLocation } from 'react-router';

export interface RouteTransitionProps {
  children: React.ReactNode;
}

/**
 * Zero-overhead route transition shell.
 * Keeps /reels completely untouched for native vertical snap scrolling,
 * and applies a snappy compositor-only 100ms fade settle everywhere else.
 */
export const RouteTransition: React.FC<RouteTransitionProps> = ({ children }) => {
  const { pathname } = useLocation();
  const isReels = pathname.startsWith('/reels');

  return (
    <div
      key={isReels ? 'reels-shell' : pathname}
      className={isReels ? undefined : 'animate-route-fade'}
    >
      {children}
    </div>
  );
};
