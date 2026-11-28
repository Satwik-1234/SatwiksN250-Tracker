'use client';

import React from 'react';
import type { CareSeverity } from '@/lib/care';
import { lampTone, TONE_COLOR } from '@/lib/lcd';

export interface TelltaleItem {
  id: string;
  label: string;
  icon: React.ElementType;
  severity: CareSeverity;
  kind: 'care' | 'service';
}

const WORD: Record<CareSeverity, string> = { good: 'good', fair: 'getting there', warn: 'due soon', overdue: 'overdue' };

/**
 * A row of instrument-cluster telltale lamps in cluster colours (green fine, amber due soon,
 * red overdue, blue service info). Tapping a lamp opens its LCD info screen.
 */
export const ClusterTelltales: React.FC<{ items: TelltaleItem[]; onPick: (id: string) => void }> = ({ items, onPick }) => {
  if (items.length === 0) return null;

  return (
    <div className="flex items-center gap-1 sm:gap-2" role="group" aria-label="Maintenance warning lights">
      {items.map((item) => {
        const tone = lampTone(item.severity, item.kind);
        const color = TONE_COLOR[tone];
        const overdue = item.severity === 'overdue';
        const Icon = item.icon;
        const glow =
          tone === 'off'
            ? 'none'
            : `drop-shadow(0 0 3px color-mix(in srgb, ${color} 85%, transparent)) drop-shadow(0 0 10px color-mix(in srgb, ${color} 45%, transparent))`;
        const title = `${item.label}: ${WORD[item.severity]}. Tap for details.`;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item.id)}
            title={title}
            aria-label={title}
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] hover:bg-white/[0.07] active:scale-95 transition-transform"
          >
            <span className={overdue ? 'telltale-pulse' : ''} style={{ color, filter: glow, display: 'inline-flex' }}>
              <Icon className="h-[26px] w-[26px]" />
            </span>
          </button>
        );
      })}
    </div>
  );
};
