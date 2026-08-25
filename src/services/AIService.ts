import type { WorkoutTemplate } from '@/domain/workout/types';
import type { Schedule } from '@/domain/scheduling/types';
import { generateProgram, type GeneratorInput } from '@/domain/generator';
import { allExercises, getExercise } from '@/data/exerciseRegistry';
import { makeId } from '@/data/ids';
import { env } from '@/config/env';

/**
 * AI abstraction (§63–64). ALL real model calls run server-side (Supabase Edge
 * Functions) — never ship an API key in the client. Providers are swappable:
 *   MockProvider      → deterministic, works offline/in demo
 *   OpenAIProvider    → calls the `ai` Edge Function with provider=openai
 *   AnthropicProvider → calls the `ai` Edge Function with provider=anthropic
 * Generators return PROPOSALS the user explicitly applies; the model never
 * mutates data on its own.
 */
export const AI_DISCLAIMER =
  'As sugestões do aplicativo são informativas e não substituem avaliação de médico, ' +
  'nutricionista ou profissional de Educação Física.';

export interface WorkoutProposal {
  summary: string;
  templates: WorkoutTemplate[];
  schedule: Schedule;
  disclaimer: string;
}

export interface MealPlanMeal {
  slot: string;
  items: { name: string; quantity: string; kcal: number }[];
}
export interface MealPlanProposal {
  summary: string;
  targetKcal: number;
  meals: MealPlanMeal[];
  disclaimer: string;
}

export interface AIService {
  readonly configured: boolean;
  generateWorkout(input: GeneratorInput): Promise<WorkoutProposal>;
  explainExercise(exerciseId: string): Promise<string>;
  generateMealPlan(input: { kcal: number; meals: string[]; goal?: string }): Promise<MealPlanProposal>;
}

// --- Mock (deterministic, always available) --------------------------------

const mockProvider: AIService = {
  configured: true,
  async generateWorkout(input) {
    const program = generateProgram(input, allExercises(), makeId);
    return { ...program, disclaimer: AI_DISCLAIMER };
  },
  async explainExercise(exerciseId) {
    const ex = getExercise(exerciseId);
    if (!ex) return 'Exercício não encontrado.';
    return `${ex.name} trabalha principalmente ${ex.primaryMuscle}. ${ex.instructions.join(' ')}`;
  },
  async generateMealPlan({ kcal, meals, goal }) {
    const perMeal = Math.round(kcal / Math.max(1, meals.length));
    return {
      summary: `Plano de ${kcal} kcal distribuído em ${meals.length} refeições (${goal ?? 'objetivo geral'}).`,
      targetKcal: kcal,
      meals: meals.map((slot) => ({
        slot,
        items: [
          { name: 'Fonte de proteína magra', quantity: '150 g', kcal: Math.round(perMeal * 0.4) },
          { name: 'Carboidrato complexo', quantity: '100 g', kcal: Math.round(perMeal * 0.4) },
          { name: 'Vegetais / gordura boa', quantity: 'à vontade', kcal: Math.round(perMeal * 0.2) },
        ],
      })),
      disclaimer: AI_DISCLAIMER,
    };
  },
};

// --- Remote providers (call the Edge Function; require configuration) -------

function remoteProvider(provider: 'openai' | 'anthropic'): AIService {
  const notReady = () =>
    Promise.reject(
      new Error(`AIService (${provider}) não configurado: implante a Edge Function 'ai' e defina os secrets no servidor (§63).`),
    );
  return {
    configured: false,
    generateWorkout: notReady,
    explainExercise: notReady,
    generateMealPlan: notReady,
  };
}

export function getAIService(): AIService {
  switch (env.aiProvider) {
    case 'openai':
      return remoteProvider('openai');
    case 'anthropic':
      return remoteProvider('anthropic');
    default:
      return mockProvider;
  }
}
