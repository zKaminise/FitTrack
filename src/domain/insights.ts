import type { MuscleGroup, WorkoutSession } from './workout/types';
import { sessionVolume } from './progression/progression';
import { daysBetween, todayISO, type ISODate } from './scheduling/dateUtils';

/**
 * Coach insights (§64). All derived from REAL user data, never generic filler.
 */
export interface Insight {
  icon: string;
  title: string;
  detail: string;
}

/** Days since a muscle group was last trained (via performed exercises). */
export function daysSinceMuscleTrained(
  sessions: WorkoutSession[],
  muscle: MuscleGroup,
  muscleOf: (exerciseId: string) => MuscleGroup | undefined,
  today: ISODate = todayISO(),
): number | null {
  const dates = sessions
    .filter((s) => s.status === 'completed')
    .filter((s) => s.exercises.some((e) => muscleOf(e.performedExerciseId) === muscle))
    .map((s) => s.date)
    .sort((a, b) => (a < b ? 1 : -1));
  const last = dates[0];
  return last ? daysBetween(last, today) : null;
}

/** % change of total volume between the most recent 7 days and the prior 7. */
export function weeklyVolumeChangePct(sessions: WorkoutSession[], today: ISODate = todayISO()): number | null {
  const completed = sessions.filter((s) => s.status === 'completed');
  const inWindow = (s: WorkoutSession, from: number, to: number) => {
    const d = daysBetween(s.date, today);
    return d >= from && d < to;
  };
  const vol = (from: number, to: number) =>
    completed.filter((s) => inWindow(s, from, to)).reduce((a, s) => a + sessionVolume(s.exercises.flatMap((e) => e.sets)), 0);
  const thisWeek = vol(0, 7);
  const lastWeek = vol(7, 14);
  if (lastWeek === 0) return null;
  return Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
}
