import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Button, Row } from '@/components/ui';
import { TextField, OptionGroup } from '@/components/forms';
import { ImageUploadField } from '@/components/ImageUploadField';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import type { PostKind } from '@/data/appTypes';

const KIND_OPTIONS = [
  { value: 'text', label: 'Texto' },
  { value: 'workout', label: 'Treino' },
  { value: 'record', label: 'Recorde' },
  { value: 'progress', label: 'Evolução' },
  { value: 'meal', label: 'Refeição' },
];

const VIS_OPTIONS = [
  { value: 'followers', label: 'Seguidores' },
  { value: 'public', label: 'Público' },
];

/** Create post (§43). */
export default function CreatePostScreen() {
  const { spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<PostKind>('text');
  const [visibility, setVisibility] = useState<'followers' | 'public'>('followers');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  const publish = () => {
    if (!body.trim() && !mediaUrl) return;
    app.createPost(body.trim(), mediaUrl ? 'photo' : kind, { visibility, mediaUrl });
    router.back();
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.lg }}>
      <Text variant="title">Nova publicação</Text>
      <TextField label="O que você quer compartilhar?" value={body} onChangeText={setBody} multiline placeholder="Escreva algo…" style={{ minHeight: 110 }} />
      <ImageUploadField label="Imagem (opcional)" bucket="post-media" value={mediaUrl} onChange={setMediaUrl} shape="cover" />
      <View>
        <Text variant="label" style={{ marginBottom: spacing.sm }}>Tipo</Text>
        <OptionGroup options={KIND_OPTIONS} value={kind} onChange={(v) => setKind(v as PostKind)} />
      </View>
      <View>
        <Text variant="label" style={{ marginBottom: spacing.sm }}>Visibilidade</Text>
        <OptionGroup options={VIS_OPTIONS} value={visibility} onChange={(v) => setVisibility(v as 'followers' | 'public')} />
      </View>
      <Button title="Publicar" onPress={publish} />
    </Screen>
  );
}
