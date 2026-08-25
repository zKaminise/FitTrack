import type { ID } from '../workout/types';
import {
  addDays,
  daysBetween,
  mod,
  weekday,
  type ISODate,
} from './dateUtils';
import type {
  DayPlan,
  PeriodizationProgram,
  ResolvedPeriodization,
  Schedule,
} from './types';

/**
 * The scheduling engine: given a schedule (and optional periodization), resolve
 * what a specific date looks like. This is what powers "Treino de hoje" (§13, §77).
 *
 * Pure and deterministic — the required scheduling tests live against these
 * functions (§90 rotating cycle, §91 fixed days).
 */

export interface ResolveOptions {
  schedule: Schedule;
  periodization?: PeriodizationProgram | null;
  /**
   * For rotating schedules with `shift_cycle` behavior: dates on which a
   * scheduled workout was actually completed. Rest days advance on their own.
   */
  completedWorkoutDates?: ISODate[];
}

export function resolveDay(date: ISODate, opts: ResolveOptions): DayPlan {
  const templateIds = resolveTemplates(date, opts);
  return {
    date,
    templateIds,
    isRest: templateIds.length === 0,
    periodization: opts.periodization ? resolvePeriodization(date, opts.periodization) : null,
  };
}

export function resolveRange(
  start: ISODate,
  days: number,
  opts: ResolveOptions,
): DayPlan[] {
  const out: DayPlan[] = [];
  for (let i = 0; i < days; i++) out.push(resolveDay(addDays(start, i), opts));
  return out;
}

function resolveTemplates(date: ISODate, opts: ResolveOptions): ID[] {
  const { schedule } = opts;
  if (schedule.kind === 'fixed') {
    return schedule.byWeekday[weekday(date)] ?? [];
  }
  // rotating
  const { sequence, startDate, missedBehavior } = schedule;
  if (sequence.length === 0) return [];

  if (missedBehavior === 'keep_calendar') {
    // Calendar-locked: position advances one step per real day and never
    // resets on week boundaries (§15). This is the deterministic default.
    const offset = daysBetween(startDate, date);
    if (offset < 0) return [];
    const el = sequence[mod(offset, sequence.length)]!;
    return el.kind === 'workout' ? [el.templateId] : [];
  }

  // shift_cycle: the cycle only advances a *workout* slot when a workout was
  // actually completed; a missed workout stays "next up" and everything after
  // it slides forward (§16, Option B).
  return resolveShiftedRotating(date, schedule, opts.completedWorkoutDates ?? []);
}

function resolveShiftedRotating(
  date: ISODate,
  schedule: Extract<Schedule, { kind: 'rotating' }>,
  completedDates: ISODate[],
): ID[] {
  const { sequence, startDate } = schedule;
  if (daysBetween(startDate, date) < 0) return [];

  const workoutSlots = sequence.filter((e) => e.kind === 'workout').length;
  if (workoutSlots === 0) return []; // all rest

  const completedBefore = completedDates.filter(
    (d) => daysBetween(startDate, d) >= 0 && daysBetween(d, date) > 0,
  ).length;

  // Walk the sequence forward from position 0, consuming one workout slot for
  // each completed workout before `date`. Rest days advance freely with the
  // calendar; workout days wait until performed.
  let pos = 0;
  let consumed = 0;
  let calendarCursor = startDate;
  let guard = 0;
  const maxIterations = (completedBefore + 2) * sequence.length + 366;

  while (guard++ < maxIterations) {
    const el = sequence[mod(pos, sequence.length)]!;
    if (calendarCursor === date) {
      return el.kind === 'workout' ? [el.templateId] : [];
    }
    if (el.kind === 'rest') {
      pos++;
      calendarCursor = addDays(calendarCursor, 1);
    } else if (consumed < completedBefore) {
      // This workout was done on some prior day; move past it.
      consumed++;
      pos++;
      calendarCursor = addDays(calendarCursor, 1);
    } else {
      // Next pending workout sits here until completed — it fills today.
      return el.kind === 'workout' ? [el.templateId] : [];
    }
  }
  return [];
}

export function resolvePeriodization(
  date: ISODate,
  program: PeriodizationProgram,
): ResolvedPeriodization | null {
  if (program.weeks.length === 0) return null;
  const dayOffset = daysBetween(program.startDate, date);
  if (dayOffset < 0) return null;
  const weekNumber = Math.floor(dayOffset / 7);
  if (program.once && weekNumber >= program.weeks.length) {
    return null; // program finished
  }
  const weekIndex = mod(weekNumber, program.weeks.length);
  return { weekIndex, week: program.weeks[weekIndex]! };
}
