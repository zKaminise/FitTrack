/**
 * Pure row ↔ domain mappers for Supabase (§10, §9). No I/O — unit-testable.
 * Kept separate from repositories so mapping logic has its own tests.
 */
import type {
  PerformedSet,
  SessionExercise,
  TemplateExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '@/domain/workout/types';
import type { PeriodizationProgram, Schedule } from '@/domain/scheduling/types';
import type {
  AppNotification,
  Club,
  ClubMember,
  Comment,
  EntitlementState,
  Food,
  Meal,
  OnboardingData,
  Post,
  Profile,
  Referral,
} from '@/data/appTypes';

type Row = Record<string, any>;

// --- Profile ---------------------------------------------------------------
export function profileToRow(p: Profile) {
  return {
    user_id: p.userId,
    username: p.username,
    name: p.name,
    bio: p.bio,
    avatar_url: p.avatarUrl,
    is_private: p.isPrivate,
  };
}
export function profileFromRow(r: Row): Profile {
  return {
    userId: r.user_id,
    username: r.username ?? '',
    name: r.name ?? '',
    bio: r.bio ?? '',
    avatarUrl: r.avatar_url ?? null,
    isPrivate: r.is_private ?? true,
  };
}

// --- Onboarding ------------------------------------------------------------
export function onboardingToRow(userId: string, data: OnboardingData, stepIndex: number, completed: boolean) {
  return {
    user_id: userId,
    birth_date: data.birthDate ?? null,
    height_cm: data.heightCm ?? null,
    weight_kg: data.weightKg ?? null,
    gender: data.gender ?? null,
    activity_level: data.activityLevel ?? null,
    goal_primary: data.goalPrimary ?? null,
    goal_secondary: data.goalSecondary ?? null,
    experience: data.experience ?? null,
    location: data.location ?? null,
    equipment: data.equipment ?? [],
    days_per_week: data.daysPerWeek ?? null,
    minutes_per_session: data.minutesPerSession ?? null,
    priority_muscles: data.priorityMuscles ?? [],
    disliked_exercises: data.dislikedExercises ?? [],
    restrictions: data.restrictions ?? null,
    meals: data.meals ?? [],
    dietary_restrictions: data.dietaryRestrictions ?? [],
    current_step: stepIndex,
    completed,
    completed_at: completed ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}
export function onboardingFromRow(r: Row): { data: OnboardingData; stepIndex: number; completed: boolean } {
  return {
    data: {
      birthDate: r.birth_date ?? undefined,
      heightCm: r.height_cm ?? undefined,
      weightKg: r.weight_kg ?? undefined,
      gender: r.gender ?? undefined,
      activityLevel: r.activity_level ?? undefined,
      goalPrimary: r.goal_primary ?? undefined,
      goalSecondary: r.goal_secondary ?? undefined,
      experience: r.experience ?? undefined,
      location: r.location ?? undefined,
      equipment: r.equipment ?? [],
      daysPerWeek: r.days_per_week ?? undefined,
      minutesPerSession: r.minutes_per_session ?? undefined,
      priorityMuscles: r.priority_muscles ?? [],
      dislikedExercises: r.disliked_exercises ?? [],
      restrictions: r.restrictions ?? undefined,
      meals: r.meals ?? [],
      dietaryRestrictions: r.dietary_restrictions ?? [],
    },
    stepIndex: r.current_step ?? 0,
    completed: r.completed ?? !!r.completed_at,
  };
}

// --- Custom exercises (user-owned rows in the `exercises` table) -----------
export function exerciseToRow(userId: string, e: Row) {
  return {
    id: e.id,
    owner_id: userId,
    name: e.name,
    aliases: e.aliases ?? [],
    primary_muscle: e.primaryMuscle,
    secondary_muscles: e.secondaryMuscles ?? [],
    equipment: e.equipment,
    difficulty: e.difficulty ?? 'beginner',
    register_type: e.registerType ?? 'weight_reps',
    unilateral: !!e.unilateral,
    instructions: e.instructions ?? [],
    is_custom: true,
  };
}
export function exerciseFromRow(r: Row) {
  return {
    id: r.id,
    name: r.name,
    aliases: r.aliases ?? [],
    primaryMuscle: r.primary_muscle,
    secondaryMuscles: r.secondary_muscles ?? [],
    equipment: r.equipment,
    difficulty: r.difficulty ?? 'beginner',
    registerType: r.register_type ?? 'weight_reps',
    unilateral: !!r.unilateral,
    instructions: r.instructions ?? [],
    isCustom: true,
    ownerId: r.owner_id ?? null,
  };
}

// --- Templates -------------------------------------------------------------
export function workoutToRow(userId: string, t: WorkoutTemplate) {
  return { id: t.id, owner_id: userId, name: t.name, label: t.label ?? null };
}
export function workoutExerciseToRow(workoutId: string, te: TemplateExercise) {
  return {
    id: te.id,
    workout_id: workoutId,
    exercise_id: te.exerciseId,
    position: te.order,
    target_sets: te.targetSets,
    superset_group: te.supersetGroup ?? null,
    notes: te.notes ?? null,
  };
}
export function templateFromRows(workout: Row, exercises: Row[]): WorkoutTemplate {
  return {
    id: workout.id,
    name: workout.name,
    label: workout.label ?? undefined,
    exercises: exercises
      .filter((e) => e.workout_id === workout.id)
      .sort((a, b) => a.position - b.position)
      .map((e) => ({
        id: e.id,
        exerciseId: e.exercise_id,
        order: e.position,
        targetSets: e.target_sets ?? [],
        supersetGroup: e.superset_group ?? null,
        notes: e.notes ?? undefined,
      })),
  };
}

// --- Program (schedule) ----------------------------------------------------
export function programToRow(userId: string, id: string, schedule: Schedule) {
  return { id, owner_id: userId, name: 'Programa', is_active: true, schedule_kind: schedule.kind, schedule };
}
export function scheduleFromRow(r: Row): Schedule | null {
  return (r?.schedule as Schedule) ?? null;
}

// --- Periodization ---------------------------------------------------------
export function periodizationToRow(userId: string, p: PeriodizationProgram) {
  return { id: p.id, owner_id: userId, name: p.name, start_date: p.startDate, loops: !p.once };
}
export function periodizationWeekToRow(periodizationId: string, w: PeriodizationProgram['weeks'][number], position: number) {
  return {
    periodization_id: periodizationId,
    position,
    name: w.name,
    rep_range_min: w.repRangeMin ?? null,
    rep_range_max: w.repRangeMax ?? null,
    intensity_pct: w.intensityPct ?? null,
    rir: w.rir ?? null,
    rpe: w.rpe ?? null,
    rest_seconds: w.restSeconds ?? null,
    sets: w.sets ?? null,
  };
}
export function periodizationFromRows(program: Row, weeks: Row[]): PeriodizationProgram {
  return {
    id: program.id,
    name: program.name,
    startDate: program.start_date,
    once: !program.loops,
    weeks: weeks
      .filter((w) => w.periodization_id === program.id)
      .sort((a, b) => a.position - b.position)
      .map((w) => ({
        name: w.name,
        repRangeMin: w.rep_range_min ?? undefined,
        repRangeMax: w.rep_range_max ?? undefined,
        intensityPct: w.intensity_pct ?? undefined,
        rir: w.rir ?? undefined,
        rpe: w.rpe ?? undefined,
        restSeconds: w.rest_seconds ?? undefined,
        sets: w.sets ?? undefined,
      })),
  };
}

// --- Sessions --------------------------------------------------------------
export function sessionToRow(userId: string, s: WorkoutSession) {
  return {
    id: s.id,
    owner_id: userId,
    workout_id: s.templateId || null,
    template_name: s.templateName,
    session_date: s.date,
    started_at: s.startedAt,
    finished_at: s.finishedAt ?? null,
    status: s.status,
    feeling: s.feeling ?? null,
    note: s.note ?? null,
  };
}
export function sessionExerciseToRow(sessionId: string, e: SessionExercise) {
  return {
    id: e.id,
    session_id: sessionId,
    planned_exercise_id: e.plannedExerciseId,
    performed_exercise_id: e.performedExerciseId,
    substitution_reason: e.substitutionReason ?? null,
    position: e.order,
    superset_group: e.supersetGroup ?? null,
    notes: e.notes ?? null,
  };
}
export function setToRow(sessionExerciseId: string, s: PerformedSet, position: number) {
  return {
    id: s.id,
    session_exercise_id: sessionExerciseId,
    position,
    set_type: s.type,
    weight: s.weight ?? null,
    reps: s.reps ?? null,
    time_seconds: s.timeSeconds ?? null,
    distance_meters: s.distanceMeters ?? null,
    completed: s.completed,
    completed_at: s.completedAt ?? null,
  };
}
export function sessionFromRows(session: Row, exercises: Row[], sets: Row[]): WorkoutSession {
  return {
    id: session.id,
    templateId: session.workout_id ?? '',
    templateName: session.template_name,
    date: session.session_date,
    startedAt: session.started_at,
    finishedAt: session.finished_at ?? undefined,
    status: session.status,
    feeling: session.feeling ?? undefined,
    note: session.note ?? undefined,
    exercises: exercises
      .filter((e) => e.session_id === session.id)
      .sort((a, b) => a.position - b.position)
      .map((e) => ({
        id: e.id,
        plannedExerciseId: e.planned_exercise_id,
        performedExerciseId: e.performed_exercise_id,
        substitutionReason: e.substitution_reason ?? undefined,
        order: e.position,
        supersetGroup: e.superset_group ?? null,
        notes: e.notes ?? undefined,
        sets: sets
          .filter((st) => st.session_exercise_id === e.id)
          .sort((a, b) => a.position - b.position)
          .map(
            (st): PerformedSet => ({
              id: st.id,
              type: st.set_type,
              weight: st.weight ?? undefined,
              reps: st.reps ?? undefined,
              timeSeconds: st.time_seconds ?? undefined,
              distanceMeters: st.distance_meters ?? undefined,
              completed: st.completed,
              completedAt: st.completed_at ?? undefined,
            }),
          ),
      })),
  };
}

// --- Nutrition -------------------------------------------------------------
export function bodyWeightToRow(userId: string, l: { id: string; date: string; weightKg: number }) {
  return { id: l.id, owner_id: userId, logged_on: l.date, weight_kg: l.weightKg };
}
export function bodyWeightFromRow(r: Row) {
  return { id: r.id, date: r.logged_on, weightKg: r.weight_kg };
}
export function foodToRow(userId: string, f: Food) {
  return { id: f.id, owner_id: userId, name: f.name, kcal: f.kcal, protein_g: f.protein, carb_g: f.carb, fat_g: f.fat, serving: f.serving };
}
export function foodFromRow(r: Row): Food {
  return { id: r.id, name: r.name, kcal: r.kcal ?? 0, protein: r.protein_g ?? 0, carb: r.carb_g ?? 0, fat: r.fat_g ?? 0, serving: r.serving ?? '1 porção', isCustom: !!r.owner_id };
}
export function mealToRow(userId: string, m: Meal) {
  return { id: m.id, owner_id: userId, meal_date: m.date, slot: m.slot };
}
export function mealEntryToRow(mealId: string, e: Meal['entries'][number]) {
  return { id: e.id, meal_id: mealId, food_id: e.foodId, name: e.name, quantity: e.quantity, kcal: e.kcal, protein_g: e.protein, carb_g: e.carb, fat_g: e.fat };
}
export function mealFromRows(meal: Row, entries: Row[]): Meal {
  return {
    id: meal.id,
    date: meal.meal_date,
    slot: meal.slot,
    entries: entries
      .filter((e) => e.meal_id === meal.id)
      .map((e) => ({ id: e.id, foodId: e.food_id, name: e.name, quantity: e.quantity ?? 1, kcal: e.kcal ?? 0, protein: e.protein_g ?? 0, carb: e.carb_g ?? 0, fat: e.fat_g ?? 0 })),
  };
}

// --- Social ----------------------------------------------------------------
export function postToRow(p: Post) {
  return { id: p.id, author_id: p.authorId, body: p.body, media_url: p.mediaUrl ?? null, kind: p.kind, visibility: p.visibility, club_id: p.clubId ?? null, created_at: p.createdAt };
}
export function postFromRows(post: Row, authorName: string, comments: Row[], likes: Row[]): Post {
  return {
    id: post.id,
    authorId: post.author_id,
    authorName,
    body: post.body ?? '',
    kind: post.kind,
    mediaUrl: post.media_url ?? null,
    visibility: post.visibility,
    clubId: post.club_id ?? null,
    createdAt: post.created_at,
    likedBy: likes.filter((l) => l.post_id === post.id).map((l) => l.user_id),
    comments: comments
      .filter((c) => c.post_id === post.id)
      .map((c): Comment => ({ id: c.id, authorId: c.author_id, authorName: c.author_name ?? 'Usuário', body: c.body, createdAt: c.created_at })),
  };
}
export function clubToRow(c: Club) {
  return { id: c.id, owner_id: c.ownerId, name: c.name, description: c.description, category: c.category, is_private: c.isPrivate, auto_approve: c.autoApprove, member_limit: c.memberLimit ?? null, avatar_url: c.avatarUrl ?? null, cover_url: c.coverUrl ?? null };
}
export function clubFromRow(r: Row): Club {
  return { id: r.id, ownerId: r.owner_id, name: r.name, description: r.description ?? '', category: r.category ?? '', isPrivate: r.is_private ?? false, autoApprove: r.auto_approve ?? true, memberLimit: r.member_limit ?? null, rules: r.rules ?? undefined, avatarUrl: r.avatar_url ?? null, coverUrl: r.cover_url ?? null, createdAt: r.created_at };
}
export function clubMemberToRow(m: ClubMember) {
  return { club_id: m.clubId, user_id: m.userId, role: m.role, approved: m.approved };
}
export function clubMemberFromRow(r: Row): ClubMember {
  return { clubId: r.club_id, userId: r.user_id, userName: r.user_name ?? 'Membro', role: r.role, approved: r.approved ?? true };
}
export function referralToRow(referrerId: string, r: Referral) {
  return { id: r.id, referrer_id: referrerId, code: r.code, status: r.status, created_at: r.createdAt };
}
export function referralFromRow(r: Row): Referral {
  return { id: r.id, code: r.code, referredName: r.referred_name ?? undefined, status: r.status, createdAt: r.created_at };
}
export function notificationFromRow(r: Row): AppNotification {
  return { id: r.id, kind: r.kind, title: r.payload?.title ?? '', body: r.payload?.body ?? '', read: r.read ?? false, createdAt: r.created_at };
}
export function entitlementFromRow(r: Row): EntitlementState {
  return { tier: r.tier ?? 'free', expiresAt: r.expires_at ?? null };
}
