import test from 'node:test';
import assert from 'node:assert';
import { generateProgram } from './generator';
import type { Exercise } from './workout/types';

let counter = 0;
const makeId = (p: string) => `${p}_${counter++}`;

const lib: Exercise[] = [
  { id: 'e_chest_m', name: 'Supino máquina', primaryMuscle: 'chest', secondaryMuscles: [], equipment: 'machine', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_chest_db', name: 'Supino halter', primaryMuscle: 'chest', secondaryMuscles: [], equipment: 'dumbbell', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_back', name: 'Remada', primaryMuscle: 'back', secondaryMuscles: [], equipment: 'machine', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_quad', name: 'Leg press', primaryMuscle: 'quads', secondaryMuscles: [], equipment: 'machine', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_ham', name: 'Mesa flexora', primaryMuscle: 'hamstrings', secondaryMuscles: [], equipment: 'machine', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_sho', name: 'Desenvolvimento', primaryMuscle: 'shoulders', secondaryMuscles: [], equipment: 'machine', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_bi', name: 'Rosca', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'dumbbell', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
  { id: 'e_tri', name: 'Tríceps', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'cable', difficulty: 'beginner', registerType: 'weight_reps', unilateral: false, instructions: [] },
];

test('3-day program yields 3 templates + rotating schedule with a rest', () => {
  const p = generateProgram({ daysPerWeek: 3, goalPrimary: 'hypertrophy' }, lib, makeId);
  assert.strictEqual(p.templates.length, 3);
  assert.strictEqual(p.schedule.kind, 'rotating');
  if (p.schedule.kind === 'rotating') {
    assert.strictEqual(p.schedule.sequence.length, 4); // 3 workouts + rest
    assert.ok(p.schedule.sequence.some((e) => e.kind === 'rest'));
  }
});

test('goal strength uses a low rep range', () => {
  const p = generateProgram({ daysPerWeek: 3, goalPrimary: 'strength' }, lib, makeId);
  const firstSet = p.templates[0]!.exercises[0]!.targetSets[0]!;
  assert.strictEqual(firstSet.repRangeMin, 4);
  assert.strictEqual(firstSet.repRangeMax, 6);
});

test('equipment filter excludes unavailable equipment', () => {
  // Only dumbbells available -> chest picks the dumbbell variant, not machine.
  const p = generateProgram({ daysPerWeek: 3, equipment: ['dumbbell'] }, lib, makeId);
  const ids = p.templates.flatMap((t) => t.exercises.map((e) => e.exerciseId));
  assert.ok(ids.includes('e_chest_db'));
  assert.ok(!ids.includes('e_chest_m'));
});

test('no template is empty', () => {
  const p = generateProgram({ daysPerWeek: 4 }, lib, makeId);
  for (const t of p.templates) assert.ok(t.exercises.length > 0, t.name);
});
