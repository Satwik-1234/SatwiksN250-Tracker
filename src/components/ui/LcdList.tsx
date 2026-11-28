'use client';

import React from 'react';
import type { ConsoleEntry } from '@/lib/care';
import { lampTone, TONE_COLOR, segmentsLit, lcdValue, sortForLcd, isLate } from '@/lib/lcd';
import { SegmentBar } from '@/components/ui/SegmentBar';

const LCD_WHITE = '#e9eef7';

/** The Console's reverse LCD: one row per item, most urgent first. Tap a row for details. */
export function LcdList({ entries, onPick }: { entries: ConsoleEntry[]; onPick: (e: ConsoleEntry) => void }) {
  const rows = sortForLcd(entries);
  return (
    <div className="lcd-panel px-3 py-1.5">
      {rows.map((e, i) => {
        const overdue = e.severity === 'overdue';
        const tone = lampTone(e.severity, e.kind);
        const color = tone === 'ok' ? LCD_WHITE : TONE_COLOR[tone];
        const Icon = e.icon;
        const { value, caption } = lcdValue(e.remaining, e.unit, isLate(e.remaining, e.severity));
        return (
          <button
            key={e.id}
            type="button"
            onClick={() => onPick(e)}
            aria-label={`${e.label}: ${e.remainingLabel}. Tap for details.`}
            className={`grid w-full grid-cols-[30px_minmax(0,1fr)_56px] items-center gap-2.5 py-2 text-left active:bg-white/[0.04] ${
              i > 0 ? 'border-t border-dashed border-white/[0.07]' : ''
            }`}
          >
            <span className={overdue ? 'telltale-pulse' : ''} style={{ color }}>
              <Icon className="h-[26px] w-[26px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color }}>
                {e.label}
              </span>
              <SegmentBar className="mt-1" lit={segmentsLit(e.progress, 8, overdue)} total={8} color={color} />
            </span>
            <span className="readout text-right text-[18px] leading-none" style={{ color }}>
              {value}
              <small className="block text-[9px] font-semibold tracking-[0.1em] opacity-60">{caption}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
