import type { Equipment, Exercise, MuscleGroup, TargetSet, WorkoutTemplate } from './workout/types';
import type { Schedule } from './scheduling/types';
import { todayISO } from './scheduling/dateUtils';

/**
 * Rule-based program generator (§11). Deterministic — used as the local/mock AI
 * so plan generation works without a provider, and as a sensible baseline the
 * real AIService can refine. It only proposes; the user applies it (§63).
 */
export interface GeneratorInput {
  goalPrimary?: string;
  experience?: string;
  daysPerWeek?: number;
  minutesPerSession?: number;
  equipment?: string[];
  priorityMuscles?: string[];
  dislikedExercises?: string[];
}

export interface GeneratedProgram {
  summary: string;
  templates: WorkoutTemplate[];
  schedule: Schedule;
}

type Split = { name: string; label: string; muscles: MuscleGroup[] }[];

const SPLITS: Record<number, Split> = {
  2: [
    { name: 'Treino A', label: 'Corpo inteiro', muscles: ['chest', 'back', 'quads', 'shoulders'] },
    { name: 'Treino B', label: 'Corpo inteiro', muscles: ['back', 'hamstrings', 'biceps', 'triceps'] },
  ],
  3: [
    { name: 'Treino A', label: 'Peito + Tríceps', muscles: ['chest', 'triceps', 'shoulders'] },
    { name: 'Treino B', label: 'Costas + Bíceps', muscles: ['back', 'biceps'] },
    { name: 'Treino C', label: 'Pernas + Ombro', muscles: ['quads', 'hamstrings', 'glutes', 'shoulders'] },
  ],
  4: [
    { name: 'Treino A', label: 'Superior (push)', muscles: ['chest', 'shoulders', 'triceps'] },
    { name: 'Treino B', label: 'Inferior', muscles: ['quads', 'hamstrings', 'glutes', 'calves'] },
    { name: 'Treino C', label: 'Superior (pull)', muscles: ['back', 'biceps'] },
    { name: 'Treino D', label: 'Inferior + Core', muscles: ['quads', 'glutes', 'abs'] },
  ],
  5: [
    { name: 'Treino A', label: 'Peito', muscles: ['chest', 'triceps'] },
    { name: 'Treino B', label: 'Costas', muscles: ['back', 'biceps'] },
    { name: 'Treino C', label: 'Pernas', muscles: ['quads', 'hamstrings', 'glutes'] },
    { name: 'Treino D', label: 'Ombros', muscles: ['shoulders', 'triceps'] },
    { name: 'Treino E', label: 'Braços + Core', muscles: ['biceps', 'triceps', 'abs'] },
  ],
};

function repRangeForGoal(goal?: string): [number, number] {
  if (goal === 'strength') return [4, 6];
  if (goal === 'fat_loss' || goal === 'conditioning') return [12, 15];
  return [8, 12]; // hypertrophy / default
}

export function generateProgram(input: GeneratorInput, library: Exercise[], makeId: (p: string) => string): GeneratedProgram {
  const days = Math.min(5, Math.max(2, input.daysPerWeek ?? 3));
  const split = SPLITS[days] ?? SPLITS[3]!;
  const equip = new Set<Equipment>((input.equipment ?? []) as Equipment[]);
  const disliked = new Set(input.dislikedExercises ?? []);
  const [min, max] = repRangeForGoal(input.goalPrimary);
  const perMuscleTarget = (input.minutesPerSession ?? 60) >= 60 ? 2 : 1;

  const pick = (muscles: MuscleGroup[]): Exercise[] => {
    const chosen: Exercise[] = [];
    for (const m of muscles) {
      const candidates = library.filter(
        (e) =>
          e.primaryMuscle === m &&
          !disliked.has(e.id) &&
          (equip.size === 0 || equip.has(e.equipment) || e.equipment === 'bodyweight'),
      );
      chosen.push(...candidates.slice(0, perMuscleTarget));
    }
    // Fallback so no template is empty.
    if (chosen.length === 0) chosen.push(...library.filter((e) => muscles.includes(e.primaryMuscle)).slice(0, 3));
    return chosen.slice(0, 6);
  };

  const templates: WorkoutTemplate[] = split.map((day) => {
    const exercises = pick(day.muscles);
    return {
      id: makeId('tpl'),
      name: day.name,
      label: day.label,
      exercises: exercises.map((ex, i) => ({
        id: makeId('te'),
        exerciseId: ex.id,
        order: i,
        targetSets: Array.from({ length: 3 }, (): TargetSet => ({ type: 'working', repRangeMin: min, repRangeMax: max, restSeconds: 90 })),
      })),
    };
  });

  const schedule: Schedule = {
    kind: 'rotating',
    sequence: [
      ...templates.map((tp) => ({ kind: 'workout' as const, templateId: tp.id })),
      { kind: 'rest' as const },
    ],
    startDate: todayISO(),
    missedBehavior: 'keep_calendar',
  };

  const summary = `${split.length} treinos · ${days}x/semana · faixa ${min}-${max} reps`;
  return { summary, templates, schedule };
}
