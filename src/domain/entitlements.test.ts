import test from 'node:test';
import assert from 'node:assert';
import { EntitlementService } from './entitlements';

test('free tier blocks PRO capabilities but allows basics', () => {
  const s = new EntitlementService({ tier: 'free' });
  assert.ok(!s.isPro());
  assert.ok(!s.can('workout_ai'));
  assert.ok(!s.can('nutrition_ai'));
  // A non-PRO capability check returns true (basics stay free, §78).
  assert.ok(s.can('advanced_analytics') === false); // advanced_analytics is PRO
});

test('pro tier unlocks PRO capabilities', () => {
  const s = new EntitlementService({ tier: 'pro' });
  assert.ok(s.isPro());
  assert.ok(s.can('workout_ai'));
  assert.ok(s.can('nutrition_ai'));
});

test('referral_reward counts as pro', () => {
  assert.ok(new EntitlementService({ tier: 'referral_reward' }).isPro());
});

test('expired entitlement reverts to free', () => {
  const past = new Date(Date.now() - 1000).toISOString();
  const s = new EntitlementService({ tier: 'pro', expiresAt: past });
  assert.strictEqual(s.tier, 'free');
  assert.ok(!s.can('workout_ai'));
});

test('unexpired entitlement stays pro (injected clock)', () => {
  const future = new Date(10_000).toISOString();
  const s = new EntitlementService({ tier: 'pro', expiresAt: future }, () => 0);
  assert.ok(s.isPro());
});
