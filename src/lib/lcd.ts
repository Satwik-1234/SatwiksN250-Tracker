/**
 * Display rules for the cluster-style LCD: which lamp colour an item gets, how many
 * segments stay lit, how the remaining value reads, and the order rows appear in.
 * Kept free of imports so it can be unit-tested with `node --test`.
 */

export type LampTone = 'ok' | 'soon' | 'overdue' | 'info' | 'off';
/** Same strings as CareSeverity in care.ts. */
export type Severity = 'good' | 'fair' | 'warn' | 'overdue';

export const TONE_COLOR: Record<LampTone, string> = {
  ok: 'var(--lamp-ok)',
  soon: 'var(--lamp-soon)',
  overdue: 'var(--lamp-overdue)',
  info: 'var(--lamp-info)',
  off: 'var(--lamp-off)',
};

const RANK: Record<Severity, number> = { good: 0, fair: 1, warn: 2, overdue: 3 };

/** Cluster semantics: red = overdue, amber = due soon, green = fine; a healthy service lamp is info blue. */
export function lampTone(severity: Severity, kind: 'care' | 'service'): LampTone {
  if (severity === 'overdue') return 'overdue';
  if (severity === 'warn') return 'soon';
  return kind === 'service' && severity === 'good' ? 'info' : 'ok';
}

/** Segments of life left, like the fuel gauge: full when just done, empty when due or overdue. */
export function segmentsLit(progress: number, total: number, overdue: boolean): number {
  if (overdue) return 0;
  const p = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  return Math.round((1 - p / 100) * total);
}

const shortKm = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(Math.round(n)));

/** The big LCD number and its caption, e.g. "60 KM", "3.7k KM", "120 KM LATE", "3d LATE". */
export function lcdValue(remaining: number, unit: 'km' | 'days', overdue: boolean): { value: string; caption: string } {
  const n = Math.abs(Number.isFinite(remaining) ? remaining : 0);
  if (overdue && n === 0) return { value: 'NOW', caption: 'DUE' };
  if (unit === 'km') return { value: shortKm(n), caption: overdue ? 'KM LATE' : 'KM' };
  return { value: `${Math.round(n)}d`, caption: overdue ? 'LATE' : 'LEFT' };
}

/**
 * Whether the LCD should say LATE: only when nothing is actually left. Severity can read
 * "overdue" a little early (rounded progress, or a service due on days with km to spare),
 * and that only changes the colour, never the words.
 */
export function isLate(remaining: number, severity: Severity): boolean {
  if (!Number.isFinite(remaining)) return false;
  return remaining < 0 || (remaining === 0 && severity === 'overdue');
}

/** Overdue first, then due soon, then the rest; within a group, the furthest-through first. */
export function sortForLcd<T extends { severity: Severity; progress: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => RANK[b.severity] - RANK[a.severity] || (b.progress || 0) - (a.progress || 0));
}
