import test from 'node:test';
import assert from 'node:assert';
import {
  sessionFromRows,
  sessionToRow,
  sessionExerciseToRow,
  setToRow,
  templateFromRows,
  workoutExerciseToRow,
  onboardingToRow,
  onboardingFromRow,
} from './mappers';
import type { WorkoutSession, WorkoutTemplate } from '@/domain/workout/types';

test('session round-trips through row mappers (§14–16 persistence)', () => {
  const session: WorkoutSession = {
    id: 's1', templateId: 't1', templateName: 'Treino A', date: '2026-08-24',
    startedAt: '2026-08-24T18:00:00Z', finishedAt: '2026-08-24T19:00:00Z', status: 'completed',
    feeling: 'great',
    exercises: [
      {
        id: 'se1', plannedExerciseId: 'ex_a', performedExerciseId: 'ex_b', substitutionReason: 'só hoje', order: 0,
        sets: [
          { id: 'ps1', type: 'working', weight: 22, reps: 12, completed: true },
          { id: 'ps2', type: 'working', weight: 22, reps: 11, completed: true },
        ],
      },
    ],
  };
  const sRow = sessionToRow('user1', session);
  const eRows = session.exercises.map((e) => sessionExerciseToRow(session.id, e));
  const setRows = session.exercises.flatMap((e) => e.sets.map((st, i) => setToRow(e.id, st, i)));
  const back = sessionFromRows(sRow, eRows, setRows);

  assert.strictEqual(back.templateName, 'Treino A');
  assert.strictEqual(back.exercises[0]!.plannedExerciseId, 'ex_a');
  // §27: performed differs from planned and survives the round-trip.
  assert.strictEqual(back.exercises[0]!.performedExerciseId, 'ex_b');
  assert.strictEqual(back.exercises[0]!.sets.length, 2);
  assert.strictEqual(back.exercises[0]!.sets[0]!.weight, 22);
  assert.strictEqual(back.exercises[0]!.sets[0]!.reps, 12);
});

test('template round-trips exercises with order', () => {
  const tpl: WorkoutTemplate = {
    id: 't1', name: 'Treino A', label: 'Peito',
    exercises: [
      { id: 'te1', exerciseId: 'ex_a', order: 0, targetSets: [{ type: 'working', repRangeMin: 8, repRangeMax: 12 }] },
      { id: 'te2', exerciseId: 'ex_b', order: 1, targetSets: [] },
    ],
  };
  const wRow = { id: tpl.id, name: tpl.name, label: tpl.label };
  const exRows = tpl.exercises.map((te) => workoutExerciseToRow(tpl.id, te));
  const back = templateFromRows(wRow, exRows);
  assert.strictEqual(back.exercises.length, 2);
  assert.strictEqual(back.exercises[0]!.exerciseId, 'ex_a');
  assert.strictEqual(back.exercises[1]!.order, 1);
});

test('onboarding round-trips step + completed (§8 resume)', () => {
  const row = onboardingToRow('user1', { goalPrimary: 'hypertrophy', daysPerWeek: 5 }, 7, false);
  const back = onboardingFromRow(row);
  assert.strictEqual(back.stepIndex, 7);
  assert.strictEqual(back.completed, false);
  assert.strictEqual(back.data.goalPrimary, 'hypertrophy');
  assert.strictEqual(back.data.daysPerWeek, 5);
});
