import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';

/** Create a new workout template (§25), then jump into its editor. */
export default function NewWorkoutScreen() {
  const { spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const suggested = `Treino ${String.fromCharCode(65 + store.templates.length)}`;
  const [name, setName] = useState(suggested);
  const [label, setLabel] = useState('');

  const create = () => {
    const tpl = store.createTemplate(name.trim() || suggested, label.trim() || undefined);
    router.replace(`/workout/${tpl.id}`);
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.lg }}>
      <Text variant="title">Novo treino</Text>
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Treino A" />
      <TextField label="Descrição (opcional)" value={label} onChangeText={setLabel} placeholder="Peito + Tríceps" />
      <Button title="Criar e adicionar exercícios" onPress={create} />
    </Screen>
  );
}
