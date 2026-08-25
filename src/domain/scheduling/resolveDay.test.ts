import test from 'node:test';
import assert from 'node:assert';
import { resolveDay, resolveRange, resolvePeriodization } from './resolveDay';
import { weekday, type ISODate } from './dateUtils';
import type { Schedule, PeriodizationProgram } from './types';

/** Required scheduling tests (prompt §90–91) + shift-cycle and periodization. */

test('anchor date 2026-08-24 is a Monday', () => {
  assert.strictEqual(weekday('2026-08-24'), 1);
});

test('§90 rotating cycle does not reset on week change', () => {
  const schedule: Schedule = {
    kind: 'rotating',
    sequence: [
      { kind: 'workout', templateId: 'A' },
      { kind: 'workout', templateId: 'B' },
      { kind: 'workout', templateId: 'C' },
      { kind: 'rest' },
    ],
    startDate: '2026-08-24',
    missedBehavior: 'keep_calendar',
  };
  const got = resolveRange('2026-08-24', 9, { schedule }).map((p) =>
    p.isRest ? 'rest' : p.templateIds[0],
  );
  assert.deepStrictEqual(got, ['A', 'B', 'C', 'rest', 'A', 'B', 'C', 'rest', 'A']);
});

test('§91 fixed weekday schedule stays stable across weeks', () => {
  const schedule: Schedule = {
    kind: 'fixed',
    byWeekday: { 1: ['A'], 4: ['A'], 2: ['B'], 5: ['B'], 3: ['C'], 6: ['C'], 0: [] },
  };
  const expectedByWd: Record<number, string> = { 1: 'A', 4: 'A', 2: 'B', 5: 'B', 3: 'C', 6: 'C', 0: 'rest' };
  for (const p of resolveRange('2026-08-24', 21, { schedule })) {
    const got = p.isRest ? 'rest' : p.templateIds[0];
    assert.strictEqual(got, expectedByWd[weekday(p.date)], p.date);
  }
});

test('§16 shift_cycle: a missed workout slides the cycle forward', () => {
  const schedule: Schedule = {
    kind: 'rotating',
    sequence: [
      { kind: 'workout', templateId: 'A' },
      { kind: 'workout', templateId: 'B' },
      { kind: 'rest' },
    ],
    startDate: '2026-08-24',
    missedBehavior: 'shift_cycle',
  };
  const completed: ISODate[] = ['2026-08-24'];
  const wed = resolveDay('2026-08-26', { schedule, completedWorkoutDates: completed });
  assert.strictEqual(wed.templateIds[0], 'B');
});

test('§17 periodization resolves the correct week per calendar week', () => {
  const program: PeriodizationProgram = {
    id: 'p1',
    name: 'Ondulatória',
    startDate: '2026-08-24',
    weeks: [
      { name: 'Adaptação' },
      { name: 'Moderada' },
      { name: 'Pesada' },
      { name: 'Intensificação' },
    ],
  };
  const wk = (d: ISODate) => resolvePeriodization(d, program)!.week.name;
  assert.strictEqual(wk('2026-08-24'), 'Adaptação');
  assert.strictEqual(wk('2026-08-31'), 'Moderada');
  assert.strictEqual(wk('2026-09-14'), 'Intensificação');
  assert.strictEqual(wk('2026-09-21'), 'Adaptação');
});
