/**
 * Upload validation (§28–29). Pure — unit-tested. Enforced client-side here and
 * again server-side by the Storage bucket's allowed_mime_types / file_size_limit.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export interface UploadCandidate {
  mimeType?: string | null;
  sizeBytes?: number | null;
  fileName?: string | null;
}

export interface UploadValidation {
  ok: boolean;
  error?: string;
}

const EXT_MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
};

export function mimeFromName(name?: string | null): string | undefined {
  if (!name) return undefined;
  const ext = name.split('.').pop()?.toLowerCase();
  return ext ? EXT_MIME[ext] : undefined;
}

export function validateImageUpload(c: UploadCandidate): UploadValidation {
  const mime = c.mimeType || mimeFromName(c.fileName);
  if (!mime || !ALLOWED_IMAGE_MIME.includes(mime)) {
    return { ok: false, error: 'Formato não suportado. Envie JPG, PNG, WEBP ou GIF.' };
  }
  if (c.sizeBytes != null && c.sizeBytes > MAX_UPLOAD_BYTES) {
    return { ok: false, error: `Arquivo muito grande (máx. ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB).` };
  }
  return { ok: true };
}

/** Storage object path: always under the user's own folder so RLS (folder=uid) applies (§24). */
export function storagePath(userId: string, fileName: string): string {
  const ext = (fileName.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${userId}/${Date.now()}.${ext}`;
}
