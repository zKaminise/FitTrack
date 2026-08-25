import test from 'node:test';
import assert from 'node:assert';
import { analyseProgression, estimate1RM, sessionVolume } from './progression';
import type { PerformedSet, TargetSet } from '../workout/types';

/** Progression engine tests (prompt §34). */

const target: TargetSet[] = [{ type: 'working', repRangeMin: 10, repRangeMax: 12 }];
const set = (reps: number, completed = true): PerformedSet => ({
  id: String(reps),
  type: 'working',
  reps,
  weight: 22,
  completed,
});

test('§34 3 of 4 sets at top range -> increase', () => {
  assert.strictEqual(analyseProgression([set(12), set(12), set(11), set(12)], target).advice, 'increase');
});

test('within range -> maintain', () => {
  assert.strictEqual(analyseProgression([set(11), set(10), set(11), set(10)], target).advice, 'maintain');
});

test('mostly below min -> reduce', () => {
  assert.strictEqual(analyseProgression([set(8), set(7), set(9), set(11)], target).advice, 'reduce');
});

test('no data -> insufficient', () => {
  assert.strictEqual(analyseProgression([], target).advice, 'insufficient_data');
});

test('estimate1RM Epley', () => {
  assert.strictEqual(estimate1RM(100, 1), 100);
  assert.strictEqual(estimate1RM(100, 10), 133.3);
});

test('sessionVolume sums completed only', () => {
  assert.strictEqual(sessionVolume([set(10), set(10, false)]), 220);
});
