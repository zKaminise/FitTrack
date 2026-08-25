import test from 'node:test';
import assert from 'node:assert';
import { parseExerciseImport } from './exerciseImport';

test('valid JSON rows parse', () => {
  const json = JSON.stringify([
    { name: 'Novo Supino', primaryMuscle: 'chest', equipment: 'barbell', instructions: ['a', 'b'] },
  ]);
  const r = parseExerciseImport(json, 'json');
  assert.strictEqual(r.valid.length, 1);
  assert.strictEqual(r.valid[0]!.primaryMuscle, 'chest');
  assert.strictEqual(r.valid[0]!.instructions.length, 2);
});

test('invalid muscle/equipment flagged', () => {
  const json = JSON.stringify([{ name: 'X', primaryMuscle: 'bogus', equipment: 'barbell' }]);
  const r = parseExerciseImport(json, 'json');
  assert.strictEqual(r.valid.length, 0);
  assert.strictEqual(r.invalid.length, 1);
});

test('duplicates against existing and within file', () => {
  const json = JSON.stringify([
    { name: 'Supino reto', primaryMuscle: 'chest', equipment: 'machine' },
    { name: 'supino reto', primaryMuscle: 'chest', equipment: 'machine' },
  ]);
  const r = parseExerciseImport(json, 'json', ['Supino reto']);
  assert.strictEqual(r.valid.length, 0);
  assert.strictEqual(r.duplicates.length, 2);
});

test('CSV parses with header', () => {
  const csv = 'name,primaryMuscle,equipment\nRemada,back,cable';
  const r = parseExerciseImport(csv, 'csv');
  assert.strictEqual(r.valid.length, 1);
  assert.strictEqual(r.valid[0]!.equipment, 'cable');
});

test('malformed JSON returns an invalid row, not a throw', () => {
  const r = parseExerciseImport('{not json', 'json');
  assert.strictEqual(r.valid.length, 0);
  assert.ok(r.invalid.length >= 1);
});
