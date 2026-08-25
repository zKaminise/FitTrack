import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField, OptionGroup, Toggle } from '@/components/forms';
import { ImageUploadField } from '@/components/ImageUploadField';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';

const CATEGORY_OPTIONS = [
  { value: 'hipertrofia', label: 'Hipertrofia' },
  { value: 'corrida', label: 'Corrida' },
  { value: 'emagrecimento', label: 'Emagrecimento' },
  { value: 'musculacao', label: 'Musculação' },
];

/** Create club (§46). */
export default function NewClubScreen() {
  const { spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('hipertrofia');
  const [isPrivate, setIsPrivate] = useState(false);
  const [autoApprove, setAutoApprove] = useState(true);
  const [rules, setRules] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const create = () => {
    if (!name.trim()) return;
    const club = app.createClub({ name: name.trim(), description: description.trim(), category, isPrivate, autoApprove, memberLimit: null, rules: rules.trim() || undefined, avatarUrl });
    router.replace(`/club/${club.id}`);
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Criar clube</Text>
      <ImageUploadField label="Imagem do clube" bucket="club-media" value={avatarUrl} onChange={setAvatarUrl} shape="circle" />
      <TextField label="Nome" value={name} onChangeText={setName} />
      <TextField label="Descrição" value={description} onChangeText={setDescription} multiline style={{ minHeight: 80 }} />
      <View>
        <Text variant="label" style={{ marginBottom: spacing.sm }}>Categoria</Text>
        <OptionGroup options={CATEGORY_OPTIONS} value={category} onChange={(v) => setCategory(v as string)} />
      </View>
      <TextField label="Regras (opcional)" value={rules} onChangeText={setRules} multiline style={{ minHeight: 60 }} />
      <Toggle label="Clube privado" value={isPrivate} onValueChange={setIsPrivate} />
      <Toggle label="Aprovação automática" value={autoApprove} onValueChange={setAutoApprove} />
      <Button title="Criar clube" onPress={create} />
    </Screen>
  );
}
