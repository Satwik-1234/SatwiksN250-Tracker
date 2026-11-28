'use client';

import React from 'react';
import type { Tank } from '@/lib/analytics/core';
import { rag } from '@/lib/analytics/core';
import { RAG_COLOR, monthLabel, fmtSigned } from '@/components/analytics/kit';

type Bind = (text: string) => Record<string, unknown>;
const AX = { fontSize: 9.5, fill: 'var(--color-text-3)', fontFamily: 'var(--font-mono)' } as const;
const GRID = 'var(--color-grid)';

/** Each tank vs the baseline: bars above (green), inside ±2 (yellow), below (red). Estimated tanks dashed. */
export function DeltaTrace({ tanks, base, bind }: { tanks: Tank[]; base: number; bind: Bind }) {
  const x0 = 30, x1 = 394, y0 = 6, y1 = 145;
  const span = Math.max(10, Math.ceil(Math.max(...tanks.map((t) => Math.abs(t.kmpl - base)), 0) / 10) * 10);
  const sy = (v: number) => y0 + ((span - v) / (2 * span)) * (y1 - y0);
  const w = (x1 - x0) / Math.max(1, tanks.length);
  const ticks = [-span, -span / 2, 0, span / 2, span];
  return (
    <svg viewBox="0 0 400 165" className="block h-auto w-full overflow-visible" role="img" aria-label="Each tank against the baseline">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x0} x2={x1} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? 'var(--color-text-3)' : GRID} />
          <text x={x0 - 4} y={sy(v) + 3} textAnchor="end" style={AX}>{v > 0 ? `+${v}` : v}</text>
        </g>
      ))}
      <rect x={x0} y={sy(2)} width={x1 - x0} height={sy(-2) - sy(2)} fill="rgba(232,164,0,.10)" />
      {tanks.map((t, i) => {
        const d = t.kmpl - base;
        const col = RAG_COLOR[rag(d)];
        const top = d >= 0 ? sy(d) : sy(0);
        return (
          <g key={t.end}>
            <rect
              x={x0 + i * w + 3}
              y={top}
              width={Math.max(2, w - 6)}
              height={Math.max(2, Math.abs(sy(d) - sy(0)))}
              rx={3}
              fill={col}
              fillOpacity={t.estimated ? 0.4 : 1}
              stroke={t.estimated ? col : 'none'}
              strokeDasharray={t.estimated ? '3 2' : undefined}
              {...bind(`${new Date(t.end).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} · ${t.brand}: ${t.kmpl} km/L (${fmtSigned(d)})${t.estimated ? ' · estimated' : ''}`)}
            />
            {i % 2 === 0 && (
              <text x={x0 + i * w + w / 2} y={y1 + 13} textAnchor="middle" style={AX}>
                {new Date(t.end).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** One series of bars with a single y-axis. `colorOf` lets a bar wear a status colour. */
export function Bars({
  data,
  yMax,
  fmt = (v) => String(v),
  colorOf = () => 'var(--cat-1)',
  label = (d) => d.label,
  showValues = false,
  bind,
}: {
  data: { label: string; value: number; tip: string }[];
  yMax: number;
  fmt?: (v: number) => string;
  colorOf?: (d: { label: string; value: number }) => string;
  label?: (d: { label: string; value: number }) => string;
  showValues?: boolean;
  bind: Bind;
}) {
  const x0 = 34, x1 = 394, y1 = 118;
  const sy = (v: number) => y1 - (Math.min(v, yMax) / yMax) * (y1 - 8);
  const w = (x1 - x0) / Math.max(1, data.length);
  const thin = data.length > 12;
  return (
    <svg viewBox="0 0 400 140" className="block h-auto w-full overflow-visible">
      {[0, yMax / 2, yMax].map((v) => (
        <g key={v}>
          <line x1={x0} x2={x1} y1={sy(v)} y2={sy(v)} stroke={GRID} />
          <text x={x0 - 5} y={sy(v) + 3} textAnchor="end" style={AX}>{fmt(v)}</text>
        </g>
      ))}
      {data.map((d, i) => (
        <g key={`${d.label}-${i}`}>
          <rect x={x0 + i * w + (thin ? 2 : 8)} y={sy(d.value)} width={Math.max(2, w - (thin ? 4 : 16))} height={Math.max(1, y1 - sy(d.value))} rx={thin ? 2 : 4} fill={colorOf(d)} {...bind(d.tip)} />
          {!thin && <text x={x0 + i * w + w / 2} y={y1 + 13} textAnchor="middle" style={AX}>{label(d)}</text>}
          {showValues && !thin && <text x={x0 + i * w + w / 2} y={sy(d.value) - 4} textAnchor="middle" style={AX}>{fmt(d.value)}</text>}
        </g>
      ))}
    </svg>
  );
}

/** Stacked bars on one axis (e.g. litres by brand per month). A 2px gap separates segments. */
export function StackedBars({
  data,
  keys,
  colors,
  yMax,
  fmt,
  bind,
}: {
  data: { label: string; values: Record<string, number> }[];
  keys: string[];
  colors: Record<string, string>;
  yMax: number;
  fmt: (v: number) => string;
  bind: Bind;
}) {
  const x0 = 34, x1 = 394, y1 = 122;
  const sy = (v: number) => y1 - (v / yMax) * (y1 - 6);
  const w = (x1 - x0) / Math.max(1, data.length);
  return (
    <svg viewBox="0 0 400 140" className="block h-auto w-full overflow-visible">
      {[0, yMax / 2, yMax].map((v) => (
        <g key={v}>
          <line x1={x0} x2={x1} y1={sy(v)} y2={sy(v)} stroke={GRID} />
          <text x={x0 - 5} y={sy(v) + 3} textAnchor="end" style={AX}>{fmt(v)}</text>
        </g>
      ))}
      {data.map((d, i) => {
        let y = y1;
        return (
          <g key={d.label}>
            {keys.map((k) => {
              const v = d.values[k] || 0;
              if (!v) return null;
              const h = y1 - sy(v);
              y -= h;
              return <rect key={k} x={x0 + i * w + 8} y={y} width={Math.max(2, w - 16)} height={Math.max(1, h - 2)} rx={2} fill={colors[k]} {...bind(`${monthLabel(d.label)} · ${k}: ${fmt(v)}`)} />;
            })}
            <text x={x0 + i * w + w / 2} y={y1 + 13} textAnchor="middle" style={AX}>{monthLabel(d.label)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Range from a full tank, with the low-fuel lamp (yellow) and last bar (red) zones. */
export function RangeBar({ rangeKm, lowKm, lastKm }: { rangeKm: number; lowKm: number; lastKm: number }) {
  const sx = (v: number) => 8 + (v / rangeKm) * 384;
  return (
    <svg viewBox="0 0 400 54" className="block h-auto w-full" role="img" aria-label={`Full tank range ${Math.round(rangeKm)} km`}>
      <rect x={sx(0)} y={8} width={sx(lastKm) - sx(0)} height={18} rx={4} fill="var(--rag-r)" />
      <rect x={sx(lastKm) + 2} y={8} width={Math.max(0, sx(lowKm) - sx(lastKm) - 2)} height={18} fill="var(--rag-y)" />
      <rect x={sx(lowKm) + 2} y={8} width={Math.max(0, sx(rangeKm) - sx(lowKm) - 2)} height={18} rx={4} fill="var(--rag-g)" />
      {[
        [0, '0', 'start'],
        [lastKm, String(Math.round(lastKm)), 'middle'],
        [lowKm, String(Math.round(lowKm)), 'middle'],
        [rangeKm, `${Math.round(rangeKm)} km`, 'end'],
      ].map(([v, t, a]) => (
        <text key={String(t)} x={sx(Number(v))} y={42} textAnchor={a as 'start'} style={AX}>{t}</text>
      ))}
    </svg>
  );
}

/** Brand × month grid of km/L cells in status colours; estimated cells get a dashed ring. */
export function BrandMonthGrid({
  brands,
  months,
  cell,
}: {
  brands: string[];
  months: string[];
  cell: (b: string, m: string) => { kmpl: number; n: number; rag: 'G' | 'Y' | 'R'; estimated: boolean } | null;
}) {
  const cls = { G: 'bg-[var(--rag-g-bg)] text-[var(--rag-g-tx)]', Y: 'bg-[var(--rag-y-bg)] text-[var(--rag-y-tx)]', R: 'bg-[var(--rag-r-bg)] text-[var(--rag-r-tx)]' };
  return (
    <div className="overflow-x-auto no-scrollbar">
      <table className="w-full border-separate" style={{ borderSpacing: 3 }}>
        <thead>
          <tr>
            <th />
            {months.map((m) => (
              <th key={m} className="font-display text-[9px] font-bold uppercase tracking-[0.1em] text-ink-3">{monthLabel(m)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {brands.map((b) => (
            <tr key={b}>
              <td className="whitespace-nowrap pr-1 text-[11px] font-semibold">{b}</td>
              {months.map((m) => {
                const c = cell(b, m);
                if (!c) return <td key={m}><div className="rounded-md bg-surface-2 py-1.5 text-center font-mono text-[11px] text-ink-3/50">·</div></td>;
                return (
                  <td key={m}>
                    <div
                      className={`rounded-md py-1 text-center font-mono text-[11px] font-bold tabular-nums ${cls[c.rag]}`}
                      style={c.estimated ? { outline: '1.5px dashed currentColor', outlineOffset: -3 } : undefined}
                      title={`${b} · ${monthLabel(m)}: ${c.kmpl} km/L over ${c.n} tank${c.n > 1 ? 's' : ''}${c.estimated ? ' (estimated)' : ''}`}
                    >
                      {c.kmpl.toFixed(1)}
                      <small className="block text-[8.5px] font-medium opacity-80">n{c.n}{c.estimated ? ' est' : ''}</small>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Free-service timeline by km: done services filled, the next window boxed, the bike marked. */
export function ServiceTimeline({ odometer, done, nextWindow }: { odometer: number; done: { km: number; label: string }[]; nextWindow: { lo: number; hi: number; label: string } | null }) {
  const end = Math.max(15000, (nextWindow?.hi ?? 0) + 5000, odometer + 2000);
  const sx = (v: number) => 12 + (v / end) * 376;
  return (
    <svg viewBox="0 0 400 92" className="block h-auto w-full" role="img" aria-label="Service schedule">
      <line x1={sx(0)} x2={sx(end)} y1={40} y2={40} stroke="var(--color-border)" strokeWidth={6} strokeLinecap="round" />
      <line x1={sx(0)} x2={sx(odometer)} y1={40} y2={40} stroke="var(--cat-1)" strokeWidth={6} strokeLinecap="round" />
      {nextWindow && <rect x={sx(nextWindow.lo)} y={32} width={Math.max(4, sx(nextWindow.hi) - sx(nextWindow.lo))} height={16} rx={3} fill="var(--rag-g-bg)" stroke="var(--rag-g)" />}
      {done.map((d) => (
        <g key={d.label}>
          <circle cx={sx(d.km)} cy={40} r={6} fill="var(--rag-g)" stroke="var(--color-surface)" strokeWidth={2} />
          <text x={sx(d.km)} y={24} textAnchor="middle" style={AX}>{d.label} ✓</text>
        </g>
      ))}
      {nextWindow && <text x={sx((nextWindow.lo + nextWindow.hi) / 2)} y={24} textAnchor="middle" style={AX}>{nextWindow.label}</text>}
      <path d={`M${sx(odometer)},52 l-5,8 h10 z`} fill="var(--cat-1)" />
      <text x={sx(odometer)} y={74} textAnchor="middle" style={AX}>{`you · ${Math.round(odometer).toLocaleString('en-IN')}`}</text>
      {[0, end / 3, (2 * end) / 3, end].map((v) => (
        <text key={v} x={sx(v)} y={88} textAnchor="middle" style={AX}>{`${Math.round(v / 1000)}k`}</text>
      ))}
    </svg>
  );
}

/** GitHub-style calendar: one square per day, darker = more. */
export function CalendarHeatmap({ perDay, start, end, steps, unit, bind }: { perDay: Record<string, number>; start: string; end: string; steps: number[]; unit: string; bind: Bind }) {
  const ramp = ['var(--color-surface-2)', '#c9d6f4', '#93acec', '#5b84e0', '#1f56d6'];
  const s0 = new Date(`${start}T00:00:00Z`);
  const lastT = new Date(`${end}T00:00:00Z`).getTime();
  const dow = (s0.getUTCDay() + 6) % 7;
  const first = new Date(s0.getTime() - dow * 864e5);
  const weeks = Math.ceil((lastT - first.getTime()) / (7 * 864e5)) + 1;
  const cs = Math.min(12, Math.floor(380 / weeks) - 2);
  const lv = (v: number) => (v <= 0 ? 0 : steps.findIndex((s) => v < s) === -1 ? 4 : Math.max(1, steps.findIndex((s) => v < s)));
  const cells: React.ReactNode[] = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const t = first.getTime() + (w * 7 + d) * 864e5;
      if (t < s0.getTime() || t > lastT) continue;
      const key = new Date(t).toISOString().slice(0, 10);
      const v = perDay[key] || 0;
      cells.push(<rect key={key} x={10 + w * (cs + 2)} y={14 + d * (cs + 2)} width={cs} height={cs} rx={3} fill={ramp[lv(v)]} {...bind(`${key}: ${unit === 'km' ? `~${Math.round(v)} km` : `${v} ${unit}`}`)} />);
      if (new Date(t).getUTCDate() <= 7 && d === 0) {
        cells.push(<text key={`m${key}`} x={10 + w * (cs + 2)} y={9} style={AX}>{new Date(t).toLocaleString('en', { month: 'short', timeZone: 'UTC' })}</text>);
      }
    }
  }
  return (
    <div>
      <svg viewBox={`0 0 400 ${20 + 7 * (cs + 2)}`} className="block h-auto w-full">{cells}</svg>
      <div className="mt-1.5 flex items-center gap-1 text-[10.5px] text-ink-3">
        Less {ramp.map((c) => <i key={c} className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} More
      </div>
    </div>
  );
}
