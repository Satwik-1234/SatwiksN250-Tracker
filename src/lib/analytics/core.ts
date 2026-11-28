/**
 * Core Analytics maths: tanks (full-to-full, plus bar-estimated after the last full fill),
 * the baseline, and the red/yellow/green status rule. Import-free for `node --test`.
 */

export type Rag = 'G' | 'Y' | 'R';

export const TANK_L = 14;
export const BAR_L = 1.75;
export const LOW_LAMP_L = 3.06;
export const LAST_BAR_L = 2.4;

/** ±2 km/L around the baseline: green above, yellow inside, red below. */
export function rag(delta: number): Rag {
  return delta >= 2 ? 'G' : delta <= -2 ? 'R' : 'Y';
}

export function grade(delta: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  return delta >= 5 ? 'A' : delta >= 2 ? 'B' : delta > -2 ? 'C' : delta > -5 ? 'D' : 'F';
}

export function median(xs: number[]): number | null {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export interface FuelIn {
  date: string;
  odometer: number;
  fuelAmount: number;
  totalCost: number;
  pricePerLitre: number;
  isFullTank: boolean;
  brand?: string;
  fuelBars?: number;
}

export interface Tank {
  start: string;
  end: string;
  km: number;
  litres: number;
  kmpl: number;
  /** The brand the tank was started on (the petrol actually ridden on). */
  brand: string;
  estimated: boolean;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const brandOf = (l: FuelIn) => (l.brand && l.brand.trim()) || 'Other';
const num = (v: unknown) => Number(v) || 0;

/** Every tank, oldest first. Exact tanks run full fill → full fill; estimated ones use fuel bars. */
export function tanks(logs: FuelIn[]): Tank[] {
  const L = [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || num(a.odometer) - num(b.odometer));
  const out: Tank[] = [];

  // Exact: full → full.
  let start = -1;
  let litres = 0;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (start < 0) {
      if (l.isFullTank) start = i;
      continue;
    }
    litres += num(l.fuelAmount);
    if (l.isFullTank) {
      const km = num(l.odometer) - num(L[start].odometer);
      if (km > 0 && litres > 0) {
        out.push({ start: L[start].date, end: l.date, km: r2(km), litres: r2(litres), kmpl: r2(km / litres), brand: brandOf(L[start]), estimated: false });
      }
      start = i;
      litres = 0;
    }
  }

  // Estimated: consecutive fills after the last full fill, where the level is known from bars.
  const lastFull = L.map((l) => l.isFullTank).lastIndexOf(true);
  if (lastFull >= 0) {
    const after = (l: FuelIn): number | null => (l.isFullTank ? TANK_L : num(l.fuelBars) > 0 ? num(l.fuelBars) * BAR_L : null);
    for (let i = lastFull + 1; i < L.length; i++) {
      const j = i - 1;
      const a = after(L[j]);
      const l = L[i];
      if (a === null || l.isFullTank || !(num(l.fuelBars) > 0)) continue;
      const before = num(l.fuelBars) * BAR_L - num(l.fuelAmount);
      const used = a - before;
      const km = num(l.odometer) - num(L[j].odometer);
      if (km > 0 && used > 0.5) {
        out.push({ start: L[j].date, end: l.date, km: r2(km), litres: r2(used), kmpl: r2(km / used), brand: brandOf(L[j]), estimated: true });
      }
    }
  }
  return out;
}

/** The median exact tank: the yardstick every status compares against. */
export function baseline(ts: Tank[]): number | null {
  return median(ts.filter((t) => !t.estimated).map((t) => t.kmpl));
}
