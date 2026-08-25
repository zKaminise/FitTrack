import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, Text, Card, Row, Badge } from '@/components/ui';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import { LineTrend } from '@/components/charts';
import { useTheme } from '@/theme/ThemeProvider';
import { getExercise } from '@/data/exerciseRegistry';
import { useStore } from '@/data/store';
import { exerciseHistory } from '@/domain/history';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/i18n/labels';

/** Exercise detail (§23–24, §36). Instructions come from data, not hardcoded. */
export default function ExerciseDetailScreen() {
  const { colors, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const ex = getExercise(id);

  if (!ex) {
    return (
      <Screen>
        <Text color={colors.textMuted}>Exercício não encontrado.</Text>
      </Screen>
    );
  }

  const last = store.lastPerformance(ex.id);
  const best = store.bestSet(ex.id);

  return (
    <Screen scroll>
      <ExerciseMedia exercise={ex} />
      <Text variant="title" style={{ marginTop: spacing.md }}>{ex.name}</Text>
      <Row gap={spacing.sm} style={{ marginTop: spacing.sm, flexWrap: 'wrap' }}>
        <Badge label={MUSCLE_LABELS[ex.primaryMuscle]} color={colors.accent} bg={colors.accentSoft} />
        {ex.secondaryMuscles.map((m) => (
          <Badge key={m} label={MUSCLE_LABELS[m]} />
        ))}
        <Badge label={EQUIPMENT_LABELS[ex.equipment]} />
      </Row>

      {best || last ? (
        <Row gap={spacing.md} style={{ marginTop: spacing.lg }}>
          {best ? (
            <Card style={{ flex: 1 }}>
              <Text variant="label">RECORDE</Text>
              <Text variant="stat" color={colors.accent}>
                {best.weight} kg
              </Text>
              <Text variant="caption">× {best.reps} reps</Text>
            </Card>
          ) : null}
          {last ? (
            <Card style={{ flex: 1 }}>
              <Text variant="label">ÚLTIMA VEZ</Text>
              {last.slice(0, 3).map((s, i) => (
                <Text key={i} variant="body" color={colors.textMuted}>
                  {s.weight} kg × {s.reps}
                </Text>
              ))}
            </Card>
          ) : null}
        </Row>
      ) : null}

      {(() => {
        const hist = exerciseHistory(store.sessions, ex.id);
        if (hist.length < 2) return null;
        return (
          <Card style={{ marginTop: spacing.lg, gap: spacing.sm }}>
            <Text variant="label">1RM ESTIMADO (EVOLUÇÃO)</Text>
            <LineTrend data={hist.map((h) => ({ label: h.date, value: h.best1rm }))} />
          </Card>
        );
      })()}

      <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Instruções
      </Text>
      <View style={{ gap: spacing.sm }}>
        {ex.instructions.map((step, i) => (
          <Row key={i} gap={spacing.md} style={{ alignItems: 'flex-start' }}>
            <Text variant="heading" color={colors.accent}>
              {i + 1}.
            </Text>
            <Text variant="body" style={{ flex: 1 }}>
              {step}
            </Text>
          </Row>
        ))}
      </View>

      {ex.commonMistakes?.length ? (
        <>
          <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
            Erros comuns
          </Text>
          {ex.commonMistakes.map((m, i) => (
            <Text key={i} variant="body" color={colors.textMuted}>
              • {m}
            </Text>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
