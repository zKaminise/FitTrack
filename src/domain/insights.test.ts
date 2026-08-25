import test from 'node:test';
import assert from 'node:assert';
import { daysSinceMuscleTrained, weeklyVolumeChangePct } from './insights';
import type { MuscleGroup, WorkoutSession } from './workout/types';

function session(date: string, exerciseId: string, weight = 20, reps = 10): WorkoutSession {
  return {
    id: `s_${date}`,
    templateId: 'tpl',
    templateName: 'A',
    date,
    startedAt: `${date}T18:00:00Z`,
    status: 'completed',
    exercises: [
      { id: `se_${date}`, plannedExerciseId: exerciseId, performedExerciseId: exerciseId, order: 0, sets: [{ id: 's', type: 'working', weight, reps, completed: true }] },
    ],
  };
}

const muscleOf = (id: string): MuscleGroup | undefined => (id === 'chest_ex' ? 'chest' : id === 'back_ex' ? 'back' : undefined);

test('daysSinceMuscleTrained finds the most recent (fixed today)', () => {
  const sessions = [session('2026-08-20', 'back_ex'), session('2026-08-24', 'chest_ex')];
  const today = '2026-08-24';
  assert.strictEqual(daysSinceMuscleTrained(sessions, 'back', muscleOf, today), 4);
  assert.strictEqual(daysSinceMuscleTrained(sessions, 'chest', muscleOf, today), 0);
});

test('daysSinceMuscleTrained returns null when never trained', () => {
  assert.strictEqual(daysSinceMuscleTrained([session('2026-08-24', 'chest_ex')], 'back', muscleOf, '2026-08-24'), null);
});

test('weeklyVolumeChangePct compares the two 7-day windows', () => {
  // this week (0-6d ago): vol 200; last week (7-13d ago): vol 100 -> +100%
  const sessions = [session('2026-08-24', 'chest_ex', 20, 10), session('2026-08-16', 'chest_ex', 10, 10)];
  const change = weeklyVolumeChangePct(sessions, '2026-08-24');
  assert.strictEqual(change, 100);
});

// local helper mirroring dateUtils to keep the test self-contained
function daysBetweenHelper(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
