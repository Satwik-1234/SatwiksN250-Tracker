'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import type { ConsoleEntry } from '@/lib/care';
import { lampTone, TONE_COLOR, segmentsLit, lcdValue, isLate } from '@/lib/lcd';
import { SegmentBar } from '@/components/ui/SegmentBar';

const shortDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

/**
 * The cluster's info screen for one lamp: a graphite bottom sheet with a black LCD.
 * Fixed colours only — it looks the same in both themes, like real hardware.
 */
export function LcdPopup({
  entry,
  onDone,
  onLater,
  onEdit,
  onStock,
}: {
  entry: ConsoleEntry | null;
  onDone: (e: ConsoleEntry) => void;
  onLater: () => void;
  /** Opens the "set last done" editor (saving it needs the owner). */
  onEdit?: (e: ConsoleEntry) => void;
  /** Marks the part as never replaced: its clock runs from delivery. */
  onStock?: (e: ConsoleEntry) => void;
}) {
  const doneRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!entry) return;
    doneRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onLater();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onLater]);

  if (!entry || typeof document === 'undefined') return null;

  const overdue = entry.severity === 'overdue';
  const tone = lampTone(entry.severity, entry.kind);
  const color = TONE_COLOR[tone];
  const Icon = entry.icon;
  const { value, caption } = lcdValue(entry.remaining, entry.unit, isLate(entry.remaining, entry.severity));
  const isService = entry.kind === 'service';
  const status = isService
    ? entry.detail
    : `Every ${entry.interval.toLocaleString('en-IN')} ${entry.unit === 'km' ? 'km' : 'days'}${entry.lastDoneDate ? ` · last done ${shortDate(entry.lastDoneDate)}` : ''}`;
  const tip = isService ? entry.remainingLabel : entry.detail;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={`${entry.label} details`}>
      <div className="absolute inset-0 bg-black/45 animate-fade-in" onClick={onLater} />
      <div
        className="relative w-full max-w-md m-2.5 rounded-[26px] text-white animate-sheet-up flex flex-col max-h-[85dvh]"
        style={{ background: 'var(--color-hero)' }}
      >
        <div className="overflow-y-auto px-[18px] pt-[18px]">
          <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-white/20" />
          <div className="lcd-panel p-3.5">
            <div className="flex items-center gap-3">
              <span className={overdue ? 'telltale-pulse' : ''} style={{ color }}>
                <Icon className="h-10 w-10" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-[20px] font-bold uppercase leading-tight tracking-[0.06em]" style={{ color }}>
                  {entry.label}
                </div>
                <div className="text-xs text-white/55">{status}</div>
              </div>
            </div>
            <div className="readout mt-3 text-[46px] leading-none" style={{ color }}>
              {value} <small className="text-[15px] tracking-[0.06em] text-white/50">{caption}</small>
            </div>
            <SegmentBar className="mt-2.5" lit={segmentsLit(entry.progress, 6, overdue)} total={6} color={color} />
            {tip && <p className="mt-3 text-[12.5px] leading-relaxed text-white/70">{tip}</p>}
          </div>
        </div>
        <div className="sticky bottom-0 px-[18px] pb-[18px] pt-3.5">
          <div className="flex gap-2">
            <button
              ref={doneRef}
              type="button"
              onClick={() => onDone(entry)}
              className="flex-1 h-12 rounded-xl bg-[#1f56d6] text-sm font-bold text-white active:scale-[0.98] transition-transform"
            >
              {isService ? 'Log service' : 'Done ✓'}
            </button>
            <button type="button" onClick={onLater} className="flex-1 h-12 rounded-xl bg-white/10 text-sm font-bold text-white">
              Later
            </button>
          </div>
          {!isService && (onEdit || onStock) && (
            <div className="mt-2.5 flex items-center justify-center gap-5">
              {onEdit && (
                <button type="button" onClick={() => onEdit(entry)} className="text-xs font-medium text-white/50 underline underline-offset-2">
                  Edit last done
                </button>
              )}
              {onStock && (
                <button type="button" onClick={() => onStock(entry)} className="text-xs font-medium text-white/50 underline underline-offset-2">
                  Still stock (never replaced)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
