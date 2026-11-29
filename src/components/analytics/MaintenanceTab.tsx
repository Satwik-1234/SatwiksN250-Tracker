'use client';

import React from 'react';
import type { Tank } from '@/lib/analytics/core';
import { setupImpact, countPerDay, type SetupEvent } from '@/lib/analytics/sections';
import { CARE_TASKS, consoleEntries, type CareState } from '@/lib/care';
import { evaluateSchedule, isPeriodicService, serviceStatus, BIKE_PURCHASE_DATE } from '@/lib/maintenance';
import { lcdValue, isLate } from '@/lib/lcd';
import { StorageService } from '@/services/googleSheetsService';
import { syncCareFromCloud, type CareHistoryRow } from '@/services/careService';
import type { ServiceLog } from '@/types/fuel';
import { Box, Tiles, StatusChip, Empty, th, td, num, fmtSigned, shortDay, useTip, RAG_COLOR, type RagN } from '@/components/analytics/kit';
import { ServiceTimeline, CalendarHeatmap } from '@/components/analytics/charts';

const LABEL: Record<string, string> = Object.fromEntries(CARE_TASKS.map((t) => [t.id, t.label]));
const SETUP_TASKS = ['engine-oil', 'chain-lube', 'air-filter', 'spark-plug'];
const lifeRag = (p: number): 'G' | 'Y' | 'R' => (p >= 100 ? 'R' : p >= 80 ? 'Y' : 'G');
const short = (name: string) => name.split(' ')[0];

