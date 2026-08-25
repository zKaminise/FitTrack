/**
 * Educational macro targets (§48, §51). NOT medical/nutritional prescription.
 * Uses Mifflin-St Jeor for BMR, an activity factor, and a goal adjustment.
 *
 * Input is a minimal structural type so this module stays dependency-free and
 * unit-testable (the onboarding data satisfies it structurally).
 */
export interface NutritionInput {
  weightKg?: number;
  heightCm?: number;
  gender?: string;
  activityLevel?: string;
  nutritionGoal?: string;
  goalPrimary?: string;
}

export interface MacroTargets {
  kcal: number;
  protein: number;
  carb: number;
  fat: number;
}

const ACTIVITY_FACTOR: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export function estimateTargets(d: NutritionInput): MacroTargets {
  const weight = d.weightKg ?? 75;
  const height = d.heightCm ?? 175;
  const age = 30; // fallback when only age range is known
  const male = d.gender !== 'female';
  const bmr = 10 * weight + 6.25 * height - 5 * age + (male ? 5 : -161);
  const tdee = bmr * (ACTIVITY_FACTOR[d.activityLevel ?? 'moderate'] ?? 1.55);

  let kcal = tdee;
  if (d.nutritionGoal === 'deficit' || d.goalPrimary === 'fat_loss') kcal = tdee - 400;
  else if (d.nutritionGoal === 'surplus' || d.goalPrimary === 'hypertrophy') kcal = tdee + 300;

  const protein = Math.round(weight * 2); // ~2 g/kg
  const fat = Math.round((kcal * 0.25) / 9);
  const carb = Math.round((kcal - protein * 4 - fat * 9) / 4);
  return { kcal: Math.round(kcal), protein, carb: Math.max(0, carb), fat };
}
