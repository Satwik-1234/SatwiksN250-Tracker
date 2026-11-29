'use client';

import React from 'react';
import { TANK_L, LOW_LAMP_L, LAST_BAR_L, type FuelIn } from '@/lib/analytics/core';
import { fuelingStats } from '@/lib/analytics/sections';
import { Box, Tiles, StatusChip, Empty, th, td, num, shortDay, monthLabel, useTip, RAG_COLOR } from '@/components/analytics/kit';
import { Bars, RangeBar } from '@/components/analytics/charts';

const DAY = 864e5;

export function FuelingTab({ logs, kmpl, litresNow }: { logs: FuelIn[]; kmpl: number; litresNow: number | null }) {
  const { tip, bind } = useTip();
  const f = React.useMemo(() => fuelingStats(logs), [logs]);
  const sorted = React.useMemo(() => [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.odometer - b.odometer), [logs]);

  const rangeKm = TANK_L * kmpl;
  const lowKm = LOW_LAMP_L * kmpl;
  const lastKm = LAST_BAR_L * kmpl;

  // "Today" is read after mount, so render stays pure.
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
  }, []);

  // Pace over the last 60 days, for the next-refill estimate.
  const nextRefill = React.useMemo(() => {
    if (now === null || litresNow === null || sorted.length < 2) return null;
    const lastLog = sorted[sorted.length - 1];
    const cut = new Date(lastLog.date).getTime() - 60 * DAY;
    const old = sorted.find((l) => new Date(l.date).getTime() >= cut) ?? sorted[0];
    const days = (new Date(lastLog.date).getTime() - new Date(old.date).getTime()) / DAY;
    const pace = days > 0 ? (lastLog.odometer - old.odometer) / days : 0;
    if (!(pace > 0)) return null;
    const kmToLamp = litresNow * kmpl - lowKm;
    const d = new Date(now + Math.max(0, kmToLamp / pace) * DAY);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }, [now, litresNow, sorted, kmpl, lowKm]);

  const recent = [...sorted].reverse().slice(0, 10);
  const prevOdo = (l: FuelIn) => {
    const i = sorted.indexOf(l);
    return i > 0 ? l.odometer - sorted[i - 1].odometer : null;
  };

  if (!f.fills) return <Box title="Fueling"><Empty>No refills logged yet.</Empty></Box>;

  return (
    <div>
      <Tiles
        items={[
          { label: 'Fills', value: String(f.fills) },
          { label: 'Litres', value: f.litres.toFixed(0) },
          { label: 'Avg ₹/L', value: f.avgPrice.toFixed(1), rag: f.priceRag(f.avgPrice) },
          { label: 'Avg gap', value: `${Math.round(f.avgGapDays)}d` },
        ]}
      />

      {kmpl > 0 && (
        <Box title="Fuel strategy" note={`${TANK_L} L at ${kmpl.toFixed(1)} km/L`}>
          <div className="px-3 py-2.5">
            <RangeBar rangeKm={rangeKm} lowKm={lowKm} lastKm={lastKm} />
            <div className="mt-1.5 flex flex-wrap gap-2.5 text-[10.5px] text-ink-2">
              <span><StatusChip rag="G">{Math.round(rangeKm)} km full</StatusChip></span>
              <span><StatusChip rag="Y">low lamp · {Math.round(lowKm)} km</StatusChip></span>
              <span><StatusChip rag="R">last bar · {Math.round(lastKm)} km</StatusChip></span>
              {nextRefill && <span className="font-mono">next fill ≈ {nextRefill}</span>}
            </div>
          </div>
        </Box>
        )}

      <Box title="Fill-up log" note={`₹/L vs median ₹${f.medianPrice.toFixed(1)}`} footer="₹/L: green at or below the median, yellow up to +2%, red above. F = full tank, P = top-up.">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Date</th><th className={th}>Brand</th><th className={`${th} text-right`}>L</th><th className={`${th} text-right`}>₹</th>
              <th className={`${th} text-right`}>₹/L</th><th className={th}>Fill</th><th className={`${th} text-right`}>km since</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((l) => {
              const k = f.priceRag(l.pricePerLitre);
              const since = prevOdo(l);
              return (
                <tr key={l.date + l.odometer}>
                  <td className={`${td} font-mono`}>{shortDay(l.date)}</td>
                  <td className={`${td} whitespace-nowrap`}>{l.brand || 'Other'}</td>
                  <td className={`${td} ${num}`}>{l.fuelAmount}</td>
                  <td className={`${td} ${num}`}>{Math.round(l.totalCost)}</td>
                  <td className={`${td} text-right`}><StatusChip rag={k}>{Number(l.pricePerLitre).toFixed(1)}</StatusChip></td>
                  <td className={td}><StatusChip rag={l.isFullTank ? 'N' : 'Y'} symbol={false}>{l.isFullTank ? 'F' : 'P'}</StatusChip></td>
                  <td className={`${td} ${num}`}>{since !== null && since >= 0 ? Math.round(since) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Box>

      <Box title="Fill cadence" note="days between fills" footer="Green under 10 days, yellow 10–14, red over 14.">
        <div className="px-3 py-2.5">
          <Bars
            data={f.gaps.map((g) => ({ label: shortDay(g.date), value: g.days, tip: `${shortDay(g.date)}: ${g.days} days since the last fill` }))}
            yMax={Math.max(20, Math.ceil(Math.max(...f.gaps.map((g) => g.days), 0) / 10) * 10)}
            colorOf={(d) => RAG_COLOR[d.value > 14 ? 'R' : d.value >= 10 ? 'Y' : 'G']}
            bind={bind}
          />
        </div>
      </Box>

      <Box title="Fuel spend per month" note="₹">
        <div className="px-3 py-2.5">
          <Bars
            data={f.spendByMonth.map((m) => ({ label: m.month, value: m.amount, tip: `${monthLabel(m.month)}: ₹${m.amount.toLocaleString('en-IN')}` }))}
            yMax={Math.max(1000, Math.ceil(Math.max(...f.spendByMonth.map((m) => m.amount), 0) / 1000) * 1000)}
            fmt={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : String(Math.round(v)))}
            label={(d) => monthLabel(d.label)}
            showValues
            bind={bind}
          />
        </div>
      </Box>
      {tip}
    </div>
  );
}
