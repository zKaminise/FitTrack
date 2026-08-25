import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';
import { addDays, parseISODate, todayISO, type ISODate } from '@/domain/scheduling/dateUtils';
import { t } from '@/i18n';

/**
 * Horizontal week strip (§13). Shows weekday labels + day numbers, highlights the
 * selected/today date, and supports swiping across weeks via horizontal scroll.
 */
export function DateWeekSelector({
  selected,
  onSelect,
  markers,
  weeksAround = 4,
}: {
  selected: ISODate;
  onSelect: (d: ISODate) => void;
  /** date -> status dot (§76). */
  markers?: Record<ISODate, 'done' | 'planned' | 'rest' | 'missed'>;
  weeksAround?: number;
}) {
  const { colors, spacing, radius } = useTheme();
  const today = todayISO();

  const days = useMemo(() => {
    const start = addDays(today, -weeksAround * 7);
    return Array.from({ length: weeksAround * 14 }, (_, i) => addDays(start, i));
  }, [today, weeksAround]);

  const dotColor = (status?: string) =>
    status === 'done'
      ? colors.accent
      : status === 'missed'
        ? colors.danger
        : status === 'planned'
          ? colors.textFaint
          : 'transparent';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs }}
    >
      {days.map((d) => {
        const date = parseISODate(d);
        const isSelected = d === selected;
        const isToday = d === today;
        const wd = date.getUTCDay();
        return (
          <Pressable
            key={d}
            onPress={() => onSelect(d)}
            style={{
              width: 46,
              paddingVertical: spacing.sm,
              alignItems: 'center',
              borderRadius: radius.md,
              backgroundColor: isSelected ? colors.accent : 'transparent',
              borderWidth: isToday && !isSelected ? 1 : 0,
              borderColor: colors.accent,
              gap: 4,
            }}
          >
            <Text
              variant="caption"
              color={isSelected ? colors.onAccent : colors.textFaint}
            >
              {t().weekday.short[wd]}
            </Text>
            <Text
              variant="heading"
              color={isSelected ? colors.onAccent : colors.text}
            >
              {date.getUTCDate()}
            </Text>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: isSelected ? colors.onAccent : dotColor(markers?.[d]),
              }}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
