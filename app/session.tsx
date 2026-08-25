import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
 Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Text, Row, Button, Card, Badge } from '@/components/ui';
import { RestTimer } from '@/components/RestTimer';
import { ExercisePicker } from '@/components/ExercisePicker';
import { useStore, exerciseName, sessionVolume } from '@/data/store';
import { EXERCISE_BY_ID } from '@/data/exercises';
import { analyseProgression } from '@/domain/progression/progression';
import type { PerformedSet, WorkoutSession } from '@/domain/workout/types';
import { todayISO } from '@/domain/scheduling/dateUtils';
import { t } from '@/i18n';

export default function SessionScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const strings = t();
  const params = useLocalSearchParams<{ templateId?: string; date?: string }>();
  const date = params.date ?? todayISO();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [rest, setRest] = useState<number | null>(null);
  const [subOpen, setSubOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [summary, setSummary] = useState<WorkoutSession | null>(null);
  const startedRef = useRef(false);

  // Start (or resume) a session once.
  useEffect(() => {
    if (startedRef.current || !store.hydrated || !params.templateId) return;
    startedRef.current = true;
    const existing = store.sessions.find(
      (s) => s.status === 'in_progress' && s.templateId === params.templateId && s.date === date,
    );
    // One-time init: resume an in-progress session or start a new one (§66).
     
    setSessionId(existing ? existing.id : store.startSession(params.templateId, date).id);
  }, [store.hydrated, params.templateId, date]);

  const session = store.sessions.find((s) => s.id === sessionId);
  const current = session?.exercises[index];

  const previous = useMemo(
    () => (current ? store.lastPerformance(current.performedExerciseId, date) : null),
    [current, store, date],
  );
  const best = current ? store.bestSet(current.performedExerciseId) : null;

  // Progression suggestion for the current exercise (§33).
  const progression = useMemo(() => {
    if (!current || !session) return null;
    const tpl = store.getTemplate(session.templateId);
    const te = tpl?.exercises.find((e) => e.exerciseId === current.plannedExerciseId);
    return analyseProgression(previous ?? [], te?.targetSets ?? []);
  }, [current, session, previous, store]);

  if (!session || !current) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center' }}>
        <Text center color={colors.textMuted}>
          {strings.common.loading}
        </Text>
      </SafeAreaView>
    );
  }

  const total = session.exercises.length;
  const isLast = index === total - 1;

  const completeSet = (set: PerformedSet, restSeconds?: number) => {
    store.updateSet(session.id, current.id, set.id, {
      completed: !set.completed,
      completedAt: !set.completed ? new Date().toISOString() : undefined,
    });
    if (!set.completed) setRest(restSeconds ?? 90);
  };

  const finish = () => {
    const done = store.finishSession(session.id);
    if (done) setSummary(done);
  };

  const substitutes = EXERCISE_BY_ID[current.performedExerciseId]?.substitutes ?? [];
  const wasSubstituted = current.plannedExerciseId !== current.performedExerciseId;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text variant="heading" color={colors.textMuted}>
            ✕
          </Text>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text variant="heading">{session.templateName}</Text>
          <Text variant="caption">
            Exercício {index + 1} de {total}
          </Text>
        </View>
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={12}>
          <Text variant="heading" color={colors.textMuted}>
            ⋮
          </Text>
        </Pressable>
      </Row>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120, gap: spacing.lg }}>
        {/* Exercise name + substitution note */}
        <View>
          <Text variant="title">{exerciseName(current.performedExerciseId)}</Text>
          {wasSubstituted ? (
            <Badge
              label={`↔ Substituindo: ${exerciseName(current.plannedExerciseId)}`}
              color={colors.warning}
              bg={colors.surfaceAlt}
            />
          ) : null}
        </View>

        {/* Progression suggestion (§33) */}
        {progression && progression.advice !== 'insufficient_data' ? (
          <Card
            style={{
              borderColor:
                progression.advice === 'increase'
                  ? colors.success
                  : progression.advice === 'reduce'
                    ? colors.danger
                    : colors.border,
              gap: 4,
            }}
          >
            <Text variant="label" color={colors.accent}>
              {strings.progression.suggestionTitle.toUpperCase()}
            </Text>
            <Text variant="heading">
              {progression.advice === 'increase'
                ? `⬆ ${strings.progression.increase}`
                : progression.advice === 'reduce'
                  ? `↓ ${strings.progression.reduce}`
                  : `→ ${strings.progression.maintain}`}
            </Text>
            <Text variant="body" color={colors.textMuted}>
              {progression.message}
            </Text>
          </Card>
        ) : null}

        {/* Última vez / melhor série (§30) */}
        {previous?.length || best ? (
          <Row gap={spacing.md}>
            {previous?.length ? (
              <Card style={{ flex: 1, gap: 2 }}>
                <Text variant="label">{strings.session.lastTime.toUpperCase()}</Text>
                {previous.slice(0, 4).map((s, i) => (
                  <Text key={i} variant="body" color={colors.textMuted}>
                    {s.weight ?? '—'} kg × {s.reps ?? '—'}
                  </Text>
                ))}
              </Card>
            ) : null}
            {best ? (
              <Card style={{ flex: 1, gap: 2 }}>
                <Text variant="label">{strings.session.bestSet.toUpperCase()}</Text>
                <Text variant="stat" color={colors.accent}>
                  {best.weight} kg
                </Text>
                <Text variant="body" color={colors.textMuted}>
                  × {best.reps} reps
                </Text>
              </Card>
            ) : null}
          </Row>
        ) : null}

        {/* Sets table (§29) */}
        <Card style={{ gap: spacing.sm }}>
          <Row style={{ paddingHorizontal: spacing.xs }}>
            <Text variant="label" style={{ width: 40 }}>
              {strings.session.set}
            </Text>
            <Text variant="label" style={{ flex: 1 }}>
              {strings.session.previous}
            </Text>
            <Text variant="label" style={{ width: 70, textAlign: 'center' }}>
              {strings.session.weight}
            </Text>
            <Text variant="label" style={{ width: 60, textAlign: 'center' }}>
              {strings.session.reps}
            </Text>
            <Text variant="label" style={{ width: 32 }} />
          </Row>
          {current.sets.map((set, i) => (
            <SetRow
              key={set.id}
              index={i + 1}
              set={set}
              previous={previous?.[i] ?? previous?.[previous.length - 1]}
              onChange={(patch) => store.updateSet(session.id, current.id, set.id, patch)}
              onToggle={() => {
                const tpl = store.getTemplate(session.templateId);
                const te = tpl?.exercises.find((e) => e.exerciseId === current.plannedExerciseId);
                completeSet(set, te?.targetSets[i]?.restSeconds);
              }}
            />
          ))}
          <Button
            title={`+ ${strings.session.addSet}`}
            variant="ghost"
            size="md"
            onPress={() => store.addSet(session.id, current.id)}
          />
        </Card>

        {/* Rest timer (§32) */}
        {rest != null ? <RestTimer seconds={rest} onDismiss={() => setRest(null)} /> : null}
      </ScrollView>

      {/* Bottom bar */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: spacing.lg,
          backgroundColor: colors.background,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <Row gap={spacing.md}>
          {index > 0 ? (
            <Button title="←" variant="secondary" size="md" style={{ width: 64 }} onPress={() => setIndex(index - 1)} />
          ) : null}
          {isLast ? (
            <Button title={strings.session.finish} style={{ flex: 1 }} onPress={finish} />
          ) : (
            <Button
              title={strings.session.nextExercise}
              style={{ flex: 1 }}
              onPress={() => {
                setRest(null);
                setIndex(index + 1);
              }}
            />
          )}
        </Row>
      </View>

      {/* Context menu (§26) */}
      <Modal transparent visible={menuOpen} animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }} onPress={() => setMenuOpen(false)}>
          <View style={{ backgroundColor: colors.surface, padding: spacing.lg, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: spacing.sm }}>
            <MenuItem
              label={`↔ ${strings.session.substituteToday}`}
              onPress={() => {
                setMenuOpen(false);
                setSubOpen(true);
              }}
            />
            <MenuItem
              label={`+ ${strings.session.addSet}`}
              onPress={() => {
                store.addSet(session.id, current.id);
                setMenuOpen(false);
              }}
            />
            <MenuItem label={strings.common.cancel} onPress={() => setMenuOpen(false)} muted />
          </View>
        </Pressable>
      </Modal>

      {/* Substitute only today (§27) */}
      <Modal visible={subOpen} animationType="slide" onRequestClose={() => setSubOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: spacing.md }}>
            <Text variant="title">{strings.session.substituteToday}</Text>
            <Pressable onPress={() => setSubOpen(false)} hitSlop={12}>
              <Text variant="heading" color={colors.textMuted}>✕</Text>
            </Pressable>
          </Row>
          <ExercisePicker
            suggestedIds={substitutes}
            onPick={(ex) => {
              store.substituteToday(session.id, current.id, ex.id, 'Substituição pontual');
              setSubOpen(false);
            }}
          />
        </SafeAreaView>
      </Modal>

      {/* Summary (§40) */}
      <Modal visible={!!summary} animationType="slide" onRequestClose={() => { setSummary(null); router.back(); }}>
        {summary ? <SessionSummary session={summary} onClose={() => { setSummary(null); router.replace('/(tabs)/workouts'); }} /> : null}
      </Modal>
    </SafeAreaView>
  );
}

