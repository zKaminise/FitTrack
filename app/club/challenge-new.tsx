import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField, OptionGroup, Stepper } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import type { ChallengeMetric } from '@/data/appTypes';
import { addDays, todayISO } from '@/domain/scheduling/dateUtils';

/** Create a club challenge (§27). Safe metrics only (no absolute-load ranking, §28). */
const METRIC_OPTIONS = [
  { value: 'workouts', label: 'Treinos' },
  { value: 'checkins', label: 'Check-ins' },
  { value: 'streak', label: 'Sequência' },
  { value: 'frequency', label: 'Frequência' },
];

export default function NewChallengeScreen() {
  const { spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [metric, setMetric] = useState<ChallengeMetric>('workouts');
  const [goal, setGoal] = useState(20);
  const [days, setDays] = useState(30);

  const create = () => {
    if (!name.trim() || !clubId) return;
    app.createChallenge({
      clubId,
      name: name.trim(),
      description: description.trim(),
      metric,
      goal,
      startDate: todayISO(),
      endDate: addDays(todayISO(), days),
    });
    router.back();
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Criar desafio</Text>
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Treine 20 dias" />
      <TextField label="Descrição" value={description} onChangeText={setDescription} multiline style={{ minHeight: 70 }} />
      <View>
        <Text variant="label" style={{ marginBottom: spacing.sm }}>Métrica</Text>
        <OptionGroup options={METRIC_OPTIONS} value={metric} onChange={(v) => setMetric(v as ChallengeMetric)} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="label">Meta</Text>
        <Stepper value={goal} min={1} max={100} onChange={setGoal} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="label">Duração (dias)</Text>
        <Stepper value={days} min={7} max={90} step={7} onChange={setDays} />
      </View>
      <Button title="Criar desafio" onPress={create} />
    </Screen>
  );
}
