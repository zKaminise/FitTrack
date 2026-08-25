import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, Badge, EmptyState } from '@/components/ui';
import { TextField, Stepper } from '@/components/forms';
import { ExercisePicker } from '@/components/ExercisePicker';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore, exerciseName } from '@/data/store';
import { getExercise } from '@/data/exerciseRegistry';
import type { TargetSet, TemplateExercise } from '@/domain/workout/types';

/** Template editor (§25–26): rename, add/remove/reorder exercises, configure
 *  sets/reps/rest, supersets, permanent substitution, notes. Persists to store. */
export default function WorkoutEditorScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tpl = store.getTemplate(id);

  const [pickerFor, setPickerFor] = useState<'add' | { teId: string } | null>(null);
  const [configTe, setConfigTe] = useState<TemplateExercise | null>(null);
  const [menuTe, setMenuTe] = useState<TemplateExercise | null>(null);

  if (!tpl) {
    return <Screen><EmptyState title="Treino não encontrado" /></Screen>;
  }

  const exercises = [...tpl.exercises].sort((a, b) => a.order - b.order);

  return (
    <Screen scroll>
      <TextField label="Nome" value={tpl.name} onChangeText={(v) => store.updateTemplateMeta(tpl.id, { name: v })} />
      <View style={{ height: spacing.md }} />
      <TextField label="Descrição" value={tpl.label ?? ''} placeholder="Ex.: Peito + Tríceps" onChangeText={(v) => store.updateTemplateMeta(tpl.id, { label: v })} />

      <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Exercícios ({exercises.length})
      </Text>

      {exercises.length === 0 ? (
        <EmptyState icon="➕" title="Nenhum exercício" hint="Adicione exercícios ao seu treino." />
      ) : (
        exercises.map((te) => (
          <Card key={te.id} style={{ marginBottom: spacing.sm, gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text variant="heading">{exerciseName(te.exerciseId)}</Text>
                <Text variant="caption">{summarize(te.targetSets)}</Text>
              </View>
              <Pressable onPress={() => setMenuTe(te)} hitSlop={10}>
                <Text variant="heading" color={colors.textMuted}>⋮</Text>
              </Pressable>
            </Row>
            {te.supersetGroup ? <Badge label="Superset" color={colors.accent} bg={colors.accentSoft} /> : null}
            {te.notes ? <Text variant="caption">📝 {te.notes}</Text> : null}
          </Card>
        ))
      )}

      <Button title="+ Adicionar exercício" variant="secondary" onPress={() => setPickerFor('add')} style={{ marginTop: spacing.md }} />
      <Button title="Excluir treino" variant="ghost" size="md" onPress={() => { store.deleteTemplate(tpl.id); router.back(); }} style={{ marginTop: spacing.lg }} />

      {/* Add / substitute exercise picker */}
      <Modal visible={!!pickerFor} animationType="slide" onRequestClose={() => setPickerFor(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: spacing.md }}>
            <Text variant="title">{pickerFor === 'add' ? 'Adicionar exercício' : 'Substituir permanentemente'}</Text>
            <Pressable onPress={() => setPickerFor(null)} hitSlop={12}><Text variant="heading" color={colors.textMuted}>✕</Text></Pressable>
          </Row>
          <ExercisePicker
            suggestedIds={typeof pickerFor === 'object' && pickerFor ? getExercise(exercises.find((e) => e.id === pickerFor.teId)?.exerciseId ?? '')?.substitutes : undefined}
            onPick={(ex) => {
              if (pickerFor === 'add') store.addTemplateExercise(tpl.id, ex.id);
              else if (pickerFor && typeof pickerFor === 'object') store.substitutePermanent(tpl.id, pickerFor.teId, ex.id);
              setPickerFor(null);
            }}
          />
        </SafeAreaView>
      </Modal>

      {/* Context menu */}
      <Modal transparent visible={!!menuTe} animationType="fade" onRequestClose={() => setMenuTe(null)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }} onPress={() => setMenuTe(null)}>
          <View style={{ backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: spacing.sm }}>
            <MenuRow label="⚙ Configurar séries" onPress={() => { setConfigTe(menuTe); setMenuTe(null); }} />
            <MenuRow label="↔ Substituir permanentemente" onPress={() => { const te = menuTe!; setMenuTe(null); setPickerFor({ teId: te.id }); }} />
            <MenuRow label="↑ Mover para cima" onPress={() => { store.reorderTemplateExercise(tpl.id, menuTe!.id, -1); setMenuTe(null); }} />
            <MenuRow label="↓ Mover para baixo" onPress={() => { store.reorderTemplateExercise(tpl.id, menuTe!.id, 1); setMenuTe(null); }} />
            <MenuRow label={menuTe?.supersetGroup ? '✂ Desfazer superset' : '⛓ Criar superset com o próximo'} onPress={() => { toggleSuperset(store, tpl.id, exercises, menuTe!); setMenuTe(null); }} />
            <MenuRow label="🗑 Excluir" danger onPress={() => { store.removeTemplateExercise(tpl.id, menuTe!.id); setMenuTe(null); }} />
            <MenuRow label="Cancelar" muted onPress={() => setMenuTe(null)} />
          </View>
        </Pressable>
      </Modal>

      {/* Set config */}
      <Modal transparent visible={!!configTe} animationType="fade" onRequestClose={() => setConfigTe(null)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }} onPress={() => setConfigTe(null)}>
          <Pressable style={{ backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: spacing.lg }}>
            {configTe ? <SetConfig te={configTe} onApply={(sets, notes) => { store.updateTemplateExercise(tpl.id, configTe.id, { targetSets: sets, notes }); setConfigTe(null); }} /> : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function summarize(sets: TargetSet[]): string {
  if (!sets.length) return 'Sem séries configuradas';
  const s = sets[0]!;
  const range = s.repRangeMin && s.repRangeMax ? `${s.repRangeMin}-${s.repRangeMax} reps` : 'reps livres';
  const rest = s.restSeconds ? ` · ${s.restSeconds}s descanso` : '';
  return `${sets.length} séries · ${range}${rest}`;
}

function toggleSuperset(store: ReturnType<typeof useStore>, tplId: string, list: TemplateExercise[], te: TemplateExercise) {
  if (te.supersetGroup) {
    store.setSuperset(tplId, [te.id], null);
    return;
  }
  const idx = list.findIndex((e) => e.id === te.id);
  const next = list[idx + 1];
  if (next) store.setSuperset(tplId, [te.id, next.id], `ss_${te.id}`);
}

function SetConfig({ te, onApply }: { te: TemplateExercise; onApply: (sets: TargetSet[], notes?: string) => void }) {
  const { spacing } = useTheme();
  const first = te.targetSets[0];
  const [count, setCount] = useState(te.targetSets.length || 3);
  const [min, setMin] = useState(first?.repRangeMin ?? 8);
  const [max, setMax] = useState(first?.repRangeMax ?? 12);
  const [rest, setRest] = useState(first?.restSeconds ?? 90);
  const [notes, setNotes] = useState(te.notes ?? '');

  const apply = () => {
    const sets: TargetSet[] = Array.from({ length: count }, () => ({ type: 'working', repRangeMin: min, repRangeMax: max, restSeconds: rest }));
    onApply(sets, notes || undefined);
  };

  return (
    <>
      <Text variant="title">{exerciseName(te.exerciseId)}</Text>
      <ConfigRow label="Séries"><Stepper value={count} min={1} max={10} onChange={setCount} /></ConfigRow>
      <ConfigRow label="Reps mín."><Stepper value={min} min={1} max={30} onChange={setMin} /></ConfigRow>
      <ConfigRow label="Reps máx."><Stepper value={max} min={1} max={40} onChange={setMax} /></ConfigRow>
      <ConfigRow label="Descanso (s)"><Stepper value={rest} min={0} max={300} step={15} onChange={setRest} /></ConfigRow>
      <TextField label="Observação" value={notes} onChangeText={setNotes} placeholder="Ex.: cadência controlada" />
      <Button title="Salvar" onPress={apply} />
    </>
  );
}

function ConfigRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text variant="body">{label}</Text>
      {children}
    </Row>
  );
}

function MenuRow({ label, onPress, danger, muted }: { label: string; onPress: () => void; danger?: boolean; muted?: boolean }) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ paddingVertical: spacing.md, opacity: pressed ? 0.6 : 1 })}>
      <Text variant="heading" color={danger ? colors.danger : muted ? colors.textMuted : colors.text}>{label}</Text>
    </Pressable>
  );
}
