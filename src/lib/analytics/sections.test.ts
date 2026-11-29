import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tanks } from './core.ts';
import { REAL, RIDES } from './fixture.ts';
import {
  dayKey,
  monthKey,
  rideRows,
  efficiencyBands,
  fuelingStats,
  brandBoard,
  brandMonthGrid,
  litresByBrandMonth,
  setupImpact,
  kmPerDay,
  countPerDay,
} from './sections.ts';

test('dayKey uses local time (IST)', () => {
  assert.equal(dayKey('2026-06-11T18:30:00.000Z', 330), '2026-06-12');
  assert.equal(monthKey('2026-06-30T19:00:00.000Z', 330), '2026-07');
});

test('ride rows: delta, grade, rupees saved, newest first', () => {
  const r = rideRows(RIDES, 38.15, 112.4)[0];
  assert.equal(r.date.slice(0, 10), '2026-11-25');
  assert.equal(r.grade, 'A');
  assert.equal(r.rag, 'G');
  assert.ok(Math.abs(r.saved - 27.5) < 0.5);
});

test('efficiency bands', () => {
  assert.deepEqual(
    efficiencyBands(RIDES, 38.15).map((b) => [b.label, b.n]),
    [['< 50 km', 1], ['50–150 km', 1], ['150–300 km', 2], ['300 km +', 3]]
  );
});

test('fueling stats: price rule and gap colours', () => {
  const f = fuelingStats(REAL, 330);
  assert.equal(f.fills, 21);
  assert.equal(f.priceRag(f.medianPrice), 'G');
  assert.equal(f.priceRag(f.medianPrice * 1.015), 'Y');
  assert.equal(f.priceRag(f.medianPrice * 1.03), 'R');
  assert.ok(f.gaps.length > 0);
  assert.ok(f.gaps.every((g) => g.rag === (g.days > 14 ? 'R' : g.days >= 10 ? 'Y' : 'G')));
  assert.ok(f.spendByMonth.some((m) => m.month === '2026-06' && m.amount > 4000));
});

test('brand board credits the starting brand and grades confidence', () => {
  const b = brandBoard(tanks(REAL), REAL, 38.15);
  const jio = b.find((x) => x.brand === 'Jio-BP')!;
  assert.equal(jio.tanks, 6);
  assert.equal(jio.conf, 'HIGH');
  assert.ok(Math.abs(jio.kmpl! - 41.0) < 0.1);
  assert.equal(b.find((x) => x.brand === 'BPCL')!.kmpl, null);
});

test('missing brand folds into Other', () => {
  const logs = REAL.map((l, i) => (i === 3 ? { ...l, brand: undefined } : l));
  assert.ok(litresByBrandMonth(logs, ['Jio-BP', 'Nayara', 'IOCL', 'HPCL'], 330).some((m) => (m.byBrand.Other || 0) > 0));
});

test('brand x month grid', () => {
  const g = brandMonthGrid(tanks(REAL), 38.15, 330);
  assert.equal(g.cell('Jio-BP', '2026-09')!.kmpl, 55.6);
  assert.equal(g.cell('Nayara', '2026-09'), null);
  assert.equal(g.cell('HPCL', '2026-11')!.estimated, true);
});

test('setup impact before/after, waiting when nothing after', () => {
  const s = setupImpact(tanks(REAL), [
    { label: 'Fuel additive', date: '2026-08-01' },
    { label: 'Later', date: '2026-12-01' },
  ]);
  assert.equal(s[0].conf, 'MED');
  assert.ok(Math.abs(s[0].delta! - 6.0) < 0.1);
  assert.equal(s[1].conf, 'WAITING');
});

test('km per day spreads each gap; counts per day', () => {
  const k = kmPerDay([{ date: '2026-06-01T00:00:00.000Z', odometer: 100 }, { date: '2026-06-05T00:00:00.000Z', odometer: 300 }], 330);
  assert.equal(Object.keys(k).length, 4);
  assert.equal(k['2026-06-03'], 50);
  assert.deepEqual(countPerDay(['2026-06-11T18:30:00.000Z', '2026-06-12T05:00:00.000Z'], 330), { '2026-06-12': 2 });
});

test('empty inputs never produce NaN', () => {
  assert.deepEqual(rideRows([], 38, 112), []);
  assert.deepEqual(efficiencyBands([], 38), []);
  const f = fuelingStats([], 330);
  assert.equal(f.fills, 0);
  assert.equal(f.avgPrice, 0);
  assert.equal(f.avgGapDays, 0);
  assert.deepEqual(brandBoard([], [], 38), []);
  assert.deepEqual(kmPerDay([], 330), {});
});
