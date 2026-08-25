import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Text, Card, Button, Row } from '@/components/ui';
import { PaywallGate } from '@/components/PaywallGate';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { getAIService, type MealPlanProposal } from '@/services/AIService';
import { estimateTargets } from '@/domain/nutrition';

/** Nutrition plan generation (§51). Educational, not a medical prescription. */
export default function NutritionPlanScreen() {
  const { colors, spacing } = useTheme();
  const app = useApp();
  const ai = getAIService();
  const [plan, setPlan] = useState<MealPlanProposal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const targets = estimateTargets(app.onboarding.data);

  const generate = async () => {
    setError(undefined);
    setLoading(true);
    try {
      setPlan(await ai.generateMealPlan({ kcal: targets.kcal, meals: app.configuredSlots(), goal: app.onboarding.data.nutritionGoal }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Plano alimentar</Text>
      <PaywallGate capability="nutrition_ai" title="Planejamento alimentar">
        {plan ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="heading">{plan.summary}</Text>
            {plan.meals.map((m) => (
              <View key={m.slot}>
                <Text variant="label">{m.slot.toUpperCase()}</Text>
                {m.items.map((it, i) => (
                  <Row key={i} style={{ justifyContent: 'space-between' }}>
                    <Text variant="body" color={colors.textMuted}>{it.name} — {it.quantity}</Text>
                    <Text variant="body" color={colors.textMuted}>{it.kcal} kcal</Text>
                  </Row>
                ))}
              </View>
            ))}
            <Text variant="caption">{plan.disclaimer}</Text>
            <Button title="Gerar novamente" variant="secondary" size="md" onPress={generate} />
          </Card>
        ) : (
          <Card style={{ gap: spacing.md }}>
            <Text variant="body" color={colors.textMuted}>Meta estimada: {targets.kcal} kcal · P{targets.protein} C{targets.carb} G{targets.fat}</Text>
            <Button title="Gerar plano alimentar" loading={loading} onPress={generate} />
            {error ? <Text variant="caption" color={colors.warning}>{error}</Text> : null}
          </Card>
        )}
      </PaywallGate>
    </Screen>
  );
}
