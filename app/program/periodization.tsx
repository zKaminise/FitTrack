import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, EmptyState } from '@/components/ui';
import { TextField, Stepper, Toggle } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';
import type { PeriodizationProgram, PeriodizationWeek } from '@/domain/scheduling/types';
import { todayISO } from '@/domain/scheduling/dateUtils';
import { makeId } from '@/data/ids';

/** Configurable periodization model (§17) — a reference layer, not a prescription. */
const DEFAULT_WEEKS: PeriodizationWeek[] = [
  { name: 'Adaptação', repRangeMin: 12, repRangeMax: 15, intensityPct: 85, rir: 3, sets: 3 },
  { name: 'Moderada', repRangeMin: 10, repRangeMax: 12, intensityPct: 95, rir: 2, sets: 4 },
  { name: 'Pesada', repRangeMin: 6, repRangeMax: 8, intensityPct: 100, rir: 1, sets: 4 },
  { name: 'Intensificação', repRangeMin: 4, repRangeMax: 6, intensityPct: 110, rir: 0, sets: 5 },
];

export default function PeriodizationScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const existing = store.periodization;

  const [program, setProgram] = useState<PeriodizationProgram | null>(existing);

  if (!program) {
    return (
      <Screen scroll>
        <EmptyState
          icon="📅"
          title="Sem periodização"
          hint="Crie uma periodização por semanas para ondular repetições e intensidade. Ela funciona sobre qualquer programação."
          action={<Button title="Criar periodização" onPress={() => setProgram({ id: makeId('per'), name: 'Ondulatória 4 semanas', startDate: todayISO(), weeks: DEFAULT_WEEKS, once: false })} />}
        />
      </Screen>
    );
  }

  const updateWeek = (i: number, patch: Partial<PeriodizationWeek>) =>
    setProgram((p) => (p ? { ...p, weeks: p.weeks.map((w, idx) => (idx === i ? { ...w, ...patch } : w)) } : p));
  const addWeek = () => setProgram((p) => (p ? { ...p, weeks: [...p.weeks, { name: `Semana ${p.weeks.length + 1}`, repRangeMin: 8, repRangeMax: 12, intensityPct: 100, sets: 3 }] } : p));
  const removeWeek = (i: number) => setProgram((p) => (p ? { ...p, weeks: p.weeks.filter((_, idx) => idx !== i) } : p));

  return (
    <Screen scroll>
      <TextField label="Nome" value={program.name} onChangeText={(v) => setProgram({ ...program, name: v })} />
      <Text variant="caption" style={{ marginTop: spacing.sm }}>
        As porcentagens são referência em relação à sua carga-base, não uma prescrição automática.
      </Text>

      <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Semanas ({program.weeks.length})
      </Text>

      {program.weeks.map((w, i) => (
        <Card key={i} style={{ marginBottom: spacing.md, gap: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="label">SEMANA {i + 1}</Text>
            <Pressable onPress={() => removeWeek(i)} hitSlop={8}><Text color={colors.danger}>Remover</Text></Pressable>
          </Row>
          <TextField label="Nome" value={w.name} onChangeText={(v) => updateWeek(i, { name: v })} />
          <Row style={{ justifyContent: 'space-between' }}><Text variant="body">Reps mín.</Text><Stepper value={w.repRangeMin ?? 8} min={1} max={30} onChange={(n) => updateWeek(i, { repRangeMin: n })} /></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text variant="body">Reps máx.</Text><Stepper value={w.repRangeMax ?? 12} min={1} max={40} onChange={(n) => updateWeek(i, { repRangeMax: n })} /></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text variant="body">Intensidade (%)</Text><Stepper value={w.intensityPct ?? 100} min={50} max={130} step={5} onChange={(n) => updateWeek(i, { intensityPct: n })} /></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text variant="body">Séries</Text><Stepper value={w.sets ?? 3} min={1} max={8} onChange={(n) => updateWeek(i, { sets: n })} /></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text variant="body">RIR</Text><Stepper value={w.rir ?? 2} min={0} max={5} onChange={(n) => updateWeek(i, { rir: n })} /></Row>
        </Card>
      ))}

      <Button title="+ Adicionar semana" variant="secondary" size="md" onPress={addWeek} />

      <Card style={{ marginTop: spacing.lg }}>
        <Toggle label="Encerrar após a última semana (não repetir)" value={!!program.once} onValueChange={(v) => setProgram({ ...program, once: v })} />
      </Card>

      <Button title="Salvar periodização" style={{ marginTop: spacing.lg }} onPress={() => { store.setPeriodization(program); router.back(); }} />
      <Button title="Remover periodização" variant="ghost" size="md" onPress={() => { store.setPeriodization(null); router.back(); }} />
    </Screen>
  );
}
