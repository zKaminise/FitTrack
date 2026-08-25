import * as ImagePicker from 'expo-image-picker';
import { getSupabase } from '@/data/supabase/client';
import { storagePath, validateImageUpload, type UploadValidation } from '@/domain/upload';

/**
 * Storage service (§18–31). Uploads to public buckets under the user's own
 * folder (so RLS `folder = uid` applies), validates type/size client-side, and
 * returns the object's PATH + stable public URL (never a signed/expiring URL, §31).
 */
export type StorageBucket = 'avatars' | 'post-media' | 'club-media' | 'exercise-media';

export interface PickedImage {
  uri: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
}

/** Opens the OS/web image library. Returns null if the user cancels. */
export async function pickImage(): Promise<PickedImage | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, mimeType: a.mimeType ?? undefined, fileName: a.fileName ?? undefined, sizeBytes: a.fileSize ?? undefined };
}

export interface UploadResult {
  ok: boolean;
  path?: string;
  publicUrl?: string;
  error?: string;
}

export async function uploadImage(bucket: StorageBucket, userId: string, image: PickedImage): Promise<UploadResult> {
  const v: UploadValidation = validateImageUpload({ mimeType: image.mimeType, sizeBytes: image.sizeBytes, fileName: image.fileName });
  if (!v.ok) return { ok: false, error: v.error };

  let blob: Blob;
  try {
    blob = await (await fetch(image.uri)).blob(); // works for file://, blob:, data: and http(s)
  } catch (e) {
    return { ok: false, error: 'Não foi possível ler a imagem: ' + (e as Error).message };
  }
  const contentType = image.mimeType || blob.type || 'image/jpeg';
  const path = storagePath(userId, image.fileName || `img.${contentType.split('/')[1] ?? 'jpg'}`);

  const { error } = await getSupabase().storage.from(bucket).upload(path, blob, { contentType, upsert: true });
  if (error) return { ok: false, error: error.message };

  const { data } = getSupabase().storage.from(bucket).getPublicUrl(path);
  return { ok: true, path, publicUrl: data.publicUrl };
}

/** Best-effort removal of a previous object to avoid orphans (§19). */
export async function removeObject(bucket: StorageBucket, path: string): Promise<void> {
  try {
    await getSupabase().storage.from(bucket).remove([path]);
  } catch {
    /* non-fatal */
  }
}

/** Extract the storage object path from a public URL (to delete the old file). */
export function pathFromPublicUrl(url: string | null | undefined, bucket: StorageBucket): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  return i >= 0 ? url.slice(i + marker.length) : null;
}
