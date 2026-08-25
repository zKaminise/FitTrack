import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, Badge } from '@/components/ui';
import { Toggle } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';
import type { CycleElement, FixedDaysSchedule, RotatingCycleSchedule, Schedule } from '@/domain/scheduling/types';
import { todayISO } from '@/domain/scheduling/dateUtils';
import { t } from '@/i18n';

/** Schedule editor (§14–16): fixed weekdays or rotating cycle + missed behavior. */
export default function ScheduleScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const strings = t();
  const current = store.schedule;

  const [kind, setKind] = useState<'fixed' | 'rotating'>(current?.kind ?? 'rotating');

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Programação</Text>
      <Text variant="body" color={colors.textMuted} style={{ marginBottom: spacing.lg }}>
        Como você quer organizar seus treinos?
      </Text>

      <Row gap={spacing.sm} style={{ marginBottom: spacing.lg }}>
        <SegmentBtn label="Dias fixos" active={kind === 'fixed'} onPress={() => setKind('fixed')} />
        <SegmentBtn label="Ciclo rotativo" active={kind === 'rotating'} onPress={() => setKind('rotating')} />
      </Row>

      {kind === 'fixed' ? (
        <FixedEditor
          initial={current?.kind === 'fixed' ? current : undefined}
          onSave={(s) => { store.setSchedule(s); router.back(); }}
        />
      ) : (
        <RotatingEditor
          initial={current?.kind === 'rotating' ? current : undefined}
          missedDefault={store.settings.missedBehavior}
          onSave={(s) => { store.setSchedule(s); router.back(); }}
        />
      )}
    </Screen>
  );
}

function SegmentBtn({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: active ? colors.accentSoft : colors.surface, borderWidth: 1, borderColor: active ? colors.accent : colors.border }}>
      <Text variant="body" color={active ? colors.accent : colors.text} weight={active ? '600' : '400'}>{label}</Text>
    </Pressable>
  );
}

function FixedEditor({ initial, onSave }: { initial?: FixedDaysSchedule; onSave: (s: FixedDaysSchedule) => void }) {
  const { colors, spacing } = useTheme();
  const store = useStore();
  const strings = t();
  const [byWeekday, setByWeekday] = useState<Record<number, string[]>>(() => initial?.byWeekday ?? {});

  const toggle = (wd: number, tplId: string) => {
    setByWeekday((prev) => {
      const cur = prev[wd] ?? [];
      const next = cur.includes(tplId) ? cur.filter((x) => x !== tplId) : [...cur, tplId];
      return { ...prev, [wd]: next };
    });
  };

  return (
    <View style={{ gap: spacing.md }}>
      {[0, 1, 2, 3, 4, 5, 6].map((wd) => (
        <Card key={wd} style={{ gap: spacing.sm }}>
          <Text variant="label">{strings.weekday.short[wd]}</Text>
          <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
            {store.templates.map((tpl) => {
              const on = (byWeekday[wd] ?? []).includes(tpl.id);
              return (
                <Pressable key={tpl.id} onPress={() => toggle(wd, tpl.id)} style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 10, backgroundColor: on ? colors.accentSoft : colors.surfaceAlt, borderWidth: 1, borderColor: on ? colors.accent : colors.border }}>
                  <Text variant="body" color={on ? colors.accent : colors.text}>{tpl.name}</Text>
                </Pressable>
              );
            })}
          </Row>
          {(byWeekday[wd] ?? []).length === 0 ? <Text variant="caption">Descanso</Text> : null}
        </Card>
      ))}
      <Button title="Salvar programação" onPress={() => onSave({ kind: 'fixed', byWeekday })} />
    </View>
  );
}

function RotatingEditor({ initial, missedDefault, onSave }: { initial?: RotatingCycleSchedule; missedDefault: RotatingCycleSchedule['missedBehavior']; onSave: (s: RotatingCycleSchedule) => void }) {
  const { colors, spacing } = useTheme();
  const store = useStore();
  const [seq, setSeq] = useState<CycleElement[]>(() => initial?.sequence ?? [{ kind: 'rest' }]);
  const [shift, setShift] = useState((initial?.missedBehavior ?? missedDefault) === 'shift_cycle');

  const addWorkout = (templateId: string) => setSeq((s) => [...s, { kind: 'workout', templateId }]);
  const addRest = () => setSeq((s) => [...s, { kind: 'rest' }]);
  const remove = (i: number) => setSeq((s) => s.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => setSeq((s) => {
    const j = i + dir;
    if (j < 0 || j >= s.length) return s;
    const copy = [...s];
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    return copy;
  });

  return (
    <View style={{ gap: spacing.md }}>
      <Text variant="body" color={colors.textMuted}>
        Monte a sequência do ciclo. Ele avança um passo por dia e não reinicia na virada da semana.
      </Text>

      {seq.map((el, i) => (
        <Card key={i} style={{ gap: 0 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={spacing.sm}>
              <Text variant="heading" color={colors.textFaint}>{i + 1}.</Text>
              <Text variant="heading">{el.kind === 'rest' ? '💤 Descanso' : store.getTemplate(el.templateId)?.name ?? el.templateId}</Text>
            </Row>
            <Row gap={spacing.md}>
              <Pressable onPress={() => move(i, -1)} hitSlop={8}><Text variant="heading" color={colors.textMuted}>↑</Text></Pressable>
              <Pressable onPress={() => move(i, 1)} hitSlop={8}><Text variant="heading" color={colors.textMuted}>↓</Text></Pressable>
              <Pressable onPress={() => remove(i)} hitSlop={8}><Text variant="heading" color={colors.danger}>✕</Text></Pressable>
            </Row>
          </Row>
        </Card>
      ))}

      <Text variant="label" style={{ marginTop: spacing.sm }}>Adicionar ao ciclo</Text>
      <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
        {store.templates.map((tpl) => (
          <Pressable key={tpl.id} onPress={() => addWorkout(tpl.id)} style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 10, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }}>
            <Text variant="body">+ {tpl.name}</Text>
          </Pressable>
        ))}
        <Pressable onPress={addRest} style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 10, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }}>
          <Text variant="body">+ Descanso</Text>
        </Pressable>
      </Row>

      <Card style={{ marginTop: spacing.md }}>
        <Toggle label="Deslocar ciclo em treino perdido" value={shift} onValueChange={setShift} />
        <Text variant="caption">
          {shift ? 'Se você perder um treino, ele fica pendente e o ciclo desloca.' : 'Se você perder um treino, ele é marcado como perdido e o ciclo segue o calendário.'}
        </Text>
      </Card>

      <Button
        title="Salvar ciclo"
        onPress={() => onSave({ kind: 'rotating', sequence: seq, startDate: initial?.startDate ?? todayISO(), missedBehavior: shift ? 'shift_cycle' : 'keep_calendar' })}
      />
    </View>
  );
}
