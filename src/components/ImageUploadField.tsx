import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';
import { useAuth } from '@/auth/AuthProvider';
import { isDemoMode } from '@/config/env';
import { backendReady } from '@/data/supabase/repositories';
import { pickImage, uploadImage, removeObject, pathFromPublicUrl, type StorageBucket } from '@/services/storage';
import { validateImageUpload } from '@/domain/upload';

/**
 * Reusable image upload (§18–23, §30). Picks an image, validates type/size,
 * uploads to the given bucket under the user's folder, and returns the public
 * URL. Handles loading/error, avoids orphaning the previous file (§19).
 */
export function ImageUploadField({
  value,
  bucket,
  onChange,
  label,
  shape = 'circle',
}: {
  value?: string | null;
  bucket: StorageBucket;
  onChange: (url: string | null) => void;
  label: string;
  shape?: 'circle' | 'cover';
}) {
  const { colors, spacing, radius } = useTheme();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const size = shape === 'circle' ? 88 : undefined;

  const choose = async () => {
    setError(undefined);
    const img = await pickImage();
    if (!img) return;
    // Validate before any upload (§28/§29) — instant feedback.
    const v = validateImageUpload({ mimeType: img.mimeType, sizeBytes: img.sizeBytes, fileName: img.fileName });
    if (!v.ok) return setError(v.error);

    if (isDemoMode() || !backendReady() || !user) {
      onChange(img.uri); // demo: local preview only
      return;
    }
    setBusy(true);
    const prev = pathFromPublicUrl(value, bucket);
    const res = await uploadImage(bucket, user.id, img);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onChange(res.publicUrl!);
    if (prev) removeObject(bucket, prev); // remove old file, avoid orphans (§19)
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View
          style={{
            width: shape === 'circle' ? size : '55%',
            height: shape === 'circle' ? size : 90,
            borderRadius: shape === 'circle' ? size! / 2 : radius.md,
            backgroundColor: colors.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {value ? (
            <Image source={{ uri: value }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <Text style={{ fontSize: 28 }}>🖼️</Text>
          )}
        </View>
        <View style={{ gap: spacing.sm }}>
          <Pressable onPress={choose} disabled={busy} style={({ pressed }) => ({ opacity: pressed || busy ? 0.6 : 1 })}>
            <Text variant="body" color={colors.accent} weight="600">{busy ? 'Enviando…' : 'Escolher imagem'}</Text>
          </Pressable>
          {value ? (
            <Pressable onPress={() => onChange(null)} hitSlop={6}>
              <Text variant="body" color={colors.danger}>Remover</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      {error ? <Text variant="caption" color={colors.danger}>{error}</Text> : null}
    </View>
  );
}
