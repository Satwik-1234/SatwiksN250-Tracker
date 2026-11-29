'use client';

import React from 'react';
import { DashboardMetrics, FuelLog, ServiceLog, AccessoryGear, Trip } from '@/types/fuel';
import { tanks as computeTanks, baseline, type FuelIn } from '@/lib/analytics/core';
import type { RideIn } from '@/lib/analytics/sections';
import { estimateTank } from '@/lib/metrics';
import { StatusChip, Empty } from '@/components/analytics/kit';
import { MileageTab } from '@/components/analytics/MileageTab';
import { FuelingTab } from '@/components/analytics/FuelingTab';
import { BrandsTab } from '@/components/analytics/BrandsTab';
import { MaintenanceTab } from '@/components/analytics/MaintenanceTab';

interface AnalyticsViewProps {
  logs: FuelLog[];
  metrics: DashboardMetrics | null;
  services?: ServiceLog[];
  accessories?: AccessoryGear[];
  trips?: Trip[];
  latestOdometer?: number;
}

type Tab = 'mileage' | 'fueling' | 'brands' | 'maintenance';
const TABS: [Tab, string][] = [
  ['mileage', 'Mileage'],
  ['fueling', 'Fueling'],
  ['brands', 'Brands'],
  ['maintenance', 'Maintenance'],
];
const TAB_KEY = 'n250_analytics_tab';

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ logs, metrics, services = [], trips = [], latestOdometer = 0 }) => {
  const [tab, setTab] = React.useState<Tab>('mileage');
  React.useEffect(() => {
    queueMicrotask(() => {
      try {
        const t = sessionStorage.getItem(TAB_KEY) as Tab | null;
        if (t && TABS.some(([k]) => k === t)) setTab(t);
      } catch {
        /* no storage */
      }
    });
  }, []);
  const pick = (t: Tab) => {
    setTab(t);
    try {
      sessionStorage.setItem(TAB_KEY, t);
    } catch {
      /* not remembered */
    }
  };

  const fuel = logs as FuelIn[];
  const tanks = React.useMemo(() => computeTanks(fuel), [fuel]);
  const base = React.useMemo(() => baseline(tanks), [tanks]);
  const price = React.useMemo(() => {
    const s = [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return Number(s[s.length - 1]?.pricePerLitre) || 0;
  }, [logs]);
  const rides: RideIn[] = React.useMemo(
    () =>
      trips
        .filter((t) => (t.distanceCovered ?? 0) > 0 && (t.calculatedFuelEconomy ?? 0) > 0)
        .map((t) => ({
          date: t.departureDate || t.startDate || '',
          tripType: t.tripType,
          km: Number(t.distanceCovered),
          kmpl: Number(t.calculatedFuelEconomy),
          ...(t.avgFuelEconomy ? { mid: Number(t.avgFuelEconomy) } : {}),
        })),
    [trips]
  );
  const odoPoints = React.useMemo(() => {
    const pts = logs.map((l) => ({ date: l.date, odometer: Number(l.odometer) }));
    if (latestOdometer > 0) pts.push({ date: new Date().toISOString(), odometer: latestOdometer });
    return pts;
  }, [logs, latestOdometer]);
  const kmpl = metrics?.avgMileage && metrics.avgMileage > 0 ? metrics.avgMileage : base ?? 0;
  const litresNow = React.useMemo(() => estimateTank(logs)?.litresNow ?? null, [logs]);

  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl pb-6">
      <div className="rounded-[14px] border border-[var(--color-border)] border-t-4 border-t-[var(--color-accent)] bg-surface px-3.5 py-3">
        <div className="flex items-baseline justify-between">
          <h1 className="page-title !text-[30px]">Analytics</h1>
          <span className="font-mono text-[10.5px] text-ink-3">ODO {Math.round(latestOdometer).toLocaleString('en-IN')} · {today}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] text-ink-2">
          <StatusChip rag="G">GREEN</StatusChip>on target
          <StatusChip rag="Y">YELLOW</StatusChip>watch
          <StatusChip rag="R">RED</StatusChip>act now
        </div>
      </div>

      <div className="sticky top-14 z-20 mt-2.5 grid grid-cols-4 gap-1 rounded-[11px] bg-surface-2 p-[3px] shadow-[0_1px_0_var(--color-border)] md:top-2" role="tablist" aria-label="Analytics sections">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => pick(k)}
            className={`rounded-lg px-0.5 py-2 font-display text-[11.5px] font-bold uppercase tracking-[0.1em] transition-colors ${
              tab === k ? 'bg-surface text-accent-fg shadow-sm' : 'text-ink-2'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'fueling' ? (
        <FuelingTab logs={fuel} kmpl={kmpl} litresNow={litresNow} />
      ) : (tab === 'mileage' || tab === 'brands') && (base === null || logs.length < 2) ? (
        // Only the mileage-based tabs need a baseline (two full tanks).
        <div className="mt-2.5 rounded-[14px] border border-[var(--color-border)] bg-surface">
          <Empty>Log two full tanks to see mileage and brand comparisons.</Empty>
        </div>
      ) : tab === 'mileage' ? (
        <MileageTab tanks={tanks} base={base!} price={price} rides={rides} odoPoints={odoPoints} />
      ) : tab === 'brands' ? (
        <BrandsTab tanks={tanks} logs={fuel} base={base!} />
      ) : (
        <MaintenanceTab tanks={tanks} services={services} odometer={latestOdometer} />
      )}
    </div>
  );
};
