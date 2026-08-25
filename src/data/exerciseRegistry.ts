import type { Exercise } from '@/domain/workout/types';
import { EXERCISES } from './exercises';

/**
 * Runtime exercise registry: the seed library plus any user-created exercises
 * (§22). Custom exercises are registered here so lookups (names, detail) resolve
 * uniformly across the app and the library can grow large (§ BIBLIOTECA).
 */
const registry = new Map<string, Exercise>(EXERCISES.map((e) => [e.id, e]));

export function registerExercises(list: Exercise[]): void {
  for (const e of list) registry.set(e.id, e);
}

export function getExercise(id: string): Exercise | undefined {
  return registry.get(id);
}

export function exerciseName(id: string): string {
  return registry.get(id)?.name ?? id;
}

export function allExercises(): Exercise[] {
  return Array.from(registry.values());
}