function SetRow({
  index,
  set,
  previous,
  onChange,
  onToggle,
}: {
  index: number;
  set: PerformedSet;
  previous?: PerformedSet;
  onChange: (patch: Partial<PerformedSet>) => void;
  onToggle: () => void;
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Row style={{ alignItems: 'center' }}>
      <Text variant="heading" style={{ width: 40 }} color={set.completed ? colors.accent : colors.text}>
        {index}
      </Text>
      <Text variant="body" color={colors.textFaint} style={{ flex: 1 }}>
        {previous ? `${previous.weight ?? '—'}kg × ${previous.reps ?? '—'}` : '—'}
      </Text>
      <NumField
        value={set.weight}
        placeholder={previous?.weight != null ? String(previous.weight) : '0'}
        onChange={(n) => onChange({ weight: n })}
        width={70}
      />
      <NumField
        value={set.reps}
        placeholder={previous?.reps != null ? String(previous.reps) : '0'}
        onChange={(n) => onChange({ reps: n })}
        width={60}
      />
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: set.completed ? colors.accent : 'transparent',
          borderWidth: set.completed ? 0 : 1.5,
          borderColor: colors.borderStrong,
        }}
      >
        <Text color={set.completed ? colors.onAccent : colors.textFaint} weight="700">
          ✓
        </Text>
      </Pressable>
    </Row>
  );
}

