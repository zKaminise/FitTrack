import { useState, type ReactNode } from 'react';
import { Pressable, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text, Row } from './ui';

/** Labelled text field with error + validation states (§94 form validation). */
export function TextField({
  label,
  error,
  hint,
  style,
  ...rest
}: TextInputProps & { label?: string; error?: string; hint?: string }) {
  const { colors, spacing, radius, fontSize } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textFaint}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          {
            backgroundColor: colors.surfaceAlt,
            borderRadius: radius.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            color: colors.text,
            fontSize: fontSize.md,
            borderWidth: 1,
            borderColor: error ? colors.danger : focused ? colors.accent : colors.border,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text variant="caption" color={colors.danger}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption">{hint}</Text>
      ) : null}
    </View>
  );
}

export function Toggle({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  const { colors, spacing } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: spacing.sm }}>
      <Text variant="body">{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.accent, false: colors.border }}
        thumbColor="#fff"
      />
    </Row>
  );
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, suffix }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const { colors, spacing, radius } = useTheme();
  const btn = (label: string, delta: number) => (
    <Pressable
      onPress={() => onChange(Math.max(min, Math.min(max, value + delta)))}
      style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text variant="heading" color={colors.accent}>{label}</Text>
    </Pressable>
  );
  return (
    <Row gap={spacing.md} style={{ alignItems: 'center' }}>
      {btn('−', -step)}
      <Text variant="heading" style={{ minWidth: 56, textAlign: 'center' }}>
        {value}
        {suffix ? ` ${suffix}` : ''}
      </Text>
      {btn('+', step)}
    </Row>
  );
}

/** Single- or multi-select chip group used across onboarding and editors. */
export function OptionGroup<T extends string>({
  options,
  value,
  onChange,
  multi,
}: {
  options: { value: T; label: string }[];
  value: T[] | T | null;
  onChange: (v: T[] | T) => void;
  multi?: boolean;
}) {
  const { colors, spacing, radius } = useTheme();
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  const toggle = (v: T) => {
    if (multi) {
      const arr = Array.isArray(value) ? value : [];
      onChange(arr.includes(v) ? (arr.filter((x) => x !== v) as T[]) : ([...arr, v] as T[]));
    } else {
      onChange(v);
    }
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {options.map((o) => {
        const on = selected(o.value);
        return (
          <Pressable
            key={o.value}
            onPress={() => toggle(o.value)}
            style={{
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              borderRadius: radius.md,
              backgroundColor: on ? colors.accentSoft : colors.surface,
              borderWidth: 1,
              borderColor: on ? colors.accent : colors.border,
            }}
          >
            <Text variant="body" color={on ? colors.accent : colors.text} weight={on ? '600' : '400'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { colors, radius } = useTheme();
  return (
    <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, height: 6, backgroundColor: colors.accent }} />
    </View>
  );
}

export function ListItem({ title, subtitle, right, onPress, danger }: { title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; danger?: boolean }) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1 }}>
        <Text variant="body" color={danger ? colors.danger : colors.text}>{title}</Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Text variant="body" color={colors.textFaint}>›</Text> : null)}
    </Pressable>
  );
}
