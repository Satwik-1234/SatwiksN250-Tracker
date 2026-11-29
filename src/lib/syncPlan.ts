/**
 * Decides what to do with each local record when syncing to the cloud.
 *
 * - push: created on this device and never saved (it still has a local id, e.g. "srv-…")
 * - keep: already in the cloud (matched by id or by natural key); adopts the cloud id
 * - drop: has a cloud id but the cloud no longer has it, so it was deleted on purpose
 *         somewhere else. Re-pushing it would bring deleted data back.
 *
 * `live` is null when the cloud could not be read: then nothing is dropped.
 */
export function planSync<T extends { id: string }>(
  local: T[],
  live: T[] | null,
  key: (x: T) => string,
  localPrefix: string
): { push: T[]; keep: T[]; drop: T[] } {
  if (live === null) return { push: local.filter((x) => String(x.id).startsWith(localPrefix)), keep: local.filter((x) => !String(x.id).startsWith(localPrefix)), drop: [] };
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
