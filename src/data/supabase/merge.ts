/**
 * Sync merge strategy (§20, §29–32). Pure and unit-tested.
 *
 * The provider decides HOW to apply a remote pull:
 *  - CLEAN local (no unsynced writes): replace with remote — picks up other
 *    devices' changes (multi-device refresh).
 *  - DIRTY local (unsynced writes pending): MERGE — remote is the base, local
 *    records are overlaid by id (local wins), and tombstoned ids are removed.
 *    This guarantees offline/unsynced work is never destroyed by a pull, and
 *    that offline deletes are not resurrected.
 *
 * Idempotency (§31): every record carries a client-generated UUID, so all
 * writes are upserts by id — a retried push can never duplicate a row.
 */
export interface Identifiable {
  id: string;
}

/** remote ∪ local, local wins on id conflicts, minus tombstoned ids. */
export function mergeById<T extends Identifiable>(
  remote: T[],
  local: T[],
  deleted: ReadonlySet<string> = new Set(),
): T[] {
  const byId = new Map<string, T>();
  for (const r of remote) if (!deleted.has(r.id)) byId.set(r.id, r);
  for (const l of local) if (!deleted.has(l.id)) byId.set(l.id, l); // local overrides
  return Array.from(byId.values());
}

/** Merge composite-key rows (e.g. follows, club_members) by a derived key. */
export function mergeByKey<T>(remote: T[], local: T[], keyOf: (t: T) => string): T[] {
  const byKey = new Map<string, T>();
  for (const r of remote) byKey.set(keyOf(r), r);
  for (const l of local) byKey.set(keyOf(l), l);
  return Array.from(byKey.values());
}

/** Pick a scalar/object slice: prefer local when there are unsynced changes. */
export function pickScalar<T>(remote: T, local: T, dirty: boolean): T {
  return dirty ? local : remote;
}