export function MaintenanceTab({ tanks, services, odometer }: { tanks: Tank[]; services: ServiceLog[]; odometer: number }) {
  const { tip, bind } = useTip();
  const [care, setCare] = React.useState<CareState>({}); // server-safe; loaded below
  const [history, setHistory] = React.useState<CareHistoryRow[]>([]);
  React.useEffect(() => {
    queueMicrotask(() => {
      const local = StorageService.getCareState();
      setCare(local);
      syncCareFromCloud(local).then(({ state, history: rows }) => {
        setCare(state);
        setHistory(rows);
      });
    });
  }, []);

  const entries = React.useMemo(() => consoleEntries(care, odometer, services).filter((e) => e.kind === 'care').sort((a, b) => b.progress - a.progress), [care, odometer, services]);
  const status = React.useMemo(() => serviceStatus(odometer, services), [odometer, services]);
  const schedule = React.useMemo(() => evaluateSchedule(odometer, services), [odometer, services]);
  const done = schedule.filter((r) => r.state === 'done' || r.state === 'late');
  const next = status.next;

  const counts = { R: 0, Y: 0, G: 0 };
  entries.forEach((e) => counts[lifeRag(e.progress)]++);

  const events: SetupEvent[] = React.useMemo(() => {
    const ev: SetupEvent[] = [
      ...history.filter((h) => SETUP_TASKS.includes(h.taskId)).map((h) => ({ label: LABEL[h.taskId] || h.taskId, date: h.date })),
      ...services.filter(isPeriodicService).map((s) => ({ label: s.serviceType, date: s.date })),
      ...services.filter((s) => /additive/i.test(s.notes || '')).map((s) => ({ label: 'Fuel additive', date: s.date })),
    ];
    const seen = new Set<string>();
    return ev
      .filter((e) => {
        const k = `${e.label}|${e.date.slice(0, 10)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [history, services]);
  const impact = React.useMemo(() => setupImpact(tanks, events), [tanks, events]);

  const activity = React.useMemo(() => countPerDay([...history.map((h) => h.date), ...services.map((s) => s.date)]), [history, services]);
  const actKeys = Object.keys(activity).sort();
  const today = new Date().toISOString().slice(0, 10);

  const lastDone = (e: (typeof entries)[number]) => {
    const stock = e.lastDoneDate === BIKE_PURCHASE_DATE && !e.lastDoneOdometer;
    if (stock) return e.id === 'tyre-balance' ? 'never' : 'stock';
    return e.lastDoneDate ? shortDay(e.lastDoneDate) : '—';
  };

  return (
    <div>
      <Tiles
        items={[
          { label: 'Overdue', value: String(counts.R), rag: (counts.R ? 'R' : 'G') as RagN },
          { label: 'Due soon', value: String(counts.Y), rag: (counts.Y ? 'Y' : 'G') as RagN },
          { label: 'On track', value: String(counts.G), rag: 'G' },
          { label: 'Next service', value: status.kmLeft !== null ? `${Math.max(0, Math.round(status.kmLeft)).toLocaleString('en-IN')}` : '—' },
        ]}
      />

      <Box title="Service schedule · Bajaj" note="free services by km">
        <div className="px-3 pt-2.5">
          <ServiceTimeline
            odometer={odometer}
            done={done.map((r) => ({ km: r.record?.odometer || r.interval.km, label: short(r.interval.name) }))}
            nextWindow={next ? { lo: next.lo, hi: next.hi, label: short(next.interval.name) } : null}
          />
        </div>
        <table className="w-full border-collapse">
          <tbody>
            {done.map((r) => (
              <tr key={r.interval.id}>
                <td className={td}><StatusChip rag={r.state === 'done' ? 'G' : 'Y'} symbol={false}>{r.state === 'done' ? '✓ DONE' : 'LATE'}</StatusChip></td>
                <td className={td}>{r.interval.name}</td>
                <td className={`${td} font-mono`}>{r.record ? `${shortDay(r.record.date)} · ${Math.round(r.record.odometer).toLocaleString('en-IN')} km` : '—'}</td>
                <td className={`${td} ${num}`}>{r.record?.totalCost ? `₹${Math.round(r.record.totalCost).toLocaleString('en-IN')}` : ''}</td>
              </tr>
            ))}
            {next && (
              <tr>
                <td className={td}><StatusChip rag={status.severity === 'overdue' ? 'R' : status.severity === 'warn' ? 'Y' : 'G'}>NEXT</StatusChip></td>
                <td className={td}>{next.interval.name}</td>
                <td className={`${td} font-mono`}>{`${next.lo.toLocaleString('en-IN')}–${next.hi.toLocaleString('en-IN')} km`}</td>
                <td className={`${td} ${num}`}>{status.kmLeft !== null ? `${Math.max(0, Math.round(status.kmLeft)).toLocaleString('en-IN')} km` : ''}</td>
              </tr>
            )}
          </tbody>
        </table>
      </Box>

      <Box title="Maintenance schedule" note="by urgency" footer="Life bar = how much of the interval is used. Yellow from 80%, red when due. Stock parts count from delivery.">
        {entries.length ? (
          <table className="w-full border-collapse">
            <thead>
              <tr><th className={th}>Item</th><th className={th}>Every</th><th className={th}>Last</th><th className={th}>Life</th><th className={`${th} text-right`}>Left</th></tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const r = lifeRag(e.progress);
                const late = isLate(e.remaining, e.severity);
                const v = lcdValue(e.remaining, e.unit, late);
                return (
                  <tr key={e.id}>
                    <td className={`${td} font-semibold`}>{e.label}</td>
                    <td className={`${td} whitespace-nowrap font-mono text-ink-2`}>{`${e.interval.toLocaleString('en-IN')} ${e.unit === 'km' ? 'km' : 'd'}`}</td>
                    <td className={`${td} whitespace-nowrap font-mono text-ink-2`}>{lastDone(e)}</td>
                    <td className={`${td} w-16`}>
                      <div className="h-2 overflow-hidden rounded bg-surface-2"><i className="block h-full rounded" style={{ width: `${Math.min(100, e.progress)}%`, background: RAG_COLOR[r] }} /></div>
                    </td>
                    <td className={`${td} text-right`}><StatusChip rag={r}>{`${v.value} ${v.caption}`}</StatusChip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <Empty>Loading your care log…</Empty>
        )}
      </Box>

      <Box title="Setup changes vs performance" note="3 tanks before → after" footer="Confidence: MED needs 3 tanks on each side and no estimated tank. Waiting = no full tank since the change yet.">
        {impact.length ? (
          <table className="w-full border-collapse">
            <thead>
              <tr><th className={th}>Change</th><th className={`${th} text-right`}>Before</th><th className={`${th} text-right`}>After</th><th className={`${th} text-right`}>Δ</th><th className={th}>Conf.</th></tr>
            </thead>
            <tbody>
              {impact.map((s) => (
                <tr key={s.label + s.date}>
                  <td className={td}>
                    {s.label}
                    <div className="font-mono text-[10px] text-ink-3">{shortDay(s.date)}{s.estimated ? ' · est.' : ''}</div>
                  </td>
                  <td className={`${td} ${num}`}>{s.before !== null ? s.before.toFixed(1) : '—'}</td>
                  <td className={`${td} ${num}`}>{s.after !== null ? s.after.toFixed(1) : '—'}</td>
                  <td className={`${td} text-right`}>{s.rag && s.delta !== null ? <StatusChip rag={s.rag}>{fmtSigned(s.delta)}</StatusChip> : <StatusChip rag="N">waiting</StatusChip>}</td>
                  <td className={td}><StatusChip rag={s.conf === 'MED' ? 'Y' : 'N'} symbol={false}>{s.conf}</StatusChip></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Log care jobs or services to see their effect.</Empty>
        )}
      </Box>

      <Box title="Care log activity" note="jobs per day">
        <div className="px-3 py-2.5">
          {actKeys.length ? <CalendarHeatmap perDay={activity} start={actKeys[0]} end={today > actKeys[actKeys.length - 1] ? today : actKeys[actKeys.length - 1]} steps={[2, 3, 5]} unit="jobs" bind={bind} /> : <Empty>No care logged yet.</Empty>}
        </div>
      </Box>
      {tip}
    </div>
  );
}
