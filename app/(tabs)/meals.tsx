import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Button } from '@/components/ui';
import { DateWeekSelector } from '@/components/DateWeekSelector';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { estimateTargets } from '@/domain/nutrition';
import { todayISO, type ISODate } from '@/domain/scheduling/dateUtils';
import { t } from '@/i18n';

const SLOT_META: Record<string, { icon: string; label: string }> = {
  breakfast: { icon: '☕', label: 'Café da manhã' },
  morning_snack: { icon: '🍎', label: 'Lanche da manhã' },
  lunch: { icon: '🍴', label: 'Almoço' },
  snack: { icon: '🥣', label: 'Lanche da tarde' },
  dinner: { icon: '🌙', label: 'Jantar' },
  supper: { icon: '🌛', label: 'Ceia' },
};

/** Refeições (§48–49). Real macros from logged entries; configured slots only. */
export default function MealsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const strings = t();
  const [selected, setSelected] = useState<ISODate>(todayISO());

  const targets = estimateTargets(app.onboarding.data);
  const macros = app.macrosForDate(selected);
  const meals = app.mealsForDate(selected);
  const slots = app.configuredSlots();

  return (
    <Screen scroll>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
        <Text variant="title">{strings.tabs.meals}</Text>
        <Pressable onPress={() => router.push('/body/weight')} hitSlop={8}>
          <Text variant="body" color={colors.accent} weight="600">⚖ Peso</Text>
        </Pressable>
      </Row>
      <DateWeekSelector selected={selected} onSelect={setSelected} />

      <View style={{ height: spacing.lg }} />

      <Card style={{ gap: spacing.lg }}>
        <View>
          <Text variant="label">{strings.meals.calories.toUpperCase()}</Text>
          <Row style={{ alignItems: 'flex-end', gap: spacing.sm }}>
            <Text variant="display">{macros.kcal.toLocaleString('pt-BR')}</Text>
            <Text variant="body" color={colors.textMuted} style={{ marginBottom: 10 }}>/ {targets.kcal.toLocaleString('pt-BR')} kcal</Text>
          </Row>
        </View>
        <MacroBar label={strings.meals.protein} value={macros.protein} goal={targets.protein} color={colors.info} />
        <MacroBar label={strings.meals.carbs} value={macros.carb} goal={targets.carb} color={colors.warning} />
        <MacroBar label={strings.meals.fat} value={macros.fat} goal={targets.fat} color={colors.success} />
        <Text variant="caption">{t().disclaimer}</Text>
      </Card>

      <View style={{ height: spacing.lg }} />

      {slots.map((slot) => {
        const meta = SLOT_META[slot] ?? { icon: '🍽', label: slot };
        const meal = meals[slot];
        const entries = meal?.entries ?? [];
        const kcal = entries.reduce((a, e) => a + e.kcal, 0);
        return (
          <Card key={slot} style={{ marginBottom: spacing.md, gap: spacing.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row gap={spacing.md}>
                <Text variant="title">{meta.icon}</Text>
                <View>
                  <Text variant="heading">{meta.label}</Text>
                  <Text variant="caption">{entries.length ? `${kcal} kcal` : 'Nenhum alimento'}</Text>
                </View>
              </Row>
              <Button title="+" variant="secondary" size="md" style={{ width: 48 }} onPress={() => router.push(`/meals/add?date=${selected}&slot=${slot}`)} />
            </Row>
            {entries.map((e) => (
              <Row key={e.id} style={{ justifyContent: 'space-between' }}>
                <Text variant="body" color={colors.textMuted}>{e.name} ×{e.quantity}</Text>
                <Pressable onPress={() => meal && app.removeMealEntry(meal.id, e.id)} hitSlop={8}>
                  <Text variant="body" color={colors.danger}>{e.kcal} kcal ✕</Text>
                </Pressable>
              </Row>
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}

function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const { colors, spacing, radius } = useTheme();
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <View style={{ gap: spacing.xs }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="label">{label}</Text>
        <Text variant="body" color={colors.textMuted}>{value} / {goal} g</Text>
      </Row>
      <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}>
        <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: radius.pill, backgroundColor: color }} />
      </View>
    </View>
  );
}
