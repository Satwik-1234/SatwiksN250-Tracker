/**
 * Care log export for the GitHub backup. Import-free so `node --test` can run it.
 * Same RFC 4180 quoting as lib/csv.ts.
 */

export interface CareHistoryEntry {
  taskId: string;
  date: string;
  odometer: number | null;
}

const esc = (v: unknown) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /["\n\r,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Newest first: Date, Task ID, Task, Odometer (km). */
export function careHistoryToCsv(rows: CareHistoryEntry[], labels: Record<string, string>): string {
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  const lines = ['Date,Task ID,Task,Odometer (km)'];
  for (const r of sorted) lines.push([r.date, r.taskId, labels[r.taskId] ?? r.taskId, r.odometer ?? ''].map(esc).join(','));
  return lines.join('\r\n') + '\r\n';
}
