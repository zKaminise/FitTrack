import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text, Row } from './ui';
import { t } from '@/i18n';

/**
 * Rest countdown (§32). Auto-starts on set completion; ±15s and skip controls;
 * haptic + optional sound on finish. Runs off wall-clock so it stays accurate
 * if the JS timer is throttled in the background (§32, §66).
 */
function fmt(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RestTimer({
  seconds,
  onDismiss,
}: {
  seconds: number;
  onDismiss: () => void;
}) {
  const { colors, spacing, radius } = useTheme();
  const [target, setTarget] = useState(() => Date.now() + seconds * 1000);
  const [remaining, setRemaining] = useState(seconds);
  const firedRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const rem = Math.round((target - Date.now()) / 1000);
      setRemaining(rem);
      if (rem <= 0 && !firedRef.current) {
        firedRef.current = true;
        if (Platform.OS !== 'web') {
          import('expo-haptics')
            .then((h) => h.notificationAsync(h.NotificationFeedbackType.Success))
            .catch(() => {});
        }
      }
    }, 250);
    return () => clearInterval(id);
  }, [target]);

  const adjust = (delta: number) => {
    firedRef.current = false;
    setTarget((prev) => Math.max(Date.now(), prev + delta * 1000));
  };

  const done = remaining <= 0;
  return (
    <View
      style={{
        backgroundColor: done ? colors.accentSoft : colors.surfaceAlt,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: done ? colors.accent : colors.border,
        gap: spacing.md,
      }}
    >
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="label" color={done ? colors.accent : colors.textMuted}>
          {t().session.rest.toUpperCase()}
        </Text>
        <Text variant="display" color={done ? colors.accent : colors.text}>
          {fmt(remaining)}
        </Text>
      </Row>
      <Row gap={spacing.sm} style={{ justifyContent: 'space-between' }}>
        <TimerBtn label="-15s" onPress={() => adjust(-15)} />
        <TimerBtn label={t().session.skip} onPress={onDismiss} primary />
        <TimerBtn label="+15s" onPress={() => adjust(15)} />
      </Row>
    </View>
  );
}

function TimerBtn({
  label,
  onPress,
  primary,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderRadius: radius.md,
        backgroundColor: primary ? colors.accent : colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text variant="heading" color={primary ? colors.onAccent : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}
