import { CareState } from '@/lib/care';
import { getOwnerToken, ensureOwnerToken } from '@/services/backendService';
import { fetchCareStateFromSupabase, saveCareStateToSupabase } from '@/services/supabaseService';
import { CareOutbox, EMPTY_OUTBOX, mergeOutbox, OutboxEvent, pickChanged } from '@/lib/careOutbox';

export interface CareHistoryRow {
  taskId: string;
  date: string;
  odometer: number | null;
}

const OUTBOX_KEY = 'n250_care_outbox_v1';

const authHeaders = (): Record<string, string> => {
  const t = getOwnerToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
};

function readOutbox(): CareOutbox {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    return raw ? { ...EMPTY_OUTBOX, ...JSON.parse(raw) } : EMPTY_OUTBOX;
  } catch {
    return EMPTY_OUTBOX;
  }
}

function writeOutbox(o: CareOutbox | null) {
  try {
    if (!o || (!o.state && o.events.length === 0)) localStorage.removeItem(OUTBOX_KEY);
    else localStorage.setItem(OUTBOX_KEY, JSON.stringify(o));
  } catch {
    /* storage unavailable */
  }
}

/** Care log entries saved on this device but not yet in the cloud. */
export function pendingCareCount(): number {
  return readOutbox().events.length;
}

/** Tells the app whether the last care save reached the cloud, so it can say so. */
function announce(ok: boolean, reason?: 'locked' | 'offline') {
  try {
    window.dispatchEvent(new CustomEvent('n250:care-sync', { detail: { ok, reason, pending: pendingCareCount() } }));
  } catch {
    /* no window */
  }
}

/**
 * Saves the care state (and any "done" events) to the database. Nothing is dropped:
 * a failed save waits in the outbox and goes out with the next successful one.
 */
export async function saveCareToCloud(
  state: CareState | null,
  event?: OutboxEvent | OutboxEvent[],
  opts: { touched?: string[]; whole?: boolean } = {}
): Promise<boolean> {
  const events = Array.isArray(event) ? event : event ? [event] : [];
  // Only the tasks this save changed go up, so an old copy on a phone can never overwrite others.
  const changed = state && !opts.whole ? pickChanged(state, [...events.map((e) => e.taskId), ...(opts.touched || [])]) : state;
  const outbox = mergeOutbox(readOutbox(), changed && Object.keys(changed).length ? changed : null, events);
  if (!outbox.state && outbox.events.length === 0) return true;
  await ensureOwnerToken();
  try {
    const res = await fetch('/api/care', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ state: outbox.state || {}, events: outbox.events }),
    });
    if (res.ok) {
      writeOutbox(null);
      announce(true);
      return true;
    }
    writeOutbox(outbox);
    const locked = res.status === 401 || res.status === 403;
    announce(false, locked ? 'locked' : 'offline');
    if (locked) return false; // owner session missing: do not fork storage
  } catch {
    writeOutbox(outbox);
    announce(false, 'offline');
  }
  const fallbackState = state ?? outbox.state; // the settings row keeps a whole copy
  if (fallbackState) await saveCareStateToSupabase(fallbackState).catch(() => {});
  return false;
}

/** Sends anything waiting in the outbox (after the owner unlocks, or when the app opens). */
export async function flushCareOutbox(): Promise<boolean> {
  const o = readOutbox();
  if (!o.state && o.events.length === 0) return true;
  return saveCareToCloud(null);
}

/**
 * Reads the shared care state. The database wins over this device's cache, except for
 * changes still waiting in the outbox. If the database is empty and the owner is signed
 * in, this device's state seeds it.
 */
export async function syncCareFromCloud(local: CareState): Promise<{ state: CareState; history: CareHistoryRow[]; cloud: boolean }> {
  try {
    const res = await fetch('/api/care', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { state: CareState; history: CareHistoryRow[] };
      const remote = data.state || {};
      if (Object.keys(remote).length === 0) {
        if (getOwnerToken()) void saveCareToCloud(local, undefined, { whole: true });
        return { state: local, history: [], cloud: true };
      }
      const pending = readOutbox().state || {};
      if (getOwnerToken()) void flushCareOutbox();
      return { state: { ...local, ...remote, ...pending }, history: data.history || [], cloud: true };
    }
  } catch {
    /* offline: use the settings-row fallback below */
  }
  const fallback = await fetchCareStateFromSupabase().catch(() => null);
  return { state: fallback ? { ...local, ...fallback } : local, history: [], cloud: false };
}
