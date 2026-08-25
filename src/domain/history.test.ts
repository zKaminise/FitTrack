import test from 'node:test';
import assert from 'node:assert';
import { exerciseHistory, volumeByPeriod } from './history';
import type { WorkoutSession } from './workout/types';

function session(date: string, weight: number, reps: number): WorkoutSession {
  return {
    id: `s_${date}`,
    templateId: 'tpl',
    templateName: 'Treino A',
    date,
    startedAt: `${date}T18:00:00Z`,
    status: 'completed',
    exercises: [
      {
        id: `se_${date}`,
        plannedExerciseId: 'ex1',
        performedExerciseId: 'ex1',
        order: 0,
        sets: [
          { id: 's1', type: 'working', weight, reps, completed: true },
          { id: 's2', type: 'working', weight, reps, completed: true },
        ],
      },
    ],
  };
}

test('exerciseHistory is chronological with volume and 1RM', () => {
  const sessions = [session('2026-08-24', 22, 10), session('2026-08-17', 20, 12)];
  const hist = exerciseHistory(sessions, 'ex1');
  assert.strictEqual(hist.length, 2);
  assert.strictEqual(hist[0]!.date, '2026-08-17'); // oldest first
  assert.strictEqual(hist[1]!.volume, 22 * 10 * 2);
  assert.ok(hist[1]!.best1rm > 22);
});

test('volumeByPeriod groups by month', () => {
  const sessions = [session('2026-08-01', 20, 10), session('2026-08-20', 20, 10), session('2026-09-01', 20, 10)];
  const byMonth = volumeByPeriod(sessions, 'month');
  assert.strictEqual(byMonth.length, 2);
  assert.strictEqual(byMonth[0]!.label, '2026-08');
  assert.strictEqual(byMonth[0]!.value, 20 * 10 * 2 * 2); // two Aug sessions, 2 sets each
});
