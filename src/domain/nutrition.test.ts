import test from 'node:test';
import assert from 'node:assert';
import { estimateTargets } from './nutrition';

test('targets are positive and macros roughly sum to kcal', () => {
  const t = estimateTargets({ weightKg: 80, heightCm: 180, gender: 'male', activityLevel: 'moderate' });
  assert.ok(t.kcal > 1500 && t.kcal < 4000);
  const fromMacros = t.protein * 4 + t.carb * 4 + t.fat * 9;
  assert.ok(Math.abs(fromMacros - t.kcal) < 60);
});

test('deficit goal lowers calories vs maintenance', () => {
  const base = { weightKg: 80, heightCm: 180, gender: 'male', activityLevel: 'moderate' };
  const maint = estimateTargets({ ...base, nutritionGoal: 'maintenance' });
  const cut = estimateTargets({ ...base, nutritionGoal: 'deficit' });
  assert.ok(cut.kcal < maint.kcal);
});

test('protein scales with body weight (~2 g/kg)', () => {
  const t = estimateTargets({ weightKg: 90 });
  assert.strictEqual(t.protein, 180);
});
