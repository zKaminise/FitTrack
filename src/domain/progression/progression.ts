import type { PerformedSet, TargetSet } from '../workout/types';

/**
 * Load-progression engine (prompt §33–35).
 *
 * It only *suggests* — it never changes the user's load automatically. The
 * final call is always the user's (§33, §63). The rule is configurable so we
 * can later swap in double-progression, RPE/RIR, 1RM-based, etc. (§35).
 */

export type ProgressionAdvice = 'increase' | 'maintain' | 'reduce' | 'insufficient_data';

export interface ProgressionResult {
  advice: ProgressionAdvice;
  /** Fraction of working sets that hit the top of the rep range (0..1). */
  topRangeRatio: number;
  message: string;
}

export interface ProgressionConfig {
  /** Ratio of working sets at top-of-range to recommend an increase (§34). */
  increaseThreshold: number;
  /** Below this ratio *reaching the range minimum*, recommend reducing. */
  reduceBelowMinRatio: number;
}

export const defaultProgressionConfig: ProgressionConfig = {
  increaseThreshold: 0.75,
  reduceBelowMinRatio: 0.5,
};

const MESSAGES: Record<ProgressionAdvice, string> = {
  increase:
    'Você atingiu a faixa superior de repetições na maior parte das séries no último treino.',
  maintain: 'Seu desempenho ficou dentro da faixa alvo. Mantenha a carga e busque execução limpa.',
  reduce:
    'O desempenho ficou abaixo da faixa na maioria das séries. Considere reduzir a carga ou revisar o descanso.',
  insufficient_data: 'Ainda não há sessões anteriores suficientes para sugerir uma progressão.',
};

/**
 * Analyse the last session's working sets against the template's rep target.
 * `targetSets` supplies the rep range; we read the range from the first working
 * target (templates usually share one range across working sets).
 */
export function analyseProgression(
  lastWorkingSets: PerformedSet[],
  targetSets: TargetSet[],
  config: ProgressionConfig = defaultProgressionConfig,
): ProgressionResult {
  const working = lastWorkingSets.filter(
    (s) => s.completed && (s.type === 'working' || s.type === 'amrap' || s.type === 'failure'),
  );
  const target = targetSets.find((t) => t.type === 'working') ?? targetSets[0];
  const max = target?.repRangeMax;
  const min = target?.repRangeMin;

  if (working.length === 0 || max == null) {
    return { advice: 'insufficient_data', topRangeRatio: 0, message: MESSAGES.insufficient_data };
  }

  const atTop = working.filter((s) => (s.reps ?? 0) >= max).length;
  const topRangeRatio = atTop / working.length;

  if (topRangeRatio >= config.increaseThreshold) {
    return { advice: 'increase', topRangeRatio, message: MESSAGES.increase };
  }

  if (min != null) {
    const belowMin = working.filter((s) => (s.reps ?? 0) < min).length;
    if (belowMin / working.length > config.reduceBelowMinRatio) {
      return { advice: 'reduce', topRangeRatio, message: MESSAGES.reduce };
    }
  }

  return { advice: 'maintain', topRangeRatio, message: MESSAGES.maintain };
}

/** Estimated 1RM (Epley) — used for PR tracking and future RPE strategies (§35, §37). */
export function estimate1RM(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/** Total volume = Σ weight × reps over completed sets (§38). */
export function sessionVolume(sets: PerformedSet[]): number {
  return sets
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + (s.weight ?? 0) * (s.reps ?? 0), 0);
}
