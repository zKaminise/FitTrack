import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ExercisePicker } from '@/components/ExercisePicker';
import { useTheme } from '@/theme/ThemeProvider';

/** Standalone exercise browser (§21). Tapping an exercise opens its detail. */
export default function AddExerciseScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
      <ExercisePicker onPick={(ex) => router.push(`/exercise/${ex.id}`)} />
    </View>
  );
}
