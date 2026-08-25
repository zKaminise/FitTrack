import type { Equipment, MuscleGroup, RegisterType, SetType } from '@/domain/workout/types';

/** pt-BR display labels for domain enums (§19, §20, §31, §83). */

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Peito',
  back: 'Costas',
  legs: 'Pernas',
  quads: 'Quadríceps',
  hamstrings: 'Posteriores',
  glutes: 'Glúteos',
  shoulders: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  abs: 'Abdômen',
  forearms: 'Antebraço',
  calves: 'Panturrilha',
  lower_back: 'Lombar',
  traps: 'Trapézio',
  cardio: 'Cardio',
  full_body: 'Corpo inteiro',
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: 'Sem equipamento',
  machine: 'Máquina',
  dumbbell: 'Halteres',
  barbell: 'Barra',
  cable: 'Polia',
  smith: 'Smith',
  band: 'Elástico',
  kettlebell: 'Kettlebell',
  bench: 'Banco',
  ball: 'Bola',
  trx: 'TRX',
  bodyweight: 'Peso corporal',
  cardio_machine: 'Cardio',
  other: 'Outros',
};

export const REGISTER_TYPE_LABELS: Record<RegisterType, string> = {
  weight_reps: 'Séries × Reps',
  reps: 'Repetições',
  time: 'Tempo',
  distance: 'Distância',
  weight_time: 'Peso × Tempo',
};

export const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Aquecimento',
  working: 'Válida',
  dropset: 'Drop-set',
  failure: 'Falha',
  prep: 'Preparação',
  amrap: 'AMRAP',
};

/** Muscle filter chips shown on the exercise picker (§21). */
export const MUSCLE_FILTERS: MuscleGroup[] = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'biceps',
  'triceps',
  'abs',
  'cardio',
];
