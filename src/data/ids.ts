/**
 * Client-side ID generation.
 *
 * Returns a RFC-4122 v4 UUID so records created offline get a stable id BEFORE
 * syncing (§21) and match the `uuid` columns in Postgres. Uses the platform
 * crypto when available, with a Math.random fallback for older RN runtimes.
 * The `prefix` argument is ignored (kept for call-site compatibility).
 */
export function uuidv4(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function makeId(_prefix = 'id'): string {
  return uuidv4();
}
