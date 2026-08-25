/**
 * Core workout domain types.
 *
 * The product hinges on separating four concepts (prompt §12):
 *   1. Template   — the model of a workout (Treino A/B/C).
 *   2. Schedule   — WHEN each template happens (fixed days / rotating cycle).
 *   3. Session    — what was actually executed on a given date.
 *   4. History    — the immutable record of sessions.
 *
 * A one-off change (e.g. "substituir só hoje", §27) must NEVER mutate the
 * template. Sessions carry their own snapshot so history is never rewritten
 * retroactively (§60, §92).
 */

export type ID = string;

export type RegisterType = 'weight_reps' | 'reps' | 'time' | 'distance' | 'weight_time';

export type SetType = 'warmup' | 'working' | 'dropset' | 'failure' | 'prep' | 'amrap';

// ---------------------------------------------------------------------------
// Exercise library
// ---------------------------------------------------------------------------

export interface Exercise {
  id: ID;
  name: string;
  aliases?: string[];
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  registerType: RegisterType;
  unilateral: boolean;
  instructions: string[];
  commonMistakes?: string[];
  /** Ids of exercises that train the same pattern (for substitutions, §28). */
  substitutes?: ID[];
  isCustom?: boolean;
  ownerId?: ID | null;
  /** Demonstration media (§37). Own/licensed only; placeholder when absent. */
  mediaType?: 'image' | 'gif' | 'video' | 'none';
  mediaUrl?: string | null;
}

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'abs'
  | 'forearms'
  | 'calves'
  | 'lower_back'
  | 'traps'
  | 'cardio'
  | 'full_body';

export type Equipment =
  | 'none'
  | 'machine'
  | 'dumbbell'
  | 'barbell'
  | 'cable'
  | 'smith'
  | 'band'
  | 'kettlebell'
  | 'bench'
  | 'ball'
  | 'trx'
  | 'bodyweight'
  | 'cardio_machine'
  | 'other';

// ---------------------------------------------------------------------------
// Template (the model — never mutated by a session)
// ---------------------------------------------------------------------------

/** Target set config that lives on the template. */
export interface TargetSet {
  type: SetType;
  repRangeMin?: number;
  repRangeMax?: number;
  restSeconds?: number;
  /** RIR/RPE targets for advanced progression (§35). */
  rir?: number;
  rpe?: number;
}

export interface TemplateExercise {
  id: ID;
  exerciseId: ID;
  order: number;
  targetSets: TargetSet[];
  notes?: string;
  /** Exercises sharing a supersetGroup are performed back-to-back (§39). */
  supersetGroup?: string | null;
}

export interface WorkoutTemplate {
  id: ID;
  name: string; // "Treino A"
  label?: string; // "Peito + Tríceps"
  exercises: TemplateExercise[];
}

// ---------------------------------------------------------------------------
// Session (what actually happened — the snapshot)
// ---------------------------------------------------------------------------

export interface PerformedSet {
  id: ID;
  type: SetType;
  weight?: number;
  reps?: number;
  timeSeconds?: number;
  distanceMeters?: number;
  completed: boolean;
  completedAt?: string; // ISO
}

export interface SessionExercise {
  id: ID;
  /** Exercise the template prescribed. Preserved even if substituted (§27). */
  plannedExerciseId: ID;
  /** Exercise actually performed (differs on a "substituir só hoje"). */
  performedExerciseId: ID;
  substitutionReason?: string;
  order: number;
  supersetGroup?: string | null;
  sets: PerformedSet[];
  notes?: string;
}

export type SessionStatus = 'in_progress' | 'completed' | 'skipped';

export interface WorkoutSession {
  id: ID;
  templateId: ID;
  /** Snapshot of the template name at execution time (§60). */
  templateName: string;
  date: string; // ISO date (yyyy-mm-dd)
  startedAt: string; // ISO
  finishedAt?: string;
  status: SessionStatus;
  exercises: SessionExercise[];
  feeling?: 'hard' | 'normal' | 'great';
  note?: string;
}
