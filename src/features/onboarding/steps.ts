import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/i18n/labels';
import type { Equipment, MuscleGroup } from '@/domain/workout/types';

/** Option datasets for the onboarding flow (§7–9). Centralized, no hardcoding in JSX. */

export const GOAL_OPTIONS = [
  { value: 'hypertrophy', label: 'Ganhar massa muscular' },
  { value: 'fat_loss', label: 'Perder gordura' },
  { value: 'recomp', label: 'Perder gordura e ganhar massa' },
  { value: 'conditioning', label: 'Melhorar condicionamento' },
  { value: 'strength', label: 'Ganhar força' },
  { value: 'maintain', label: 'Manter peso' },
  { value: 'health', label: 'Melhorar saúde' },
  { value: 'other', label: 'Outro' },
];

export const EXPERIENCE_OPTIONS = [
  { value: 'never', label: 'Nunca treinei' },
  { value: 'beginner', label: 'Iniciante' },
  { value: 'lt6m', label: 'Menos de 6 meses' },
  { value: '6to12m', label: '6 a 12 meses' },
  { value: '1to2y', label: '1 a 2 anos' },
  { value: '2to5y', label: '2 a 5 anos' },
  { value: 'gt5y', label: 'Mais de 5 anos' },
];

export const LOCATION_OPTIONS = [
  { value: 'full_gym', label: 'Academia completa' },
  { value: 'small_gym', label: 'Academia pequena' },
  { value: 'condo', label: 'Condomínio' },
  { value: 'home', label: 'Casa' },
  { value: 'bodyweight', label: 'Peso corporal' },
  { value: 'outdoor', label: 'Ao ar livre' },
];

export const EQUIPMENT_OPTIONS: { value: Equipment; label: string }[] = (
  ['dumbbell', 'barbell', 'machine', 'cable', 'smith', 'band', 'kettlebell', 'bench', 'bodyweight', 'cardio_machine'] as Equipment[]
).map((e) => ({ value: e, label: EQUIPMENT_LABELS[e] }));

export const MUSCLE_OPTIONS: { value: MuscleGroup; label: string }[] = (
  ['chest', 'back', 'legs', 'glutes', 'shoulders', 'biceps', 'triceps', 'abs', 'calves'] as MuscleGroup[]
).map((m) => ({ value: m, label: MUSCLE_LABELS[m] }));

export const GENDER_OPTIONS = [
  { value: 'male', label: 'Masculino' },
  { value: 'female', label: 'Feminino' },
  { value: 'other', label: 'Prefiro não informar' },
];

export const NUTRITION_GOAL_OPTIONS = [
  { value: 'deficit', label: 'Déficit calórico' },
  { value: 'maintenance', label: 'Manutenção' },
  { value: 'surplus', label: 'Superávit calórico' },
];

export const MEAL_OPTIONS = [
  { value: 'breakfast', label: 'Café da manhã' },
  { value: 'morning_snack', label: 'Lanche da manhã' },
  { value: 'lunch', label: 'Almoço' },
  { value: 'snack', label: 'Lanche da tarde' },
  { value: 'dinner', label: 'Jantar' },
  { value: 'supper', label: 'Ceia' },
];

export const ONBOARDING_STEP_COUNT = 12;