function NumField({
  value,
  placeholder,
  onChange,
  width,
}: {
  value?: number;
  placeholder: string;
  onChange: (n: number | undefined) => void;
  width: number;
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <TextInput
      keyboardType={Platform.OS === 'ios' ? 'decimal-pad' : 'numeric'}
      value={value != null ? String(value) : ''}
      placeholder={placeholder}
      placeholderTextColor={colors.textFaint}
      onChangeText={(text) => {
        const norm = text.replace(',', '.');
        const n = norm === '' ? undefined : Number(norm);
        onChange(Number.isNaN(n as number) ? undefined : n);
      }}
      style={{
        width,
        marginHorizontal: 2,
        textAlign: 'center',
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.sm,
        paddingVertical: spacing.sm,
        color: colors.text,
        fontSize: 17,
        fontWeight: '700',
      }}
    />
  );
}

function MenuItem({ label, onPress, muted }: { label: string; onPress: () => void; muted?: boolean }) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ paddingVertical: spacing.md, opacity: pressed ? 0.6 : 1 })}>
      <Text variant="heading" color={muted ? colors.textMuted : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}

function SessionSummary({ session, onClose }: { session: WorkoutSession; onClose: () => void }) {
  const { colors, spacing } = useTheme();
  const strings = t();
  const store = useStore();
  const [feeling, setFeeling] = useState<WorkoutSession['feeling']>();

  const allSets = session.exercises.flatMap((e) => e.sets);
  const volume = sessionVolume(allSets);
  const completedSets = allSets.filter((s) => s.completed).length;
  const mins = session.finishedAt
    ? Math.max(1, Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60000))
    : 0;

  const save = () => {
    store.finishSession(session.id, { feeling });
    onClose();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
      <ScrollView contentContainerStyle={{ gap: spacing.lg }}>
        <Text variant="display">🎉</Text>
        <Text variant="title">{strings.session.completed}</Text>
        <Card>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.md }}>
            <Stat label={strings.session.duration} value={`${mins} min`} />
            <Stat label="Exercícios" value={String(session.exercises.length)} />
            <Stat label="Séries" value={String(completedSets)} />
            <Stat label={strings.session.volume} value={`${volume.toLocaleString('pt-BR')} kg`} />
          </Row>
        </Card>

        <View style={{ gap: spacing.sm }}>
          <Text variant="heading">{strings.session.howWas}</Text>
          <Row gap={spacing.sm}>
            {(['hard', 'normal', 'great'] as const).map((f) => (
              <Pressable
                key={f}
                onPress={() => setFeeling(f)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: spacing.lg,
                  borderRadius: 14,
                  backgroundColor: feeling === f ? colors.accentSoft : colors.surface,
                  borderWidth: 1,
                  borderColor: feeling === f ? colors.accent : colors.border,
                }}
              >
                <Text variant="title">{f === 'hard' ? '😫' : f === 'normal' ? '😐' : '💪'}</Text>
                <Text variant="caption">
                  {f === 'hard' ? strings.session.hard : f === 'normal' ? strings.session.normal : strings.session.great}
                </Text>
              </Pressable>
            ))}
          </Row>
        </View>

        <Button title={strings.common.save} onPress={save} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ minWidth: 70 }}>
      <Text variant="label">{label.toUpperCase()}</Text>
      <Text variant="stat" color={colors.text}>
        {value}
      </Text>
    </View>
  );
}
