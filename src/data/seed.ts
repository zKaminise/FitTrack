import type { WorkoutSession, WorkoutTemplate } from '@/domain/workout/types';
import type { Schedule } from '@/domain/scheduling/types';
import { addDays, todayISO } from '@/domain/scheduling/dateUtils';

/**
 * Development seed (§85). A user "Gabriel" with Treino A/B/C, a rotating
 * schedule anchored so that *today* is Treino A (to exercise the §89 flow),
 * and enough historical sessions to demo progression, history and PRs.
 */

const workingSets = (min: number, max: number, sets = 4, rest = 90) =>
  Array.from({ length: sets }, () => ({
    type: 'working' as const,
    repRangeMin: min,
    repRangeMax: max,
    restSeconds: rest,
  }));

export const SEED_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl_a',
    name: 'Treino A',
    label: 'Peito + Tríceps',
    exercises: [
      { id: 'te_a1', exerciseId: 'ex_supino_reto_maquina', order: 0, targetSets: workingSets(10, 12) },
      { id: 'te_a2', exerciseId: 'ex_supino_inclinado_maquina', order: 1, targetSets: workingSets(10, 12) },
      { id: 'te_a3', exerciseId: 'ex_crucifixo_maquina', order: 2, targetSets: workingSets(12, 15) },
      { id: 'te_a4', exerciseId: 'ex_crossover', order: 3, targetSets: workingSets(12, 15) },
      { id: 'te_a5', exerciseId: 'ex_triceps_corda', order: 4, targetSets: workingSets(10, 12, 3) },
      { id: 'te_a6', exerciseId: 'ex_triceps_unilateral', order: 5, targetSets: workingSets(10, 12, 3) },
    ],
  },
  {
    id: 'tpl_b',
    name: 'Treino B',
    label: 'Costas + Bíceps',
    exercises: [
      { id: 'te_b1', exerciseId: 'ex_puxada_frente', order: 0, targetSets: workingSets(10, 12) },
      { id: 'te_b2', exerciseId: 'ex_remada_maquina', order: 1, targetSets: workingSets(10, 12) },
      { id: 'te_b3', exerciseId: 'ex_rosca_direta', order: 2, targetSets: workingSets(10, 12, 3) },
    ],
  },
  {
    id: 'tpl_c',
    name: 'Treino C',
    label: 'Pernas + Ombro',
    exercises: [
      { id: 'te_c1', exerciseId: 'ex_leg_press', order: 0, targetSets: workingSets(10, 12) },
      { id: 'te_c2', exerciseId: 'ex_cadeira_extensora', order: 1, targetSets: workingSets(12, 15) },
      { id: 'te_c3', exerciseId: 'ex_desenvolvimento_maquina', order: 2, targetSets: workingSets(10, 12) },
    ],
  },
];

/** Rotating cycle A → B → C → rest, anchored to today so today = Treino A. */
export const SEED_SCHEDULE: Schedule = {
  kind: 'rotating',
  sequence: [
    { kind: 'workout', templateId: 'tpl_a' },
    { kind: 'workout', templateId: 'tpl_b' },
    { kind: 'workout', templateId: 'tpl_c' },
    { kind: 'rest' },
  ],
  startDate: todayISO(),
  missedBehavior: 'keep_calendar',
};

/** Two past Treino A sessions on supino reto — the last one topping the range. */
function pastSupinoSession(daysAgo: number, reps: number[], weight: number): WorkoutSession {
  const date = addDays(todayISO(), -daysAgo);
  return {
    id: `sess_seed_${daysAgo}`,
    templateId: 'tpl_a',
    templateName: 'Treino A',
    date,
    startedAt: `${date}T18:00:00.000Z`,
    finishedAt: `${date}T19:00:00.000Z`,
    status: 'completed',
    exercises: [
      {
        id: `se_seed_${daysAgo}`,
        plannedExerciseId: 'ex_supino_reto_maquina',
        performedExerciseId: 'ex_supino_reto_maquina',
        order: 0,
        sets: reps.map((r, i) => ({
          id: `ps_${daysAgo}_${i}`,
          type: 'working' as const,
          weight,
          reps: r,
          completed: true,
          completedAt: `${date}T18:${10 + i}:00.000Z`,
        })),
      },
    ],
  };
}

export const SEED_SESSIONS: WorkoutSession[] = [
  pastSupinoSession(8, [12, 12, 11, 10], 20),
  // Most recent Treino A: 12/12/11/12 → 3 of 4 at top of 10–12 → suggest increase (§34)
  pastSupinoSession(4, [12, 12, 11, 12], 22),
];
