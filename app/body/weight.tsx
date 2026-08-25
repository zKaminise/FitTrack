import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Text, Card, Button, Row } from '@/components/ui';
import { TextField } from '@/components/forms';
import { LineTrend } from '@/components/charts';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';

/** Body weight tracking (§52). Private data. */
export default function WeightScreen() {
  const { colors, spacing } = useTheme();
  const store = useStore();
  const [value, setValue] = useState('');

  const logs = [...store.bodyWeightLogs].sort((a, b) => (a.date < b.date ? -1 : 1));
  const latest = logs[logs.length - 1];
  const prev = logs[logs.length - 2];
  const diff = latest && prev ? latest.weightKg - prev.weightKg : 0;

  const save = () => {
    const n = Number(value.replace(',', '.'));
    if (!Number.isNaN(n) && n > 0) {
      store.addBodyWeight(n);
      setValue('');
    }
  };

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.lg }}>Peso corporal</Text>

      <Card style={{ gap: spacing.sm }}>
        <Text variant="label">ATUAL</Text>
        <Row style={{ alignItems: 'flex-end', gap: spacing.md }}>
          <Text variant="display">{latest ? latest.weightKg.toFixed(1) : '—'}</Text>
          <Text variant="heading" color={colors.textMuted} style={{ marginBottom: 8 }}>kg</Text>
          {prev ? (
            <Text variant="body" color={diff <= 0 ? colors.success : colors.warning} style={{ marginBottom: 10 }}>
              {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
            </Text>
          ) : null}
        </Row>
      </Card>

      <Row gap={spacing.md} style={{ marginTop: spacing.lg, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <TextField label="Registrar novo peso (kg)" value={value} onChangeText={setValue} keyboardType="numeric" placeholder="88.5" />
        </View>
        <Button title="Salvar" onPress={save} size="md" />
      </Row>

      {logs.length >= 2 ? (
        <Card style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text variant="label">EVOLUÇÃO</Text>
          <LineTrend data={logs.map((l) => ({ label: l.date, value: l.weightKg }))} color={colors.info} />
        </Card>
      ) : null}

      <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>Histórico</Text>
      {logs.slice().reverse().map((l) => (
        <Row key={l.id} style={{ justifyContent: 'space-between', paddingVertical: spacing.sm }}>
          <Text variant="body" color={colors.textMuted}>{l.date}</Text>
          <Text variant="body">{l.weightKg.toFixed(1)} kg</Text>
        </Row>
      ))}
    </Screen>
  );
}
