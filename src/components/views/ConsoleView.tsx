'use client';

import React from 'react';
import { CalendarPlus } from 'lucide-react';
import { ServiceLog } from '@/types/fuel';
import { StorageService } from '@/services/googleSheetsService';
import { saveCareToCloud, syncCareFromCloud, CareHistoryRow } from '@/services/careService';
import {
  CareState,
  ConsoleEntry,
  consoleEntries,
  ensureBaselines,
  markCareDone,
  setCareLastDone,
  severityRank,
} from '@/lib/care';
import { lampTone, TONE_COLOR } from '@/lib/lcd';
import { calendarEvent } from '@/lib/googleLinks';
import { LcdList } from '@/components/ui/LcdList';
import { TelltaleGrid } from '@/components/ui/TelltaleGrid';
import { LcdPopup } from '@/components/ui/LcdPopup';
import { PageHeader } from '@/components/ui/Page';
import { PushToggle } from '@/components/ui/PushToggle';
import { ModalSheet, SheetField, sheetInput } from '@/components/modals/sheet';
import { deriveFromServices } from '@/lib/careFromServices';
import { BIKE_PURCHASE_DATE } from '@/lib/maintenance';

interface Props {
  latestOdometer: number;
  services: ServiceLog[];
  isOwnerMode: boolean;
  onRequireOwner?: () => void;
  onQuickService?: (odometer: number) => void;
  onChanged?: () => void;
}

// Items the owner has said were never touched, so they are still as delivered.
const STOCK_DEFAULT = ['fork-oil', 'brake-fluid', 'brake-front', 'brake-rear', 'throttle-body', 'air-filter', 'spark-plug', 'tyre-balance'];

const fullDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const ConsoleView: React.FC<Props> = ({ latestOdometer, services, isOwnerMode, onRequireOwner, onQuickService, onChanged }) => {
  const [care, setCare] = React.useState<CareState>({}); // server-safe; loaded in the effect below
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [undo, setUndo] = React.useState<{ id: string; label: string; prev: CareState } | null>(null);
  const undoTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editDate, setEditDate] = React.useState('');
  const [editOdo, setEditOdo] = React.useState('');
  const [history, setHistory] = React.useState<CareHistoryRow[]>([]);
  const [fromCloud, setFromCloud] = React.useState(false);
  const [reviewing, setReviewing] = React.useState(false);
  const [stock, setStock] = React.useState<Record<string, boolean>>(() => Object.fromEntries(STOCK_DEFAULT.map((id) => [id, true])));

  // Load the care state; the database is the shared source of truth, this device's copy is a cache.
  React.useEffect(() => {
    queueMicrotask(() => {
      const local = StorageService.getCareState();
      setCare(local);
      syncCareFromCloud(local).then(({ state, history: rows, cloud }) => {
        StorageService.saveCareState(state);
        setCare(state);
        setHistory(rows);
        setFromCloud(cloud);
      });
    });
  }, []);

  // Give km tasks a starting odometer once the reading has settled (the page first shows
  // cached data, then the live odometer, and the baseline must use the live one).
  React.useEffect(() => {
    if (latestOdometer <= 0) return;
    const t = setTimeout(() => {
      const fresh = StorageService.getCareState();
      const seeded = ensureBaselines(fresh, latestOdometer);
      if (seeded !== fresh) {
        StorageService.saveCareState(seeded);
        setCare(seeded);
      }
    }, 2500);
    return () => clearTimeout(t);
  }, [latestOdometer]);

  type CareEv = { taskId: string; date: string; odometer?: number | null };
  const persist = (next: CareState, event?: CareEv | CareEv[], touched?: string[]) => {
    setCare(next);
    StorageService.saveCareState(next);
    void saveCareToCloud(next, event, { touched });
    const evs = Array.isArray(event) ? event : event ? [event] : [];
    if (evs.length) setHistory((h) => [...evs.map((e) => ({ taskId: e.taskId, date: e.date, odometer: e.odometer ?? null })), ...h]);
    onChanged?.();
  };

  const entries = React.useMemo(() => consoleEntries(care, latestOdometer, services), [care, latestOdometer, services]);

  // Items still on their starting value, that the service records can correct.
  // Anything the owner set by hand (it has a history row) is left alone.
  const explicit = React.useMemo(() => new Set(history.map((h) => h.taskId)), [history]);
  const derived = React.useMemo(() => deriveFromServices(services), [services]);
  // "Still stock" wins over what the manual says a service should have done.
  const effective = derived.map((d) =>
    stock[d.taskId] ? { ...d, date: BIKE_PURCHASE_DATE, odometer: 0, basis: 'Never touched, still as delivered' } : d
  );
  const proposals = effective.filter((d) => {
    if (explicit.has(d.taskId)) return false;
    const cur = care[d.taskId];
    return !cur || cur.lastDoneDate !== d.date || (cur.lastDoneOdometer ?? null) !== d.odometer;
  });
  const keptByOwner = effective.filter((d) => explicit.has(d.taskId));

  const applyProposals = () => {
    if (!isOwnerMode) return onRequireOwner?.();
    let next = care;
    const events = proposals.map((p) => {
      next = setCareLastDone(next, p.taskId, p.date, p.odometer);
      return { taskId: p.taskId, date: p.date, odometer: p.odometer };
    });
    persist(next, events);
    setReviewing(false);
  };

  const overdue = entries.filter((e) => e.severity === 'overdue').length;
  const soon = entries.filter((e) => e.severity === 'warn').length;
  const worst = entries.reduce((m, e) => Math.max(m, severityRank(e.severity)), 0);
  const masterTone = lampTone(worst >= 3 ? 'overdue' : worst === 2 ? 'warn' : 'good', 'care');

  const reset = (entry: ConsoleEntry) => {
    if (entry.kind === 'service') {
      onQuickService?.(latestOdometer);
      return;
    }
    const prev = care;
    persist(markCareDone(care, entry.id, latestOdometer), { taskId: entry.id, date: new Date().toISOString().split('T')[0], odometer: latestOdometer || null });
    setUndo({ id: entry.id, label: `${entry.label} marked done`, prev });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 7000);
  };

  const selected = entries.find((e) => e.id === selectedId) || null;
  const editing = entries.find((e) => e.id === editingId) || null;
  const closePopup = React.useCallback(() => setSelectedId(null), []);

  // Done from the popup: view-only closes it and asks for the owner (the sign-in sheet must not sit under it).
  const done = (e: ConsoleEntry) => {
    if (!isOwnerMode) {
      setSelectedId(null);
      onRequireOwner?.();
      return;
    }
    reset(e);
    setSelectedId(null);
  };

  // Never replaced: the part's clock runs from delivery. No "done" entry is added to the history.
  const markStock = (e: ConsoleEntry) => {
    setSelectedId(null);
    if (!isOwnerMode) return onRequireOwner?.();
    const prev = care;
    persist(setCareLastDone(care, e.id, BIKE_PURCHASE_DATE, 0), undefined, [e.id]);
    setUndo({ id: e.id, label: `${e.label} set to stock`, prev });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 7000);
  };

  const openEdit = (e: ConsoleEntry) => {
    setEditDate(e.lastDoneDate || '');
    setEditOdo(e.lastDoneOdometer !== undefined ? String(e.lastDoneOdometer) : '');
    setSelectedId(null);
    setEditingId(e.id);
  };

  const saveEdit = () => {
    if (!editing) return;
    if (!isOwnerMode) {
      setEditingId(null);
      return onRequireOwner?.();
    }
    if (!editDate) return;
    persist(setCareLastDone(care, editing.id, editDate, editOdo ? Number(editOdo) : undefined), {
      taskId: editing.id,
      date: editDate,
      odometer: editOdo ? Number(editOdo) : null,
    });
    setEditingId(null);
  };

  return (
    <div className="stagger space-y-5 md:space-y-6">
      <PageHeader title="Console" subtitle="Tap any line to see details and mark it done." />

      <section className="console-panel p-4 sm:p-6">
        {/* Master caution */}
        <div className="flex items-center gap-3 pb-4">
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center bg-white/[0.04] border border-white/10 ${worst >= 3 ? 'telltale-pulse' : ''}`}
            aria-hidden="true"
          >
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: TONE_COLOR[masterTone], boxShadow: `0 0 12px ${TONE_COLOR[masterTone]}` }}
            />
          </span>
          <div>
            <div className="text-base font-semibold">
              {overdue > 0 ? `${overdue} overdue` : soon > 0 ? `${soon} due soon` : 'All systems good'}
            </div>
            <div className="text-xs text-white/50 tabular">
              {overdue > 0 && soon > 0 ? `${soon} more due soon · ` : ''}
              {entries.length} items tracked
            </div>
          </div>
        </div>

        {/* Lamps still on starting values */}
        {fromCloud && proposals.length > 0 && (
          <div className="mb-4 rounded-xl bg-white/[0.06] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-white/75 max-w-xl">
              {proposals.length} lamps are still on starting values, not your real service history.
            </p>
            <button type="button" onClick={() => setReviewing(true)} className="btn btn-sm bg-white text-[#15171c] hover:bg-white/90">
              Update from service history
            </button>
          </div>
        )}

        <TelltaleGrid entries={entries} onPick={(e) => setSelectedId(e.id)} />
        <h2 className="mt-5 mb-2.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-white/45">Service life</h2>
        <LcdList entries={entries} onPick={(e) => setSelectedId(e.id)} />
      </section>

      <LcdPopup entry={selected} onDone={done} onLater={closePopup} onEdit={openEdit} onStock={markStock} />

      {/* Set when an item was last done (for jobs done before the app tracked them) */}
      <ModalSheet open={!!editing} onClose={() => setEditingId(null)} title={editing ? `${editing.label}: last done` : ''} subtitle={editing?.detail}>
        {editing && (
          <div className="px-5 pb-5 space-y-4 overflow-y-auto grow">
            <SheetField label="Last done">
              <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className={sheetInput} />
            </SheetField>
            {editing.unit === 'km' && (
              <SheetField label="At km">
                <input type="number" inputMode="numeric" value={editOdo} onChange={(e) => setEditOdo(e.target.value)} className={`${sheetInput} tabular`} />
              </SheetField>
            )}
            {editing.unit === 'days' && editing.lastDoneDate && (() => {
              const due = new Date(`${editing.lastDoneDate}T00:00:00`);
              due.setDate(due.getDate() + editing.interval);
              const url = calendarEvent(`N250 · ${editing.label}`, due.toISOString().split('T')[0], editing.detail);
              return url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  <CalendarPlus className="w-4 h-4" /> Google Calendar
                </a>
              ) : null;
            })()}
            {(() => {
              const rows = history.filter((h) => h.taskId === editing.id).slice(0, 4);
              return rows.length > 0 ? (
                <div className="text-xs text-ink-2">
                  <div className="mb-1">Previous</div>
                  <ul className="space-y-0.5 tabular">
                    {rows.map((h, i) => (
                      <li key={`${h.date}-${i}`}>
                        {fullDate(h.date)}
                        {h.odometer ? ` · ${Number(h.odometer).toLocaleString('en-IN')} km` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })()}
            <button type="button" onClick={saveEdit} disabled={!editDate} className="btn btn-accent w-full !h-12 text-base disabled:opacity-60">
              Save date
            </button>
          </div>
        )}
      </ModalSheet>

      <ModalSheet open={reviewing} onClose={() => setReviewing(false)} title="Update from service history" subtitle="Worked out from your services and the owner manual">
        <div className="px-5 pb-5 space-y-4 overflow-y-auto grow">
          <ul className="rounded-xl border border-[var(--color-border)] bg-surface divide-y divide-[var(--color-border)]">
            {proposals.map((p) => (
              <li key={p.taskId} className="px-3.5 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm font-medium text-ink-1">{p.label}</div>
                  {p.taskId !== 'wash' && (
                    <label className="flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={!!stock[p.taskId]}
                        onChange={(e) => setStock((m) => ({ ...m, [p.taskId]: e.target.checked }))}
                        className="w-4 h-4 accent-[var(--color-accent)]"
                      />
                      Still stock
                    </label>
                  )}
                </div>
                <div className="text-xs text-ink-2 tabular">
                  {fullDate(p.date)}
                  {' · '}
                  {p.odometer.toLocaleString('en-IN')} km · {p.basis}
                </div>
              </li>
            ))}
          </ul>
          {keptByOwner.length > 0 && (
            <p className="text-sm text-ink-2">
              Kept as you set them: {keptByOwner.map((k) => k.label.toLowerCase()).join(', ')}. Change one with its own Last done form if it is wrong.
            </p>
          )}
          <p className="text-xs text-ink-3">
            This assumes the workshop followed the manual&apos;s chart at each logged service. Fix any single item afterwards with Last done.
          </p>
          <button type="button" onClick={applyProposals} className="btn btn-accent w-full !h-12 text-base">
            Update {proposals.length} lamps
          </button>
        </div>
      </ModalSheet>

      <PushToggle isOwnerMode={isOwnerMode} onRequireOwner={onRequireOwner} />

      {/* Undo bar */}
      {undo && (
        <div role="status" className="fixed inset-x-4 md:inset-x-auto md:right-6 bottom-above-tabbar z-[60] md:max-w-sm bg-inverse text-inverse-fg rounded-xl shadow-xl px-4 py-3 flex items-center justify-between gap-4 animate-fade-up">
          <span className="text-sm">{undo.label}</span>
          <button
            type="button"
            className="text-sm font-semibold underline underline-offset-2"
            onClick={() => {
              persist(undo.prev, undefined, [undo.id]);
              setUndo(null);
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
};
