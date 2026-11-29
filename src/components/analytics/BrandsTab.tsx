'use client';

import React from 'react';
import type { Tank, FuelIn } from '@/lib/analytics/core';
import { brandBoard, brandMonthGrid, litresByBrandMonth } from '@/lib/analytics/sections';
import { Box, StatusChip, Empty, th, td, num, fmtSigned, useTip } from '@/components/analytics/kit';
import { BrandMonthGrid, StackedBars } from '@/components/analytics/charts';

const CAT = ['var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)'];

export function BrandsTab({ tanks, logs, base }: { tanks: Tank[]; logs: FuelIn[]; base: number }) {
  const { tip, bind } = useTip();
  const board = React.useMemo(() => brandBoard(tanks, logs, base), [tanks, logs, base]);
  // Up to four named brands by litres; the rest fold into "Other".
  const top = React.useMemo(() => [...board].filter((b) => b.brand !== 'Other').sort((a, b) => b.litres - a.litres).slice(0, 4).map((b) => b.brand), [board]);
  const grid = React.useMemo(() => brandMonthGrid(tanks, base), [tanks, base]);
  const gridBrands = top.filter((b) => grid.brands.includes(b));
  const share = React.useMemo(() => litresByBrandMonth(logs, top), [logs, top]);
  const colors: Record<string, string> = Object.fromEntries([...top.map((b, i) => [b, CAT[i]]), ['Other', 'var(--cat-5)']]);
  const keys = [...top, 'Other'];
  const yMax = Math.max(10, Math.ceil(Math.max(...share.map((m) => Object.values(m.byBrand).reduce((a, b) => a + b, 0)), 0) / 10) * 10);

  const best = board.filter((b) => b.tanks >= 3 && b.kmpl !== null).sort((a, b) => (b.kmpl ?? 0) - (a.kmpl ?? 0))[0];

  if (!board.length) return <Box title="Brands"><Empty>No refills logged yet.</Empty></Box>;

  return (
    <div>
      <Box
        title="Brand leaderboard"
        note="tanks ridden on each brand"
        footer="A tank counts for the brand you filled it with at the start, the petrol you actually rode on. Confidence: HIGH 5+ tanks, MED 3–4, LOW 2 or fewer."
      >
        <p className="px-3 pt-2.5 text-[13.5px] font-semibold leading-snug">
          {best ? (
            <>Best-evidenced brand: <span className="text-accent-fg">{best.brand}</span>, {best.kmpl!.toFixed(1)} km/L over {best.tanks} tanks.</>
          ) : (
            'Not enough tanks per brand yet.'
          )}
        </p>
        <table className="mt-1 w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Brand</th><th className={`${th} text-right`}>Tanks</th><th className={`${th} text-right`}>Litres</th>
              <th className={`${th} text-right`}>₹/L</th><th className={`${th} text-right`}>km/L</th><th className={`${th} text-right`}>Δ</th><th className={th}>Conf.</th>
            </tr>
          </thead>
          <tbody>
            {board.map((b) => (
              <tr key={b.brand}>
                <td className={`${td} whitespace-nowrap font-semibold`}>{b.brand}</td>
                <td className={`${td} ${num}`}>{b.tanks}</td>
                <td className={`${td} ${num}`}>{b.litres.toFixed(1)}</td>
                <td className={`${td} ${num}`}>{b.avgPrice ? b.avgPrice.toFixed(1) : '—'}</td>
                <td className={`${td} ${num}`}>{b.kmpl !== null ? b.kmpl.toFixed(1) : '—'}</td>
                <td className={`${td} text-right`}>{b.rag && b.delta !== null ? <StatusChip rag={b.rag}>{fmtSigned(b.delta)}</StatusChip> : <StatusChip rag="N">—</StatusChip>}</td>
                <td className={td}><StatusChip rag={b.conf === 'HIGH' ? 'G' : b.conf === 'MED' ? 'Y' : 'N'} symbol={false}>{b.conf}</StatusChip></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>

      <Box title="Performance per month by brand" note="avg km/L · n tanks" footer={`Colour vs baseline ${base.toFixed(1)} km/L. Dashed cells are estimated from the fuel bars.`}>
        <div className="px-2 py-2">
          {gridBrands.length ? <BrandMonthGrid brands={gridBrands} months={grid.months} cell={grid.cell} /> : <Empty>No tanks yet.</Empty>}
        </div>
      </Box>

      <Box title="Litres by brand per month" note="where you fill">
        <div className="px-3 py-2.5">
          <StackedBars data={share.map((m) => ({ label: m.month, values: m.byBrand }))} keys={keys} colors={colors} yMax={yMax} fmt={(v) => `${Math.round(v)} L`} bind={bind} />
          <div className="mt-1.5 flex flex-wrap gap-2.5 text-[10.5px] text-ink-2">
            {keys.map((k) => (
              <span key={k}><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: colors[k] }} />{k}</span>
            ))}
          </div>
        </div>
      </Box>
      {tip}
    </div>
  );
}
