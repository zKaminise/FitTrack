import { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text, Row, Badge, Chip } from './ui';
import { EXERCISES } from '@/data/exercises';
import type { Exercise, MuscleGroup } from '@/domain/workout/types';
import { EQUIPMENT_LABELS, MUSCLE_FILTERS, MUSCLE_LABELS } from '@/i18n/labels';
import { t } from '@/i18n';

/**
 * Exercise picker (§21). Search + muscle chips + cards. `suggestedIds` are
 * floated to the top (used for substitution suggestions, §28).
 */
export function ExercisePicker({
  onPick,
  suggestedIds,
}: {
  onPick: (ex: Exercise) => void;
  suggestedIds?: string[];
}) {
  const { colors, spacing } = useTheme();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = EXERCISES.filter((e) => {
      const matchesQ =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.aliases?.some((a) => a.toLowerCase().includes(q));
      const matchesM = !muscle || e.primaryMuscle === muscle || e.secondaryMuscles.includes(muscle);
      return matchesQ && matchesM;
    });
    if (suggestedIds?.length) {
      const rank = (e: Exercise) => {
        const i = suggestedIds.indexOf(e.id);
        return i === -1 ? 999 : i;
      };
      list = list.slice().sort((a, b) => rank(a) - rank(b));
    }
    return list;
  }, [query, muscle, suggestedIds]);

  return (
    <View style={{ flex: 1, gap: spacing.md }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t().common.search}
        placeholderTextColor={colors.textFaint}
        style={{
          backgroundColor: colors.surfaceAlt,
          borderRadius: 12,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          color: colors.text,
          fontSize: 16,
        }}
      />
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={[null, ...MUSCLE_FILTERS]}
        keyExtractor={(m) => m ?? 'all'}
        contentContainerStyle={{ gap: spacing.sm }}
        renderItem={({ item }) => (
          <Chip
            label={item ? MUSCLE_LABELS[item] : t().common.all}
            active={muscle === item}
            onPress={() => setMuscle(item)}
          />
        )}
      />
      <FlatList
        data={data}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text variant="body" color={colors.textMuted}>{t().common.empty}</Text>}
        renderItem={({ item }) => {
          const suggested = suggestedIds?.includes(item.id);
          return (
            <Pressable
              onPress={() => onPick(item)}
              style={({ pressed }) => ({
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: suggested ? colors.accent : colors.border,
                padding: spacing.lg,
                opacity: pressed ? 0.85 : 1,
                gap: spacing.xs,
              })}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="heading">{item.name}</Text>
                <Text variant="title" color={colors.accent}>
                  +
                </Text>
              </Row>
              <Row gap={spacing.sm}>
                <Badge label={MUSCLE_LABELS[item.primaryMuscle]} />
                <Badge label={EQUIPMENT_LABELS[item.equipment]} />
                {suggested ? <Badge label="Sugerido" color={colors.accent} bg={colors.accentSoft} /> : null}
              </Row>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
