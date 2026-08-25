import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, Badge } from '@/components/ui';
import { PaywallGate } from '@/components/PaywallGate';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore , exerciseName } from '@/data/store';
import { useApp } from '@/data/appStore';
import { getExercise } from '@/data/exerciseRegistry';
import { getAIService, type WorkoutProposal } from '@/services/AIService';
import { weeklyVolumeChangePct, daysSinceMuscleTrained, type Insight } from '@/domain/insights';

/** Coach (§64): real-data insights + PRO plan generation. */
export default function CoachScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const app = useApp();
  const ai = getAIService();
  const [proposal, setProposal] = useState<WorkoutProposal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const insights = useMemo<Insight[]>(() => {
    const out: Insight[] = [];
    // Exercises ready to progress across all templates.
    let ready = 0;
    for (const tpl of store.templates) {
      for (const te of tpl.exercises) {
        if (store.progressionFor(tpl.id, te.exerciseId).advice === 'increase') ready++;
      }
    }
    if (ready > 0) out.push({ icon: '⬆', title: `${ready} exercício(s) prontos para progressão`, detail: 'Você atingiu o topo da faixa de repetições. Considere aumentar a carga.' });

    const change = weeklyVolumeChangePct(store.sessions);
    if (change != null) out.push({ icon: '📈', title: `Volume semanal ${change >= 0 ? '+' : ''}${change}%`, detail: 'Comparado à semana anterior.' });

    const muscleOf = (id: string) => getExercise(id)?.primaryMuscle;
    const backDays = daysSinceMuscleTrained(store.sessions, 'back', muscleOf);
    if (backDays != null && backDays >= 5) out.push({ icon: '⚠️', title: `Você não treina costas há ${backDays} dias`, detail: 'Que tal incluir um treino de costas em breve?' });

    if (out.length === 0) out.push({ icon: '💪', title: 'Continue registrando seus treinos', detail: 'Com mais dados, o Coach traz análises personalizadas.' });
    return out;
  }, [store]);

  const generate = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await ai.generateWorkout(app.onboarding.data);
      setProposal(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const apply = () => {
    if (!proposal) return;
    // Apply the proposal: replace templates + schedule (user-confirmed action §63).
    for (const tpl of proposal.templates) {
      const created = store.createTemplate(tpl.name, tpl.label);
      for (const te of tpl.exercises) {
        store.addTemplateExercise(created.id, te.exerciseId);
      }
    }
    setProposal(null);
    router.push('/(tabs)/workouts');
  };

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Coach</Text>

      {insights.map((ins, i) => (
        <Card key={i} style={{ marginBottom: spacing.sm }}>
          <Row gap={spacing.md}>
            <Text variant="title">{ins.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="heading">{ins.title}</Text>
              <Text variant="body" color={colors.textMuted}>{ins.detail}</Text>
            </View>
          </Row>
        </Card>
      ))}

      <View style={{ height: spacing.lg }} />

      <PaywallGate capability="workout_ai" title="Gerar plano inteligente">
        {proposal ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="heading">Seu plano</Text>
            <Text variant="body" color={colors.textMuted}>{proposal.summary}</Text>
            {proposal.templates.map((tpl) => (
              <View key={tpl.id}>
                <Text variant="label">{tpl.name} — {tpl.label}</Text>
                {tpl.exercises.map((te) => (
                  <Text key={te.id} variant="body" color={colors.textMuted}>• {exerciseName(te.exerciseId)}</Text>
                ))}
              </View>
            ))}
            <Text variant="caption">{proposal.disclaimer}</Text>
            <Row gap={spacing.md}>
              <Button title="Aplicar plano" style={{ flex: 1 }} onPress={apply} />
              <Button title="Manter meu treino" variant="secondary" size="md" onPress={() => setProposal(null)} />
            </Row>
          </Card>
        ) : (
          <Card style={{ gap: spacing.md }}>
            <Text variant="heading">Plano personalizado</Text>
            <Text variant="body" color={colors.textMuted}>
              Objetivo: {app.onboarding.data.goalPrimary ?? '—'} · {app.onboarding.data.daysPerWeek ?? '—'}x/semana
            </Text>
            <Button title="Gerar meu plano" loading={loading} onPress={generate} />
            <Button title="Plano alimentar" variant="secondary" size="md" onPress={() => router.push('/coach/nutrition')} />
            {error ? <Text variant="caption" color={colors.warning}>{error}</Text> : null}
          </Card>
        )}
      </PaywallGate>
    </Screen>
  );
}
