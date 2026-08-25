import test from 'node:test';
import assert from 'node:assert';
import { mergeById, mergeByKey, pickScalar } from './merge';

type Row = { id: string; v: number };

test('§30 unsynced local records survive a pull (local wins, remote added)', () => {
  const remote: Row[] = [{ id: 'a', v: 1 }]; // remote doesn't have the local's new rows
  const local: Row[] = [
    { id: 'a', v: 99 }, // locally edited, not yet pushed
    { id: 'b', v: 2 }, // created offline
    { id: 'c', v: 3 }, // created offline
  ];
  const merged = mergeById(remote, local, new Set()).sort((x, y) => x.id.localeCompare(y.id));
  assert.deepStrictEqual(merged, [{ id: 'a', v: 99 }, { id: 'b', v: 2 }, { id: 'c', v: 3 }]);
});

test('remote-only records are pulled in', () => {
  const remote: Row[] = [{ id: 'a', v: 1 }, { id: 'x', v: 10 }];
  const local: Row[] = [{ id: 'a', v: 1 }];
  const merged = mergeById(remote, local);
  assert.ok(merged.find((r) => r.id === 'x'));
});

test('§32 offline delete is not resurrected (tombstone excludes it)', () => {
  const remote: Row[] = [{ id: 'a', v: 1 }, { id: 'b', v: 2 }]; // remote still has b
  const local: Row[] = [{ id: 'a', v: 1 }]; // b deleted locally
  const merged = mergeById(remote, local, new Set(['b']));
  assert.ok(!merged.find((r) => r.id === 'b'), 'deleted id must stay gone');
});

test('mergeByKey handles composite keys (follows)', () => {
  const key = (f: { a: string; b: string }) => `${f.a}:${f.b}`;
  const remote = [{ a: 'u1', b: 'u2' }];
  const local = [{ a: 'u1', b: 'u3' }];
  const merged = mergeByKey(remote, local, key);
  assert.strictEqual(merged.length, 2);
});

test('pickScalar prefers local only when dirty', () => {
  assert.strictEqual(pickScalar('remote', 'local', true), 'local');
  assert.strictEqual(pickScalar('remote', 'local', false), 'remote');
});
