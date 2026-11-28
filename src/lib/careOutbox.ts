/**
 * A tiny outbox for care saves. When the cloud save fails (offline, or the owner
 * session expired), the latest care state and every "done" event wait here until
 * the next successful save, instead of being dropped silently. Pure and import-free
 * so it can be unit-tested with `node --test`.
 */

export interface OutboxEvent {
  taskId: string;
  date: string;
  odometer?: number | null;
}

export interface CareOutbox {
  /** The latest full care state to push (whole-state upsert), or null. */
  state: Record<string, { lastDoneDate: string; lastDoneOdometer?: number }> | null;
  events: OutboxEvent[];
}

export const EMPTY_OUTBOX: CareOutbox = { state: null, events: [] };

const eventKey = (e: OutboxEvent) => `${e.taskId}|${e.date}|${e.odometer ?? ''}`;

/**
 * Only the tasks a save actually touched. Sending the whole state let a phone with an
 * old copy overwrite corrections made elsewhere; sending just the changed tasks cannot.
 */
export function pickChanged<T>(state: Record<string, T>, taskIds: string[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const id of taskIds) if (id in state) out[id] = state[id];
  return out;
}

/** Adds a failed save to the outbox: per task the newest value wins, events are kept once each. */
export function mergeOutbox(prev: CareOutbox, state: CareOutbox['state'], events: OutboxEvent[]): CareOutbox {
  const seen = new Set(prev.events.map(eventKey));
  const merged = [...prev.events];
  for (const e of events) {
    const k = eventKey(e);
    if (!seen.has(k)) {
      seen.add(k);
      merged.push(e);
    }
  }
  const mergedState = state || prev.state ? { ...(prev.state || {}), ...(state || {}) } : null;
  return { state: mergedState, events: merged };
}

/**
 * The odometer to stamp on a care event: the last refill's reading, unless the owner
 * has typed a newer one (e.g. in Fuel left). A reading more than 5,000 km ahead of the
 * last refill is treated as a typo and ignored.
 */
export function bestKnownOdometer(lastRefillOdo: number, typedOdo: number): number {
  const base = Number.isFinite(lastRefillOdo) ? lastRefillOdo : 0;
  if (!Number.isFinite(typedOdo) || typedOdo <= base) return base;
  if (base > 0 && typedOdo - base > 5000) return base;
  return typedOdo;
}
