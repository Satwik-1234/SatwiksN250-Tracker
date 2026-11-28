import React from 'react';

const SIZES = {
  sm: { slash: 'w-[4px] h-[15px]', text: 'text-[19px]', gap: 'gap-1.5' },
  md: { slash: 'w-[5px] h-[19px]', text: 'text-[24px]', gap: 'gap-[7px]' },
  lg: { slash: 'w-[7px] h-[30px]', text: 'text-[38px]', gap: 'gap-2.5' },
} as const;

/** The N250 wordmark: a skewed decal-blue slash, then "N250" in condensed italic. */
export function Wordmark({ size = 'md', tone = 'ink', className = '' }: { size?: 'sm' | 'md' | 'lg'; tone?: 'ink' | 'white'; className?: string }) {
  const s = SIZES[size];
  return (
    <span
      role="img"
      aria-label="Bajaj Pulsar N250"
      className={`inline-flex items-center ${s.gap} ${tone === 'white' ? 'text-white' : 'text-ink-1'} ${className}`}
    >
      <span aria-hidden="true" className={`${s.slash} bg-accent -skew-x-[20deg] rounded-[1px]`} />
      <span aria-hidden="true" className={`${s.text} font-display font-bold italic leading-none tracking-[0.02em]`}>N250</span>
    </span>
  );
}
