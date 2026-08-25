import type { ID } from '../workout/types';
import type { ISODate } from './dateUtils';

/**
 * Schedule model (prompt §14–17).
 *
 * A schedule answers: "which template(s) should I do on a given date, and which
 * periodization week am I in?" — decoupled from templates and sessions.
 */

/** A single day's plan resolved by the engine. */
export interface DayPlan {
  date: ISODate;
  /** Templates planned for this day. Empty array = rest day. */
  templateIds: ID[];
  isRest: boolean;
  /** Periodization context, if a periodization layer is attached. */
  periodization?: ResolvedPeriodization | null;
}

// --- Modality 1: fixed weekdays (§14) -------------------------------------

export interface FixedDaysSchedule {
  kind: 'fixed';
  /** weekday (0=Sun..6=Sat) -> template ids. Missing/empty = rest. */
  byWeekday: Record<number, ID[]>;
}

// --- Modality 2: rotating cycle (§15–16) ----------------------------------

export type CycleElement = { kind: 'workout'; templateId: ID } | { kind: 'rest' };

export type MissedBehavior = 'keep_calendar' | 'shift_cycle';

export interface RotatingCycleSchedule {
  kind: 'rotating';
  /** The repeating sequence; does NOT reset on week boundaries (§15). */
  sequence: CycleElement[];
  /** Anchor date = sequence position 0. */
  startDate: ISODate;
  missedBehavior: MissedBehavior;
}

export type Schedule = FixedDaysSchedule | RotatingCycleSchedule;

// --- Periodization (§17): independent layer -------------------------------

export interface PeriodizationWeek {
  name: string; // "Adaptação", "Pesada"…
  repRangeMin?: number;
  repRangeMax?: number;
  /** Relative to the user's base load — a reference, not a prescription (§17). */
  intensityPct?: number;
  rir?: number;
  rpe?: number;
  restSeconds?: number;
  sets?: number;
}

export interface PeriodizationProgram {
  id: ID;
  name: string;
  weeks: PeriodizationWeek[];
  /** Date the week-1 cycle starts; loops through the weeks thereafter. */
  startDate: ISODate;
  /** If true, stop after the last week instead of looping. */
  once?: boolean;
}

export interface ResolvedPeriodization {
  weekIndex: number; // 0-based
  week: PeriodizationWeek;
}
