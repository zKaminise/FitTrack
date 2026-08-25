import test from 'node:test';
import assert from 'node:assert';
import { computeStreak } from './streak';
import type { ISODate } from './scheduling/dateUtils';

/** Streak rules (§41). */

test('rest day does not break streak', () => {
  // Mon done, Tue done, Wed rest, Thu done, today Thu.
  const done = new Set<ISODate>(['2026-08-24', '2026-08-25', '2026-08-27']);
  const rest = new Set<ISODate>(['2026-08-26']);
  const streak = computeStreak({
    today: '2026-08-27',
    didWorkout: (d) => done.has(d),
    isRestDay: (d) => rest.has(d),
  });
  assert.strictEqual(streak, 3);
});

test('missed planned workout breaks streak', () => {
  // Thu done today, Wed was a planned workout but missed -> streak = 1.
  const done = new Set<ISODate>(['2026-08-27', '2026-08-25']);
  const streak = computeStreak({
    today: '2026-08-27',
    didWorkout: (d) => done.has(d),
    isRestDay: () => false,
  });
  assert.strictEqual(streak, 1);
});

test('today not trained yet does not break an existing streak', () => {
  // Yesterday done, today planned workout not done -> streak still 1.
  const done = new Set<ISODate>(['2026-08-26']);
  const streak = computeStreak({
    today: '2026-08-27',
    didWorkout: (d) => done.has(d),
    isRestDay: () => false,
  });
  assert.strictEqual(streak, 1);
});
