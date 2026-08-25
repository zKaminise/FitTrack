import { addDays, type ISODate } from './scheduling/dateUtils';

/**
 * Streak engine (§41). Counts consecutive training days walking backwards from
 * today. A PLANNED rest day never breaks the streak; a missed planned workout
 * does. Today not yet trained doesn't break it (the day isn't over).
 */
export interface StreakInput {
  today: ISODate;
  didWorkout: (date: ISODate) => boolean;
  isRestDay: (date: ISODate) => boolean;
  /** Safety bound so a fully-rest schedule can't loop forever. */
  maxLookback?: number;
}

export function computeStreak({ today, didWorkout, isRestDay, maxLookback = 400 }: StreakInput): number {
  let streak = 0;
  let cursor = today;
  for (let i = 0; i < maxLookback; i++) {
    if (didWorkout(cursor)) {
      streak++;
    } else if (isRestDay(cursor)) {
      // planned rest — neither counts nor breaks
    } else if (cursor === today) {
      // today is a planned workout not done yet — day isn't over, keep going
    } else {
      break; // a missed planned workout ends the streak
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}
