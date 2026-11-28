'use client';

import React from 'react';

/** The odometer the owner last typed (Fuel left card), kept in this browser. 0 if none. */
export function useLiveOdometer(): number {
  const [odo, setOdo] = React.useState(0);
  React.useEffect(() => {
    const read = () => {
      try {
        setOdo(Number(localStorage.getItem('n250_live_odo')) || 0);
      } catch {
        /* no storage */
      }
    };
    queueMicrotask(read);
    window.addEventListener('n250:live', read);
    return () => window.removeEventListener('n250:live', read);
  }, []);
  return odo;
}
