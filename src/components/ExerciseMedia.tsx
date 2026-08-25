import { Image, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';
import type { Exercise } from '@/domain/workout/types';
import { MUSCLE_LABELS } from '@/i18n/labels';

/**
 * Exercise demonstration media (§37). Supports image/gif/video/none without
 * breaking the UI. When no own/licensed media exists, shows a neutral branded
 * placeholder — never third-party media.
 */
export function ExerciseMedia({ exercise, height = 200 }: { exercise: Exercise; height?: number }) {
  const { colors, radius, spacing } = useTheme();
  const type = exercise.mediaType ?? (exercise.mediaUrl ? 'image' : 'none');
  const box = { height, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const };

  if ((type === 'image' || type === 'gif') && exercise.mediaUrl) {
    return <Image source={{ uri: exercise.mediaUrl }} style={[box, { width: '100%' }]} resizeMode="cover" />;
  }

  if (type === 'video' && exercise.mediaUrl) {
    // A native player (expo-av / <video>) plugs in here when media exists.
    return (
      <View style={box}>
        <Text variant="title">🎬</Text>
        <Text variant="caption">Vídeo de demonstração</Text>
      </View>
    );
  }

  // Neutral placeholder.
  return (
    <View style={box}>
      <Text style={{ fontSize: 44 }}>🏋️</Text>
      <Text variant="caption" color={colors.textMuted} style={{ marginTop: spacing.xs }}>
        {MUSCLE_LABELS[exercise.primaryMuscle]} · demonstração em breve
      </Text>
    </View>
  );
}
