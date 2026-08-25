import type { Equipment, Exercise, MuscleGroup, RegisterType } from './workout/types';

/**
 * Bulk exercise import parser/validator (§38). Pure — no I/O — so it can be
 * tested and reused. Validates rows and separates valid / invalid / duplicate
 * BEFORE anything is persisted.
 */
const MUSCLES: MuscleGroup[] = [
  'chest', 'back', 'legs', 'quads', 'hamstrings', 'glutes', 'shoulders', 'biceps', 'triceps',
  'abs', 'forearms', 'calves', 'lower_back', 'traps', 'cardio', 'full_body',
];
const EQUIPMENT: Equipment[] = [
  'none', 'machine', 'dumbbell', 'barbell', 'cable', 'smith', 'band', 'kettlebell', 'bench',
  'ball', 'trx', 'bodyweight', 'cardio_machine', 'other',
];
const REGISTER: RegisterType[] = ['weight_reps', 'reps', 'time', 'distance', 'weight_time'];

export interface ImportResult {
  valid: Omit<Exercise, 'id'>[];
  invalid: { row: number; reason: string }[];
  duplicates: string[];
}

type Raw = Record<string, unknown>;

function normalizeRows(text: string, format: 'json' | 'csv'): Raw[] {
  if (format === 'json') {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? (parsed as Raw[]) : [parsed as Raw];
  }
  // CSV: header + comma-separated (no embedded commas — dev importer).
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0]!.split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',');
    const row: Raw = {};
    headers.forEach((h, i) => (row[h] = (cells[i] ?? '').trim()));
    return row;
  });
}

function asList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === 'string' && v) return v.split('|').map((s) => s.trim()).filter(Boolean);
  return [];
}

export function parseExerciseImport(
  text: string,
  format: 'json' | 'csv',
  existingNames: string[] = [],
): ImportResult {
  const result: ImportResult = { valid: [], invalid: [], duplicates: [] };
  const existing = new Set(existingNames.map((n) => n.toLowerCase()));
  const seen = new Set<string>();

  let rows: Raw[];
  try {
    rows = normalizeRows(text, format);
  } catch (e) {
    return { valid: [], invalid: [{ row: 0, reason: `Formato inválido: ${(e as Error).message}` }], duplicates: [] };
  }

  rows.forEach((r, i) => {
    const row = i + 1;
    const name = String(r.name ?? '').trim();
    const primaryMuscle = String(r.primaryMuscle ?? '').trim() as MuscleGroup;
    const equipment = String(r.equipment ?? '').trim() as Equipment;

    if (!name) return void result.invalid.push({ row, reason: 'nome obrigatório' });
    if (!MUSCLES.includes(primaryMuscle)) return void result.invalid.push({ row, reason: `primaryMuscle inválido: ${primaryMuscle}` });
    if (!EQUIPMENT.includes(equipment)) return void result.invalid.push({ row, reason: `equipment inválido: ${equipment}` });

    const key = name.toLowerCase();
    if (existing.has(key) || seen.has(key)) return void result.duplicates.push(name);
    seen.add(key);

    const registerType = (REGISTER.includes(String(r.recordType ?? r.registerType) as RegisterType) ? (r.recordType ?? r.registerType) : 'weight_reps') as RegisterType;

    result.valid.push({
      name,
      aliases: asList(r.aliases),
      primaryMuscle,
      secondaryMuscles: asList(r.secondaryMuscles).filter((m) => MUSCLES.includes(m as MuscleGroup)) as MuscleGroup[],
      equipment,
      difficulty: (['beginner', 'intermediate', 'advanced'].includes(String(r.difficulty)) ? r.difficulty : 'beginner') as Exercise['difficulty'],
      registerType,
      unilateral: r.unilateral === true || r.unilateral === 'true',
      instructions: asList(r.instructions),
      mediaType: (['image', 'gif', 'video', 'none'].includes(String(r.mediaType)) ? r.mediaType : 'none') as Exercise['mediaType'],
      mediaUrl: r.mediaUrl ? String(r.mediaUrl) : null,
    });
  });

  return result;
}
