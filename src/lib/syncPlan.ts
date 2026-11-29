/**
 * Decides what to do with each local record when syncing to the cloud.
 *
 * - push: created on this device and never saved (it still has a local id, e.g. "srv-…")
 * - keep: already in the cloud (matched by id or by natural key); adopts the cloud id
 * - drop: has a cloud id but the cloud no longer has it, so it was deleted on purpose
 *         somewhere else. Re-pushing it would bring deleted data back.
 *
 * `live` is null when the cloud could not be read: then nothing is dropped. An empty list is
 * treated the same way: offline reads come back empty, and "the owner deleted every record"
 * is far less likely than "the read failed".
 */
export function planSync<T extends { id: string }>(
  local: T[],
  live: T[] | null,
  key: (x: T) => string,
  localPrefix: string
): { push: T[]; keep: T[]; drop: T[] } {
  if (live === null || live.length === 0) return { push: local.filter((x) => String(x.id).startsWith(localPrefix)), keep: local.filter((x) => !String(x.id).startsWith(localPrefix)), drop: [] };
  const byId = new Map(live.map((x) => [String(x.id), x]));
  const byKey = new Map(live.map((x) => [key(x), x]));
  const push: T[] = [];
  const keep: T[] = [];
  const drop: T[] = [];
  for (const x of local) {
    if (byId.has(String(x.id))) {
      keep.push(x);
      continue;
    }
    const match = byKey.get(key(x));
    if (match) {
      keep.push({ ...x, id: match.id });
      continue;
    }
    if (String(x.id).startsWith(localPrefix)) push.push(x);
    else drop.push(x);
  }
  return { push, keep, drop };
}

/** Ids made on this device before the record reached the cloud (services, trips, gear). */
export const isLocalId = (id: unknown): boolean => /^(srv|acc|trip)-/.test(String(id ?? ''));
