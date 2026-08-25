import test from 'node:test';
import assert from 'node:assert';
import { isValidEmail, isStrongEnough, demoHash } from './validation';

test('email validation', () => {
  assert.ok(isValidEmail('a@b.com'));
  assert.ok(!isValidEmail('a@b'));
  assert.ok(!isValidEmail('nope'));
});

test('password strength', () => {
  assert.ok(isStrongEnough('12345678'));
  assert.ok(!isStrongEnough('short'));
});

test('demoHash is deterministic and non-plaintext', () => {
  assert.strictEqual(demoHash('demo1234'), demoHash('demo1234'));
  assert.notStrictEqual(demoHash('a'), demoHash('b'));
  assert.notStrictEqual(demoHash('secret'), 'secret');
});
