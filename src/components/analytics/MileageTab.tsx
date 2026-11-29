'use client';

import React from 'react';
import { rag, type Tank } from '@/lib/analytics/core';
import { rideRows, efficiencyBands, kmPerDay, type RideIn } from '@/lib/analytics/sections';
import { Box, Tiles, StatusChip, Empty, th, td, num, fmtSigned, shortDay, useTip } from '@/components/analytics/kit';
import { DeltaTrace, CalendarHeatmap } from '@/components/analytics/charts';

export function MileageTab({
  tanks,
  base,
  price,
  rides,
  odoPoints,
}: {
  tanks: Tank[];
  base: number;
  price: number;
  rides: RideIn[];
  odoPoints: { date: string; odometer: number }[];
}) {
  const { tip, bind } = useTip();
  const exact = tanks.filter((t) => !t.estimated);
  const last = exact[exact.length - 1];
  const best = Math.max(...exact.map((t) => t.kmpl));
  const worst = Math.min(...exact.map((t) => t.kmpl));
  const rows = React.useMemo(() => rideRows(rides, base, price), [rides, base, price]);
  const bands = React.useMemo(() => efficiencyBands(rides, base), [rides, base]);
  const perDay = React.useMemo(() => kmPerDay(odoPoints), [odoPoints]);
  const latest = rows[0];
  const prevBest = rows.length > 1 ? Math.max(...rows.slice(1).map((r) => r.kmpl)) : null;
  const calStart = Object.keys(perDay).sort()[0];
  const calEnd = Object.keys(perDay).sort().slice(-1)[0];

  return (
    <div>
      <Tiles
        items={[
          { label: 'Baseline', value: base.toFixed(1) },
          { label: 'Last tank', value: last ? last.kmpl.toFixed(1) : '—', rag: last ? rag(last.kmpl - base) : 'N' },
          { label: 'Best', value: best.toFixed(1), rag: 'G' },
          { label: 'Worst', value: worst.toFixed(1), rag: 'R' },
        ]}
      />

      <Box title="Ride debrief · latest" note={latest ? `${shortDay(latest.date)} · ${latest.km} km · ${latest.tripType}` : undefined}>
        {latest ? (
          <div className="px-3 py-2.5 text-[13.5px] font-semibold leading-snug">
            <StatusChip rag={latest.rag} symbol={false}>{latest.grade}</StatusChip>{' '}
            {prevBest !== null && latest.kmpl > prevBest ? 'New best: ' : ''}
            <span className="text-accent-fg">{latest.kmpl.toFixed(1)} km/L</span>, {fmtSigned(latest.delta)} vs baseline.
            {latest.mid ? ` MID read ${latest.mid} (${fmtSigned(latest.mid - latest.kmpl)}).` : ''}
          </div>
        ) : (
          <Empty>Log a ride to get a debrief.</Empty>
        )}
      </Box>

      <Box title="Delta trace · tanks" note={`km/L vs baseline ${base.toFixed(1)}`} footer="Dashed bars are estimated from the fuel bars.">
        <div className="px-3 py-2.5">
          <DeltaTrace tanks={tanks} base={base} bind={bind} />
        </div>
      </Box>

      <Box title="Ride log" note="newest first">
        {rows.length ? (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Date</th><th className={th}>Type</th><th className={`${th} text-right`}>km</th><th className={`${th} text-right`}>km/L</th>
                <th className={`${th} text-right`}>Δ</th><th className={`${th} text-right`}>₹</th><th className={`${th} text-right`}>Gr</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date + r.km}>
                  <td className={`${td} font-mono`}>{shortDay(r.date)}</td>
                  <td className={td}>{r.tripType}</td>
                  <td className={`${td} ${num}`}>{r.km}</td>
                  <td className={`${td} ${num}`}>{r.kmpl.toFixed(1)}</td>
                  <td className={`${td} text-right`}><StatusChip rag={r.rag}>{fmtSigned(r.delta)}</StatusChip></td>
                  <td className={`${td} ${num}`} style={{ color: r.saved >= 0 ? 'var(--rag-g-tx)' : 'var(--rag-r-tx)' }}>
                    {r.saved >= 0 ? '+' : '−'}{Math.abs(Math.round(r.saved))}
                  </td>
                  <td className={`${td} text-right`}><StatusChip rag={r.rag} symbol={false}>{r.grade}</StatusChip></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No rides logged yet.</Empty>
        )}
      </Box>

      <Box title="Efficiency window" note="by ride distance">
        {bands.length ? (
          <table className="w-full border-collapse">
            <thead>
              <tr><th className={th}>Distance</th><th className={`${th} text-right`}>Rides</th><th className={`${th} text-right`}>km/L</th><th className={`${th} text-right`}>Δ</th><th className={th}>Status</th></tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.label}>
                  <td className={td}>{b.label}</td>
                  <td className={`${td} ${num}`}>{b.n}</td>
                  <td className={`${td} ${num}`}>{b.avg.toFixed(1)}</td>
                  <td className={`${td} text-right`}><StatusChip rag={b.rag}>{fmtSigned(b.delta)}</StatusChip></td>
                  <td className={td}><StatusChip rag={b.rag} symbol={false}>{b.rag === 'G' ? 'IN WINDOW' : b.rag === 'Y' ? 'MARGINAL' : 'OUT'}</StatusChip></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Log a few rides to find your efficient distance.</Empty>
        )}
      </Box>

      <Box title="Riding calendar" note="km per day">
        <div className="px-3 py-2.5">
          {calStart ? <CalendarHeatmap perDay={perDay} start={calStart} end={calEnd} steps={[15, 30, 50]} unit="km" bind={bind} /> : <Empty>No riding yet.</Empty>}
        </div>
      </Box>
      {tip}
    </div>
  );
}
