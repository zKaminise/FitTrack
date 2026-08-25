import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, Badge, EmptyState } from '@/components/ui';
import { DateWeekSelector } from '@/components/DateWeekSelector';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore, exerciseName } from '@/data/store';
import { todayISO, addDays, type ISODate } from '@/domain/scheduling/dateUtils';
import { t } from '@/i18n';

/**
 * Treinos home (§13, §77). Answers "o que eu treino hoje?" immediately.
 */
export default function WorkoutsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const today = todayISO();
  const [selected, setSelected] = useState<ISODate>(today);
  const strings = t();

  const plan = store.planForDay(selected);
  const template = plan.templateIds[0] ? store.getTemplate(plan.templateIds[0]) : undefined;

  // Status markers for the week strip (§76).
  const markers = useMemo(() => {
    const range = store.planForRange(addDays(today, -28), 56);
    const out: Record<string, 'done' | 'planned' | 'rest' | 'missed'> = {};
    for (const p of range) {
      const done = store.sessions.some((s) => s.date === p.date && s.status === 'completed');
      if (done) out[p.date] = 'done';
      else if (p.isRest) out[p.date] = 'rest';
      else if (p.date < today) out[p.date] = 'missed';
      else out[p.date] = 'planned';
    }
    return out;
  }, [store, today]);

  const estMinutes = template ? Math.max(20, template.exercises.length * 10) : 0;

  // Find next non-rest day for the rest-day card.
  const nextWorkout = useMemo(() => {
    for (let i = 1; i <= 14; i++) {
      const d = addDays(selected, i);
      const p = store.planForDay(d);
      if (!p.isRest && p.templateIds[0]) {
        return { date: d, template: store.getTemplate(p.templateIds[0]) };
      }
    }
    return null;
  }, [store, selected]);

  const lastSession = store.sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];

  return (
    <Screen scroll>
      <Row style={{ justifyContent: 'space-between', marginBottom: spacing.md, alignItems: 'center' }}>
        <Text variant="title">{strings.tabs.workouts}</Text>
        <Badge label={`🔥 ${store.streak()}`} color={colors.accent} bg={colors.accentSoft} />
      </Row>

      <DateWeekSelector selected={selected} onSelect={setSelected} markers={markers} />

      <View style={{ height: spacing.lg }} />

      {template ? (
        <Card style={{ gap: spacing.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="label" color={colors.accent}>
              {selected === today ? strings.today.title.toUpperCase() : selected}
            </Text>
            {plan.periodization ? <Badge label={plan.periodization.week.name} bg={colors.accentSoft} color={colors.accent} /> : null}
          </Row>

          <View>
            <Text variant="title">
              {template.name} — {template.label}
            </Text>
            <Row gap={spacing.md} style={{ marginTop: spacing.xs }}>
              <Text variant="body" color={colors.textMuted}>
                {strings.today.exercisesCount(template.exercises.length)}
              </Text>
              <Text variant="body" color={colors.textMuted}>
                · {strings.today.estimate(estMinutes)}
              </Text>
            </Row>
          </View>

          {/* Exercise preview */}
          <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
            {template.exercises.slice(0, 4).map((te) => (
              <Text key={te.id} variant="body" color={colors.textMuted}>
                • {exerciseName(te.exerciseId)}
              </Text>
            ))}
            {template.exercises.length > 4 ? (
              <Text variant="caption">+{template.exercises.length - 4} exercícios</Text>
            ) : null}
          </View>

          <Button
            title={strings.today.start}
            onPress={() => router.push(`/session?templateId=${template.id}&date=${selected}`)}
          />
          <Button
            title="Ver histórico"
            variant="ghost"
            size="md"
            onPress={() => router.push(`/history/${template.id}`)}
          />
        </Card>
      ) : store.schedule ? (
        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color={colors.accent}>
            {strings.today.rest.toUpperCase()}
          </Text>
          <Text variant="title">💤 {strings.today.rest}</Text>
          {nextWorkout?.template ? (
            <Text variant="body" color={colors.textMuted}>
              {strings.today.nextWorkout}: {nextWorkout.template.name} — {nextWorkout.template.label}
            </Text>
          ) : null}
        </Card>
      ) : (
        <EmptyState
          icon="🏋️"
          title={strings.today.noProgram}
          hint={strings.today.noProgramHint}
          action={<Button title={strings.today.createWorkout} onPress={() => {}} />}
        />
      )}

      {/* Last workout */}
      {lastSession ? (
        <Card style={{ marginTop: spacing.lg }}>
          <Text variant="label">{strings.today.lastWorkout.toUpperCase()}</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: spacing.xs }}>
            <Text variant="heading">{lastSession.templateName}</Text>
            <Text variant="body" color={colors.textMuted}>
              {lastSession.date}
            </Text>
          </Row>
        </Card>
      ) : null}

      {/* My workouts */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.sm }}>
        <Text variant="heading">Meus treinos</Text>
        <Pressable onPress={() => router.push('/workout/new')} hitSlop={8}>
          <Text variant="body" color={colors.accent} weight="600">+ Criar</Text>
        </Pressable>
      </Row>
      {store.templates.length === 0 ? (
        <EmptyState icon="🏋️" title={strings.today.noProgram} hint={strings.today.noProgramHint} action={<Button title={strings.today.createWorkout} onPress={() => router.push('/workout/new')} />} />
      ) : (
        store.templates.map((tpl) => (
          <Pressable key={tpl.id} onPress={() => router.push(`/workout/${tpl.id}`)}>
            <Card style={{ marginBottom: spacing.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <Text variant="heading">{tpl.name}</Text>
                  <Text variant="caption">{tpl.label ?? ''} · {tpl.exercises.length} exercícios</Text>
                </View>
                <Text variant="body" color={colors.textFaint}>›</Text>
              </Row>
            </Card>
          </Pressable>
        ))
      )}

      <Row gap={spacing.md} style={{ marginTop: spacing.md }}>
        <Button title="Programação" variant="secondary" size="md" style={{ flex: 1 }} onPress={() => router.push('/program/schedule')} />
        <Button title="Periodização" variant="secondary" size="md" style={{ flex: 1 }} onPress={() => router.push('/program/periodization')} />
      </Row>
    </Screen>
  );
}
