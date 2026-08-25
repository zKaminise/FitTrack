import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, Text, Card, Row, Badge, EmptyState } from '@/components/ui';
import { BarChart } from '@/components/charts';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore, exerciseName, sessionVolume } from '@/data/store';
import { volumeByPeriod } from '@/domain/history';

/**
 * Session history for a template (§36, §76, §92).
 * Sessions are shown exactly as performed — including any "só hoje" swaps —
 * and are never recomputed from the current template.
 */
export default function HistoryScreen() {
  const { colors, spacing } = useTheme();
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const store = useStore();
  const sessions = store.sessionsForTemplate(templateId);
  const tpl = store.getTemplate(templateId);

  if (!sessions.length) {
    return (
      <Screen scroll>
        <EmptyState icon="📈" title="Nenhuma sessão registrada" hint="Conclua um treino para começar seu histórico." />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>
        {tpl?.name} — {tpl?.label}
      </Text>

      <Card style={{ marginBottom: spacing.lg, gap: spacing.sm }}>
        <Text variant="label">VOLUME POR SEMANA (kg)</Text>
        <BarChart data={volumeByPeriod(sessions, 'week')} />
      </Card>

      {sessions.map((s) => {
        const volume = sessionVolume(s.exercises.flatMap((e) => e.sets));
        return (
          <Card key={s.id} style={{ marginBottom: spacing.md, gap: spacing.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="heading">{s.date}</Text>
              <Badge label={`${volume.toLocaleString('pt-BR')} kg`} color={colors.accent} bg={colors.accentSoft} />
            </Row>
            {s.exercises.map((ex) => {
              const swapped = ex.plannedExerciseId !== ex.performedExerciseId;
              const done = ex.sets.filter((st) => st.completed);
              if (!done.length) return null;
              return (
                <View key={ex.id} style={{ gap: 2 }}>
                  <Row gap={spacing.sm}>
                    <Text variant="label" color={colors.text}>
                      {exerciseName(ex.performedExerciseId)}
                    </Text>
                    {swapped ? (
                      <Badge label={`↔ era ${exerciseName(ex.plannedExerciseId)}`} color={colors.warning} />
                    ) : null}
                  </Row>
                  <Text variant="body" color={colors.textMuted}>
                    {done.map((st) => `${st.weight ?? '—'}×${st.reps ?? '—'}`).join('  ')}
                  </Text>
                </View>
              );
            })}
          </Card>
        );
      })}
    </Screen>
  );
}
