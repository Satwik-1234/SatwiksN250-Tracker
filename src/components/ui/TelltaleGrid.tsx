'use client';

import React from 'react';
import type { ConsoleEntry } from '@/lib/care';
import { lampTone, TONE_COLOR } from '@/lib/lcd';

/**
 * Every lamp at a glance, like the telltale panel above a real cluster: the full glyph,
 * lit in its colour (green fine, amber due soon, red overdue, blue service info).
 */
export function TelltaleGrid({ entries, onPick }: { entries: ConsoleEntry[]; onPick: (e: ConsoleEntry) => void }) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-9 gap-x-1 gap-y-3" role="group" aria-label="Telltale lamps">
      {entries.map((e) => {
        const tone = lampTone(e.severity, e.kind);
        const color = TONE_COLOR[tone];
        const Icon = e.icon;
        const overdue = e.severity === 'overdue';
        return (
          <button
            key={e.id}
            type="button"
            onClick={() => onPick(e)}
            aria-label={`${e.label}: ${e.remainingLabel}. Tap for details.`}
            className="flex flex-col items-center gap-1.5 rounded-xl py-1.5 hover:bg-white/[0.05] active:scale-95 transition-transform"
          >
            <span
              className={overdue ? 'telltale-pulse' : ''}
              style={{
                color,
                display: 'inline-flex',
                filter: `drop-shadow(0 0 3px color-mix(in srgb, ${color} 85%, transparent)) drop-shadow(0 0 11px color-mix(in srgb, ${color} 45%, transparent))`,
              }}
            >
              <Icon className="h-8 w-8" />
            </span>
            <span className="w-full truncate px-0.5 text-center font-display text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/45">
              {e.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
