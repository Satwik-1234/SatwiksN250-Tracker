import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rag, grade, median, tanks, baseline } from './core.ts';
import { REAL } from './fixture.ts';

test('rag and grade thresholds', () => {
  assert.equal(rag(2), 'G');
  assert.equal(rag(1.99), 'Y');
  assert.equal(rag(-2), 'R');
  assert.deepEqual([5, 2, 0, -3, -6].map(grade), ['A', 'B', 'C', 'D', 'F']);
});

test('exact full-to-full tanks from real fills', () => {
  const t = tanks(REAL).filter((x) => !x.estimated);
  assert.equal(t.length, 11);
  assert.deepEqual(t.map((x) => x.kmpl), [47.15, 48.05, 30.25, 38.15, 29.63, 45.35, 37.37, 38.21, 55.6, 32.75, 32.85]);
  assert.deepEqual(t.map((x) => x.brand).slice(0, 4), ['Jio-BP', 'Jio-BP', 'Nayara', 'HPCL']); // brand that started the tank
});

test('estimated tanks only after the last full fill, from bars', () => {
  const e = tanks(REAL).filter((x) => x.estimated);
  assert.deepEqual(
    e.map((x) => [x.end.slice(0, 10), x.kmpl]),
    [['2026-11-02', 44.88], ['2026-11-12', 45.62]]
  );
});

test('a top-up with no bars never becomes an estimated tank', () => {
  const noBars = REAL.map((l) => ({ ...l, fuelBars: undefined }));
  assert.equal(tanks(noBars).filter((x) => x.estimated).length, 0);
});

test('odometer going backwards is skipped', () => {
  const last = REAL[REAL.length - 1];
  const bad = [...REAL, { ...last, date: '2026-11-20T00:00:00.000Z', odometer: 100, isFullTank: true, fuelAmount: 10 }];
  assert.ok(tanks(bad).every((x) => x.km > 0 && Number.isFinite(x.kmpl)));
});

test('baseline is the median exact tank; empty data is null', () => {
  assert.equal(baseline(tanks(REAL)), 38.15);
  assert.equal(baseline([]), null);
  assert.deepEqual(tanks([]), []);
  assert.equal(median([]), null);
});
