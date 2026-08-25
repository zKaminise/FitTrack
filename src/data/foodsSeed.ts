import type { Food } from './appTypes';

/** Seed nutrition database (§50). Macros per stated serving. Ready to be
 *  replaced/augmented by an external nutrition source via an adapter later. */
export const FOODS_SEED: Food[] = [
  { id: 'food_arroz', name: 'Arroz branco cozido', kcal: 128, protein: 2.5, carb: 28, fat: 0.2, serving: '100 g' },
  { id: 'food_feijao', name: 'Feijão carioca cozido', kcal: 76, protein: 4.8, carb: 13.6, fat: 0.5, serving: '100 g' },
  { id: 'food_frango', name: 'Peito de frango grelhado', kcal: 165, protein: 31, carb: 0, fat: 3.6, serving: '100 g' },
  { id: 'food_ovo', name: 'Ovo cozido', kcal: 78, protein: 6.3, carb: 0.6, fat: 5.3, serving: '1 unidade' },
  { id: 'food_batata_doce', name: 'Batata-doce cozida', kcal: 86, protein: 1.6, carb: 20, fat: 0.1, serving: '100 g' },
  { id: 'food_aveia', name: 'Aveia em flocos', kcal: 389, protein: 16.9, carb: 66, fat: 6.9, serving: '100 g' },
  { id: 'food_banana', name: 'Banana', kcal: 89, protein: 1.1, carb: 23, fat: 0.3, serving: '1 unidade' },
  { id: 'food_whey', name: 'Whey protein', kcal: 120, protein: 24, carb: 3, fat: 1.5, serving: '1 scoop (30 g)' },
  { id: 'food_leite', name: 'Leite desnatado', kcal: 35, protein: 3.4, carb: 5, fat: 0.1, serving: '100 ml' },
  { id: 'food_pao', name: 'Pão francês', kcal: 150, protein: 4.9, carb: 29, fat: 1.5, serving: '1 unidade (50 g)' },
  { id: 'food_carne', name: 'Patinho bovino grelhado', kcal: 187, protein: 32, carb: 0, fat: 6, serving: '100 g' },
  { id: 'food_tilapia', name: 'Tilápia grelhada', kcal: 128, protein: 26, carb: 0, fat: 2.7, serving: '100 g' },
  { id: 'food_brocolis', name: 'Brócolis cozido', kcal: 35, protein: 2.4, carb: 7, fat: 0.4, serving: '100 g' },
  { id: 'food_azeite', name: 'Azeite de oliva', kcal: 90, protein: 0, carb: 0, fat: 10, serving: '1 colher (10 ml)' },
  { id: 'food_iogurte', name: 'Iogurte natural', kcal: 61, protein: 3.5, carb: 4.7, fat: 3.3, serving: '100 g' },
  { id: 'food_maca', name: 'Maçã', kcal: 52, protein: 0.3, carb: 14, fat: 0.2, serving: '1 unidade' },
  { id: 'food_castanha', name: 'Castanha-do-pará', kcal: 66, protein: 1.4, carb: 1.2, fat: 6.7, serving: '1 unidade (10 g)' },
  { id: 'food_tapioca', name: 'Tapioca', kcal: 240, protein: 0, carb: 60, fat: 0, serving: '100 g' },
];
