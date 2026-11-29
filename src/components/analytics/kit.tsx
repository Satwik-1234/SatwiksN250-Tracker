'use client';

import React from 'react';
import type { Rag } from '@/lib/analytics/core';

export type RagN = Rag | 'N';

const RAG_SYM: Record<RagN, string> = { G: '▲', Y: '●', R: '▼', N: '' };
const RAG_CLS: Record<RagN, string> = {
  G: 'bg-[var(--rag-g-bg)] text-[var(--rag-g-tx)]',
  Y: 'bg-[var(--rag-y-bg)] text-[var(--rag-y-tx)]',
  R: 'bg-[var(--rag-r-bg)] text-[var(--rag-r-tx)]',
  N: 'bg-[var(--color-chip-bg)] text-[var(--color-chip-fg)]',
};
export const RAG_COLOR: Record<Rag, string> = { G: 'var(--rag-g)', Y: 'var(--rag-y)', R: 'var(--rag-r)' };

/** Status chip: colour plus a symbol, so status never relies on colour alone. */
export function StatusChip({ rag, children, symbol = true }: { rag: RagN; children: React.ReactNode; symbol?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${RAG_CLS[rag]}`}>
      {symbol && RAG_SYM[rag] && <span aria-hidden="true">{RAG_SYM[rag]}</span>}
      {children}
    </span>
  );
}

export function Tiles({ items }: { items: { label: string; value: string; rag?: RagN }[] }) {
  return (
    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
      {items.map((it) => {
        const r = it.rag ?? 'N';
        return (
          <div key={it.label} className={`rounded-[10px] border px-1.5 py-2 text-center ${r === 'N' ? 'border-[var(--color-border)] bg-surface' : `border-transparent ${RAG_CLS[r]}`}`}>
            <div className="font-display text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-3">{it.label}</div>
            <div className="mt-0.5 font-mono text-[16px] font-bold tabular-nums">
              {r !== 'N' && <span aria-hidden="true">{RAG_SYM[r]} </span>}
              {it.value}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A section: grey header bar with a condensed title, then the content. */
export function Box({ title, note, children, footer }: { title: string; note?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="mt-2.5 overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-surface">
      <header className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] bg-surface-2 px-3 py-2">
        <h3 className="font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink-1">{title}</h3>
        {note && <span className="text-right text-[10.5px] text-ink-3">{note}</span>}
      </header>
      {children}
      {footer && <p className="px-3 pb-2.5 pt-1.5 text-[10.5px] leading-snug text-ink-3">{footer}</p>}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-3 py-4 text-sm text-ink-3">{children}</p>;
}

/** Shared table look: condensed headers, mono numbers. */
export const th = 'px-1.5 py-1.5 text-left font-display text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-3 border-b border-[var(--color-border)]';
export const td = 'px-1.5 py-1.5 border-b border-[var(--color-border)]/60 text-[11.5px] align-middle';
export const num = 'text-right font-mono tabular-nums';

/** A tooltip that follows the pointer, and shows on tap for touch screens. */
export function useTip() {
  const [state, setState] = React.useState<{ text: string; x: number; y: number } | null>(null);
  const bind = React.useCallback(
    (text: string) => ({
      onMouseMove: (e: React.MouseEvent) => setState({ text, x: e.clientX, y: e.clientY }),
      onMouseLeave: () => setState(null),
      onClick: (e: React.MouseEvent) => setState((s) => (s && s.text === text ? null : { text, x: e.clientX, y: e.clientY })),
      style: { cursor: 'pointer' } as React.CSSProperties,
    }),
    []
  );
  const tip = state ? (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[80] rounded-lg bg-inverse px-2 py-1 text-xs text-inverse-fg shadow-lg"
      style={{ left: Math.min(state.x + 12, (typeof window !== 'undefined' ? window.innerWidth : 400) - 180), top: state.y - 34 }}
    >
      {state.text}
    </div>
  ) : null;
  return { tip, bind };
}

export const fmtSigned = (d: number, p = 1) => `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(p)}`;
export const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
export const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleString('en', { month: 'short' });
