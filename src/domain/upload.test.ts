import test from 'node:test';
import assert from 'node:assert';
import { validateImageUpload, mimeFromName, storagePath, MAX_UPLOAD_BYTES } from './upload';

test('accepts valid image types', () => {
  assert.ok(validateImageUpload({ mimeType: 'image/png', sizeBytes: 1000 }).ok);
  assert.ok(validateImageUpload({ mimeType: 'image/jpeg', sizeBytes: 1000 }).ok);
});

test('rejects invalid type (§29)', () => {
  const r = validateImageUpload({ fileName: 'malware.exe', sizeBytes: 10 });
  assert.ok(!r.ok);
  assert.match(String(r.error),/não suportado/i);
});

test('rejects oversized file (§28)', () => {
  const r = validateImageUpload({ mimeType: 'image/png', sizeBytes: MAX_UPLOAD_BYTES + 1 });
  assert.ok(!r.ok);
  assert.match(String(r.error),/grande/i);
});

test('infers mime from filename', () => {
  assert.strictEqual(mimeFromName('foto.JPG'), 'image/jpeg');
  assert.strictEqual(mimeFromName('a.webp'), 'image/webp');
  assert.strictEqual(mimeFromName('a.exe'), undefined);
});

test('storagePath is under the user folder (§24 RLS)', () => {
  const p = storagePath('user-123', 'pic.png');
  assert.ok(p.startsWith('user-123/'), p);
  assert.ok(p.endsWith('.png'), p);
});
