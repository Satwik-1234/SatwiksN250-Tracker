/**
 * Per-tab Analytics maths: rides, efficiency window, fueling, brands, setup changes and the
 * calendars. Pure (imports only ./core) so `node --test` can run it.
 */
import { rag, grade, median, type Rag, type Tank, type FuelIn } from './core.ts';

const DAY = 864e5;
const r1 = (n: number) => Math.round(n * 10) / 10;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const localOffset = () => -new Date().getTimezoneOffset();

/** YYYY-MM-DD in the owner's local time (dates are stored in UTC). */
export function dayKey(iso: string, offsetMin: number = localOffset()): string {
  return new Date(new Date(iso).getTime() + offsetMin * 60000).toISOString().slice(0, 10);
}
export function monthKey(iso: string, offsetMin: number = localOffset()): string {
  return dayKey(iso, offsetMin).slice(0, 7);
}

// ── Rides ────────────────────────────────────────────────────────────────
export interface RideIn {
  date: string;
  tripType: string;
  km: number;
  kmpl: number;
  mid?: number;
}
export interface RideRow extends RideIn {
  delta: number;
  rag: Rag;
  grade: string;
  saved: number;
}

/** Newest first. `saved` = rupees saved vs riding at the baseline (negative = lost). */
export function rideRows(rides: RideIn[], base: number, price: number): RideRow[] {
  return rides
    .filter((r) => r.km > 0 && r.kmpl > 0)
    .map((r) => {
      const delta = r.kmpl - base;
      return { ...r, delta: r1(delta), rag: rag(delta), grade: grade(delta), saved: r.km * price * (1 / base - 1 / r.kmpl) };
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

const BANDS: [string, number, number][] = [
  ['< 50 km', 0, 50],
  ['50–150 km', 50, 150],
  ['150–300 km', 150, 300],
  ['300 km +', 300, Infinity],
];

export function efficiencyBands(rides: RideIn[], base: number) {
  return BANDS.flatMap(([label, lo, hi]) => {
    const r = rides.filter((x) => x.km >= lo && x.km < hi && x.kmpl > 0);
    if (!r.length) return [];
    const a = avg(r.map((x) => x.kmpl));
    return [{ label, n: r.length, avg: r1(a), delta: r1(a - base), rag: rag(a - base) }];
  });
}

// ── Fueling ──────────────────────────────────────────────────────────────
const byDate = <T extends { date: string }>(xs: T[]) => [...xs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

export function fuelingStats(logs: FuelIn[], offsetMin: number = localOffset()) {
  const L = byDate(logs);
  const litres = L.reduce((s, l) => s + (Number(l.fuelAmount) || 0), 0);
  const spent = L.reduce((s, l) => s + (Number(l.totalCost) || 0), 0);
  const medianPrice = median(L.map((l) => Number(l.pricePerLitre)).filter((p) => p > 0)) ?? 0;
  const priceRag = (p: number): Rag => {
    if (!medianPrice) return 'Y';
    const pct = ((p - medianPrice) / medianPrice) * 100;
    return pct <= 0 ? 'G' : pct <= 2 ? 'Y' : 'R';
  };
  const gaps = L.slice(1)
    .map((l, i) => ({ date: l.date, days: Math.round((new Date(l.date).getTime() - new Date(L[i].date).getTime()) / DAY) }))
    .filter((g) => g.days > 0)
    .map((g) => ({ ...g, rag: (g.days > 14 ? 'R' : g.days >= 10 ? 'Y' : 'G') as Rag }));
  const spend: Record<string, number> = {};
  L.forEach((l) => {
    const m = monthKey(l.date, offsetMin);
    spend[m] = (spend[m] || 0) + (Number(l.totalCost) || 0);
  });
  return {
    fills: L.length,
    litres: r1(litres),
    avgPrice: litres > 0 ? spent / litres : 0,
    medianPrice,
    avgGapDays: r1(avg(gaps.map((g) => g.days))),
    priceRag,
    gaps,
    spendByMonth: Object.keys(spend).sort().map((month) => ({ month, amount: Math.round(spend[month]) })),
  };
}

// ── Brands ───────────────────────────────────────────────────────────────
const brandOf = (b?: string) => (b && b.trim()) || 'Other';

export function brandBoard(ts: Tank[], logs: FuelIn[], base: number) {
  const exact = ts.filter((t) => !t.estimated);
  const brands = [...new Set([...logs.map((l) => brandOf(l.brand)), ...exact.map((t) => t.brand)])];
  return brands
    .map((brand) => {
      const t = exact.filter((x) => x.brand === brand).map((x) => x.kmpl);
      const f = logs.filter((l) => brandOf(l.brand) === brand);
      const litres = f.reduce((s, l) => s + (Number(l.fuelAmount) || 0), 0);
      const cost = f.reduce((s, l) => s + (Number(l.totalCost) || 0), 0);
      const k = t.length ? avg(t) : null;
      return {
        brand,
        tanks: t.length,
        litres: r1(litres),
        avgPrice: litres > 0 ? cost / litres : 0,
        kmpl: k === null ? null : Math.round(k * 100) / 100,
        delta: k === null ? null : r1(k - base),
        rag: k === null ? null : rag(k - base),
        conf: (t.length >= 5 ? 'HIGH' : t.length >= 3 ? 'MED' : 'LOW') as 'HIGH' | 'MED' | 'LOW',
      };
    })
    .sort((a, b) => b.tanks - a.tanks || b.litres - a.litres);
}

export function brandMonthGrid(ts: Tank[], base: number, offsetMin: number = localOffset()) {
  const months = [...new Set(ts.map((t) => monthKey(t.end, offsetMin)))].sort();
  const brands = [...new Set(ts.map((t) => t.brand))];
  const cell = (brand: string, month: string) => {
    const t = ts.filter((x) => x.brand === brand && monthKey(x.end, offsetMin) === month);
    if (!t.length) return null;
    const k = avg(t.map((x) => x.kmpl));
    return { kmpl: Math.round(k * 100) / 100, n: t.length, rag: rag(k - base), estimated: t.every((x) => x.estimated) };
  };
  return { brands, months, cell };
}

export function litresByBrandMonth(logs: FuelIn[], topBrands: string[], offsetMin: number = localOffset()) {
  const by: Record<string, Record<string, number>> = {};
  logs.forEach((l) => {
    const b = topBrands.includes(brandOf(l.brand)) ? brandOf(l.brand) : 'Other';
    const m = monthKey(l.date, offsetMin);
    by[m] = by[m] || {};
    by[m][b] = (by[m][b] || 0) + (Number(l.fuelAmount) || 0);
  });
  return Object.keys(by).sort().map((month) => ({ month, byBrand: by[month] }));
}

// ── Setup changes ────────────────────────────────────────────────────────
export interface SetupEvent {
  label: string;
  date: string;
}

/** Average of 3 tanks ending on/before the change vs 3 ending after it. */
export function setupImpact(ts: Tank[], events: SetupEvent[], offsetMin: number = localOffset()) {
  const T = [...ts].sort((a, b) => new Date(a.end).getTime() - new Date(b.end).getTime());
  // Compare whole local days: a tank that ended on the day of the change counts as "before".
  const day = (iso: string) => (iso.length === 10 ? iso : dayKey(iso, offsetMin));
  return events.map(({ label, date }) => {
    const at = day(date);
    const before = T.filter((t) => day(t.end) <= at).slice(-3);
    const after = T.filter((t) => day(t.end) > at).slice(0, 3);
    if (!after.length || !before.length) {
      return { label, date, before: before.length ? r1(avg(before.map((t) => t.kmpl))) : null, after: null, delta: null, rag: null, conf: 'WAITING' as const, estimated: false };
    }
    const b = avg(before.map((t) => t.kmpl));
    const a = avg(after.map((t) => t.kmpl));
    const estimated = before.concat(after).some((t) => t.estimated);
    const conf = before.length >= 3 && after.length >= 3 && !estimated ? ('MED' as const) : ('LOW' as const);
    return { label, date, before: r1(b), after: r1(a), delta: r1(a - b), rag: rag(a - b), conf, estimated };
  });
}

// ── Calendars ────────────────────────────────────────────────────────────
/** Km per local day, each gap between readings spread evenly over its days. */
export function kmPerDay(points: { date: string; odometer: number }[], offsetMin: number = localOffset()): Record<string, number> {
  const P = byDate(points);
  const out: Record<string, number> = {};
  for (let i = 1; i < P.length; i++) {
    const d0 = new Date(dayKey(P[i - 1].date, offsetMin) + 'T00:00:00Z').getTime();
    const d1 = new Date(dayKey(P[i].date, offsetMin) + 'T00:00:00Z').getTime();
    const days = Math.max(1, Math.round((d1 - d0) / DAY));
    const km = Number(P[i].odometer) - Number(P[i - 1].odometer);
    if (!(km > 0)) continue;
    for (let k = 1; k <= days; k++) {
      const key = new Date(d0 + k * DAY).toISOString().slice(0, 10);
      out[key] = (out[key] || 0) + km / days;
    }
  }
  return out;
}

export function countPerDay(dates: string[], offsetMin: number = localOffset()): Record<string, number> {
  const out: Record<string, number> = {};
  dates.forEach((d) => {
    const k = dayKey(d, offsetMin);
    out[k] = (out[k] || 0) + 1;
  });
  return out;
}
