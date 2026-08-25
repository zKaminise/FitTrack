/**
 * Date helpers for the scheduling engine.
 *
 * We work with plain `yyyy-mm-dd` strings and UTC math to stay timezone-safe
 * and fully deterministic (the scheduling tests depend on this, §90–91).
 */

export type ISODate = string; // 'yyyy-mm-dd'

const MS_PER_DAY = 86_400_000;

export function toISODate(d: Date): ISODate {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: ISODate): Date {
  const parts = s.split('-').map(Number);
  const [y, m, d] = parts as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

/** Whole days from `a` to `b` (b - a). Negative if b is before a. */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / MS_PER_DAY);
}

export function addDays(date: ISODate, n: number): ISODate {
  return toISODate(new Date(parseISODate(date).getTime() + n * MS_PER_DAY));
}

/** 0 = Sunday … 6 = Saturday (matches JS getUTCDay and the DOM..SÁB strip). */
export function weekday(date: ISODate): number {
  return parseISODate(date).getUTCDay();
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

/** Positive modulo (JS `%` keeps the sign of the dividend). */
export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}
