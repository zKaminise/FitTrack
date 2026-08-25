import type { WorkoutSession } from './workout/types';
import { estimate1RM, sessionVolume } from './progression/progression';
import type { ISODate } from './scheduling/dateUtils';

/** History aggregation (§36–38). Pure functions over the immutable session log. */

export interface ExercisePoint {
  date: ISODate;
  volume: number;
  topWeight: number;
  best1rm: number;
  bestReps: number;
}

/** Per-session summary for one exercise (as performed), oldest→newest. */
export function exerciseHistory(sessions: WorkoutSession[], exerciseId: string): ExercisePoint[] {
  const points: ExercisePoint[] = [];
  for (const s of sessions.filter((x) => x.status === 'completed')) {
    const ex = s.exercises.find((e) => e.performedExerciseId === exerciseId);
    if (!ex) continue;
    const done = ex.sets.filter((st) => st.completed && st.weight != null && st.reps != null);
    if (!done.length) continue;
    let topWeight = 0;
    let best1rm = 0;
    let bestReps = 0;
    for (const st of done) {
      topWeight = Math.max(topWeight, st.weight!);
      const e = estimate1RM(st.weight!, st.reps!);
      if (e > best1rm) {
        best1rm = e;
        bestReps = st.reps!;
      }
    }
    points.push({ date: s.date, volume: sessionVolume(done), topWeight, best1rm: Math.round(best1rm * 10) / 10, bestReps });
  }
  return points.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** ISO week key like 2026-W34 for weekly grouping. */
function isoWeek(date: ISODate): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function volumeByPeriod(sessions: WorkoutSession[], period: 'week' | 'month'): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const s of sessions.filter((x) => x.status === 'completed')) {
    const key = period === 'week' ? isoWeek(s.date) : s.date.slice(0, 7);
    const vol = sessionVolume(s.exercises.flatMap((e) => e.sets));
    map.set(key, (map.get(key) ?? 0) + vol);
  }
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([label, value]) => ({ label, value }));
}
