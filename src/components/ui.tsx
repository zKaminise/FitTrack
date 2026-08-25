import { forwardRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

/** Themed screen container with safe-area handling. */
export function Screen({
  children,
  scroll,
  edges = ['top'],
  padded = true,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  padded?: boolean;
  contentStyle?: ViewProps['style'];
}) {
  const { colors, spacing } = useTheme();
  const pad = padded ? { padding: spacing.lg } : null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, { paddingBottom: spacing.xxxl }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'stat';

export function Text({
  variant = 'body',
  color,
  weight,
  center,
  style,
  ...rest
}: TextProps & {
  variant?: Variant;
  color?: string;
  weight?: '400' | '500' | '600' | '700' | '800';
  center?: boolean;
}) {
  const { colors, fontSize, fontWeight } = useTheme();
  const map: Record<Variant, { size: number; weight: string; color: string }> = {
    display: { size: fontSize.display, weight: fontWeight.heavy, color: colors.text },
    title: { size: fontSize.xxl, weight: fontWeight.bold, color: colors.text },
    heading: { size: fontSize.lg, weight: fontWeight.semibold, color: colors.text },
    body: { size: fontSize.md, weight: fontWeight.regular, color: colors.text },
    label: { size: fontSize.sm, weight: fontWeight.semibold, color: colors.textMuted },
    caption: { size: fontSize.xs, weight: fontWeight.medium, color: colors.textFaint },
    stat: { size: fontSize.xxl, weight: fontWeight.heavy, color: colors.text },
  };
  const s = map[variant];
  return (
    <RNText
      style={[
        { fontSize: s.size, fontWeight: (weight ?? s.weight) as any, color: color ?? s.color },
        center && { textAlign: 'center' },
        style,
      ]}
      {...rest}
    />
  );
}

export function Card({ children, style, ...rest }: ViewProps & { children: ReactNode }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.lg,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

export const Button = forwardRef<View, PressableProps & {
  title: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'lg' | 'md';
  loading?: boolean;
  icon?: ReactNode;
}>(function Button(
  { title, variant = 'primary', size = 'lg', loading, icon, disabled, style, ...rest },
  ref,
) {
  const { colors, radius, spacing, fontSize, fontWeight } = useTheme();
  const bg = {
    primary: colors.accent,
    secondary: colors.surfaceAlt,
    ghost: 'transparent',
    danger: colors.danger,
  }[variant];
  const fg = {
    primary: colors.onAccent,
    secondary: colors.text,
    ghost: colors.accent,
    danger: colors.onAccent,
  }[variant];
  return (
    <Pressable
      ref={ref}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: radius.md,
          paddingVertical: size === 'lg' ? spacing.lg : spacing.md,
          paddingHorizontal: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          borderWidth: variant === 'ghost' ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
        },
        style as any,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon}
          <RNText
            style={{
              color: fg,
              fontSize: size === 'lg' ? fontSize.lg : fontSize.md,
              fontWeight: fontWeight.bold as any,
            }}
          >
            {title}
          </RNText>
        </>
      )}
    </Pressable>
  );
});

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  const { colors, radius, spacing, fontSize, fontWeight } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
        borderRadius: radius.pill,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: active ? colors.accent : colors.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <RNText
        style={{
          color: active ? colors.accent : colors.textMuted,
          fontSize: fontSize.sm,
          fontWeight: fontWeight.semibold as any,
        }}
      >
        {label}
      </RNText>
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon?: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.sm }}>
      {icon ? <RNText style={{ fontSize: 40 }}>{icon}</RNText> : null}
      <Text variant="heading" center>
        {title}
      </Text>
      {hint ? (
        <Text variant="body" color={colors.textMuted} center style={{ maxWidth: 320 }}>
          {hint}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.md }}>{action}</View> : null}
    </View>
  );
}

export function Row({ children, style, gap, ...rest }: ViewProps & { children: ReactNode; gap?: number }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]} {...rest}>
      {children}
    </View>
  );
}

export function Badge({ label, color, bg }: { label: string; color?: string; bg?: string }) {
  const { colors, radius, spacing, fontSize, fontWeight } = useTheme();
  return (
    <View
      style={{
        backgroundColor: bg ?? colors.surfaceAlt,
        borderRadius: radius.sm,
        paddingVertical: 2,
        paddingHorizontal: spacing.sm,
      }}
    >
      <RNText style={{ color: color ?? colors.textMuted, fontSize: fontSize.xs, fontWeight: fontWeight.semibold as any }}>
        {label}
      </RNText>
    </View>
  );
}
