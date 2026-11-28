import React from 'react';

/** Skewed LCD segments, like the cluster's fuel gauge. The first `lit` are filled. */
export function SegmentBar({ lit, total, color, className = '' }: { lit: number; total: number; color: string; className?: string }) {
  return (
    <div className={`flex gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i
          key={i}
          className="lcd-seg"
          style={{ background: i < lit ? color : `color-mix(in srgb, ${color} 12%, transparent)` }}
        />
      ))}
    </div>
  );
}
