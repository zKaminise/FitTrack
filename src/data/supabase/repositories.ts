/**
 * Supabase repositories (§9, §10–16, §22–26). Grouped by domain; the only place
 * that talks to the database. Screens/stores never call Supabase directly.
 * RLS (0002_rls.sql) enforces that every query touches only the caller's rows.
 */
import type { WorkoutSession, WorkoutTemplate } from '@/domain/workout/types';
import type { PeriodizationProgram, Schedule } from '@/domain/scheduling/types';
import type { Club, ClubMember, Food, Meal, OnboardingData, Post, Profile, Referral } from '@/data/appTypes';
import { getSupabase, isSupabaseConfigured } from './client';
import { makeId } from '@/data/ids';
import * as M from './mappers';

const sb = () => getSupabase();

export function backendReady(): boolean {
  return isSupabaseConfigured();
}

// --- Profile ---------------------------------------------------------------
export const profileRepository = {
  async get(userId: string): Promise<Profile | null> {
    const { data, error } = await sb().from('user_profiles').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data ? M.profileFromRow(data) : null;
  },
  async ensure(userId: string, name: string, email: string): Promise<Profile> {
    const existing = await this.get(userId);
    if (existing) return existing;
    const username = (email.split('@')[0] ?? `user${Date.now()}`).toLowerCase().replace(/[^a-z0-9_.]/g, '');
    const profile: Profile = { userId, username, name, bio: '', avatarUrl: null, isPrivate: true };
    const { error } = await sb().from('user_profiles').upsert(M.profileToRow(profile));
    if (error) throw error;
    return profile;
  },
  async upsert(p: Profile): Promise<void> {
    const { error } = await sb().from('user_profiles').upsert(M.profileToRow(p));
    if (error) throw error;
  },
};

// --- Onboarding ------------------------------------------------------------
export const onboardingRepository = {
  async get(userId: string) {
    const { data, error } = await sb().from('onboarding_profiles').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data ? M.onboardingFromRow(data) : null;
  },
  async upsert(userId: string, data: OnboardingData, stepIndex: number, completed: boolean): Promise<void> {
    const { error } = await sb().from('onboarding_profiles').upsert(M.onboardingToRow(userId, data, stepIndex, completed));
    if (error) throw error;
  },
};

// --- Workouts (templates) + program + periodization ------------------------
export const workoutRepository = {
  async listCustomExercises(userId: string) {
    const { data, error } = await sb().from('exercises').select('*').eq('owner_id', userId);
    if (error) throw error;
    return (data ?? []).map(M.exerciseFromRow);
  },
  async pushCustomExercises(userId: string, exercises: { id: string; isCustom?: boolean }[]) {
    const custom = exercises.filter((e) => e.isCustom);
    if (!custom.length) return;
    const { error } = await sb().from('exercises').upsert(custom.map((e) => M.exerciseToRow(userId, e)));
    if (error) throw error;
  },
  async listTemplates(userId: string): Promise<WorkoutTemplate[]> {
    const [{ data: workouts, error: e1 }, { data: exercises, error: e2 }] = await Promise.all([
      sb().from('workouts').select('*').eq('owner_id', userId).eq('archived', false),
      sb().from('workout_exercises').select('*'),
    ]);
    if (e1) throw e1;
    if (e2) throw e2;
    return (workouts ?? []).map((w) => M.templateFromRows(w, exercises ?? []));
  },

  async pushTemplates(userId: string, templates: WorkoutTemplate[]): Promise<void> {
    // Upsert parents; delete templates removed locally.
    if (templates.length) {
      const { error } = await sb().from('workouts').upsert(templates.map((t) => M.workoutToRow(userId, t)));
      if (error) throw error;
    }
    const { data: remote } = await sb().from('workouts').select('id').eq('owner_id', userId);
    const localIds = new Set(templates.map((t) => t.id));
    const toDelete = (remote ?? []).map((r) => r.id).filter((id) => !localIds.has(id));
    if (toDelete.length) await sb().from('workouts').delete().in('id', toDelete);

    // Replace children per workout (handles reorder/removal deterministically).
    const workoutIds = templates.map((t) => t.id);
    if (workoutIds.length) await sb().from('workout_exercises').delete().in('workout_id', workoutIds);
    const exRows = templates.flatMap((t) => t.exercises.map((te) => M.workoutExerciseToRow(t.id, te)));
    if (exRows.length) {
      const { error } = await sb().from('workout_exercises').upsert(exRows);
      if (error) throw error;
    }
  },

  async getProgram(userId: string): Promise<Schedule | null> {
    const { data, error } = await sb().from('workout_programs').select('*').eq('owner_id', userId).eq('is_active', true).maybeSingle();
    if (error) throw error;
    return data ? M.scheduleFromRow(data) : null;
  },
  async pushProgram(userId: string, schedule: Schedule | null): Promise<void> {
    if (!schedule) return;
    const { data } = await sb().from('workout_programs').select('id').eq('owner_id', userId).eq('is_active', true).limit(1);
    const id = data?.[0]?.id ?? makeId('prog');
    const { error } = await sb().from('workout_programs').upsert(M.programToRow(userId, id, schedule));
    if (error) throw error;
  },

  async getPeriodization(userId: string): Promise<PeriodizationProgram | null> {
    const { data: programs, error } = await sb().from('periodization_programs').select('*').eq('owner_id', userId).limit(1);
    if (error) throw error;
    const program = programs?.[0];
    if (!program) return null;
    const { data: weeks } = await sb().from('periodization_weeks').select('*').eq('periodization_id', program.id);
    return M.periodizationFromRows(program, weeks ?? []);
  },
  async pushPeriodization(userId: string, program: PeriodizationProgram | null): Promise<void> {
    // Clear existing, then write current (or nothing when removed).
    const { data: existing } = await sb().from('periodization_programs').select('id').eq('owner_id', userId);
    const ids = (existing ?? []).map((r) => r.id);
    if (ids.length) await sb().from('periodization_programs').delete().in('id', ids);
    if (!program) return;
    const { error } = await sb().from('periodization_programs').upsert(M.periodizationToRow(userId, program));
    if (error) throw error;
    const weekRows = program.weeks.map((w, i) => M.periodizationWeekToRow(program.id, w, i));
    if (weekRows.length) await sb().from('periodization_weeks').upsert(weekRows);
  },
};

// --- Sessions (immutable history; upsert by id, never delete children) ------
export const sessionRepository = {
  async list(userId: string): Promise<WorkoutSession[]> {
    const { data: sessions, error } = await sb().from('workout_sessions').select('*').eq('owner_id', userId).order('session_date', { ascending: false });
    if (error) throw error;
    if (!sessions?.length) return [];
    const sessionIds = sessions.map((s) => s.id);
    const { data: exercises } = await sb().from('workout_session_exercises').select('*').in('session_id', sessionIds);
    const exIds = (exercises ?? []).map((e) => e.id);
    const { data: sets } = exIds.length ? await sb().from('workout_sets').select('*').in('session_exercise_id', exIds) : { data: [] as any[] };
    return sessions.map((s) => M.sessionFromRows(s, exercises ?? [], sets ?? []));
  },
  async pushSessions(userId: string, sessions: WorkoutSession[]): Promise<void> {
    if (!sessions.length) return;
    const sessionRows = sessions.map((s) => M.sessionToRow(userId, s));
    const exRows = sessions.flatMap((s) => s.exercises.map((e) => M.sessionExerciseToRow(s.id, e)));
    const setRows = sessions.flatMap((s) => s.exercises.flatMap((e) => e.sets.map((st, i) => M.setToRow(e.id, st, i))));
    let { error } = await sb().from('workout_sessions').upsert(sessionRows);
    if (error) throw error;
    if (exRows.length) ({ error } = await sb().from('workout_session_exercises').upsert(exRows));
    if (error) throw error;
    if (setRows.length) ({ error } = await sb().from('workout_sets').upsert(setRows));
    if (error) throw error;
  },
};

// --- Nutrition + body weight ----------------------------------------------
export const nutritionRepository = {
  async listBodyWeight(userId: string) {
    const { data, error } = await sb().from('body_weight_logs').select('*').eq('owner_id', userId);
    if (error) throw error;
    return (data ?? []).map(M.bodyWeightFromRow);
  },
  async pushBodyWeight(userId: string, logs: { id: string; date: string; weightKg: number }[]) {
    if (!logs.length) return;
    const { error } = await sb().from('body_weight_logs').upsert(logs.map((l) => M.bodyWeightToRow(userId, l)), { onConflict: 'owner_id,logged_on' });
    if (error) throw error;
  },
  async listCustomFoods(userId: string): Promise<Food[]> {
    const { data, error } = await sb().from('foods').select('*').eq('owner_id', userId);
    if (error) throw error;
    return (data ?? []).map(M.foodFromRow);
  },
  async pushCustomFoods(userId: string, foods: Food[]) {
    const custom = foods.filter((f) => f.isCustom);
    if (!custom.length) return;
    const { error } = await sb().from('foods').upsert(custom.map((f) => M.foodToRow(userId, f)));
    if (error) throw error;
  },
  async listMeals(userId: string): Promise<Meal[]> {
    const { data: meals, error } = await sb().from('meals').select('*').eq('owner_id', userId);
    if (error) throw error;
    if (!meals?.length) return [];
    const { data: entries } = await sb().from('meal_entries').select('*').in('meal_id', meals.map((m) => m.id));
    return meals.map((m) => M.mealFromRows(m, entries ?? []));
  },
  async pushMeals(userId: string, meals: Meal[]) {
    if (!meals.length) return;
    const { error } = await sb().from('meals').upsert(meals.map((m) => M.mealToRow(userId, m)));
    if (error) throw error;
    const mealIds = meals.map((m) => m.id);
    await sb().from('meal_entries').delete().in('meal_id', mealIds);
    const entryRows = meals.flatMap((m) => m.entries.map((e) => M.mealEntryToRow(m.id, e)));
    if (entryRows.length) await sb().from('meal_entries').upsert(entryRows);
  },
};

// --- Growth (entitlement, referrals, notifications) ------------------------
export const growthRepository = {
  async getEntitlement(userId: string) {
    const { data, error } = await sb().from('subscriptions').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data ? M.entitlementFromRow(data) : { tier: 'free' as const };
  },
  async listReferrals(userId: string): Promise<Referral[]> {
    const { data, error } = await sb().from('referrals').select('*').eq('referrer_id', userId);
    if (error) throw error;
    return (data ?? []).map(M.referralFromRow);
  },
  async pushReferrals(userId: string, referrals: Referral[]) {
    if (!referrals.length) return;
    const { error } = await sb().from('referrals').upsert(referrals.map((r) => M.referralToRow(userId, r)));
    if (error) throw error;
  },
  async listNotifications(userId: string) {
    const { data, error } = await sb().from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return (data ?? []).map(M.notificationFromRow);
  },
};

// --- Social (feed, follows, blocks) ---------------------------------------
export const socialRepository = {
  async listFeed(userId: string, limit = 20, before?: string): Promise<Post[]> {
    let q = sb().from('posts').select('*').order('created_at', { ascending: false }).limit(limit);
    if (before) q = q.lt('created_at', before);
    const { data: posts, error } = await q;
    if (error) throw error;
    if (!posts?.length) return [];
    const ids = posts.map((p) => p.id);
    const [{ data: comments }, { data: likes }, { data: profiles }] = await Promise.all([
      sb().from('comments').select('*').in('post_id', ids),
      sb().from('post_likes').select('*').in('post_id', ids),
      sb().from('user_profiles').select('user_id,name').in('user_id', posts.map((p) => p.author_id)),
    ]);
    const nameOf = (id: string) => (profiles ?? []).find((pr) => pr.user_id === id)?.name ?? 'Usuário';
    return posts.map((p) => M.postFromRows(p, nameOf(p.author_id), comments ?? [], likes ?? []));
  },
  async createPost(p: Post) {
    const { error } = await sb().from('posts').upsert(M.postToRow(p));
    if (error) throw error;
  },
  async deletePost(id: string) {
    const { error } = await sb().from('posts').delete().eq('id', id);
    if (error) throw error;
  },
  async setLike(postId: string, userId: string, liked: boolean) {
    if (liked) await sb().from('post_likes').upsert({ post_id: postId, user_id: userId });
    else await sb().from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
  },
  async addComment(postId: string, userId: string, body: string, commentId: string) {
    // Upsert by the client-generated id so a retry can't duplicate (§31).
    const { error } = await sb().from('comments').upsert({ id: commentId, post_id: postId, author_id: userId, body });
    if (error) throw error;
  },
  async listFollows(userId: string) {
    const { data, error } = await sb().from('follows').select('*').or(`follower_id.eq.${userId},followee_id.eq.${userId}`);
    if (error) throw error;
    return (data ?? []).map((r) => ({ followerId: r.follower_id, followeeId: r.followee_id }));
  },
  async follow(followerId: string, followeeId: string) {
    await sb().from('follows').upsert({ follower_id: followerId, followee_id: followeeId });
  },
  async unfollow(followerId: string, followeeId: string) {
    await sb().from('follows').delete().eq('follower_id', followerId).eq('followee_id', followeeId);
  },
};

// --- Clubs -----------------------------------------------------------------
export const clubRepository = {
  async listClubs(): Promise<Club[]> {
    const { data, error } = await sb().from('clubs').select('*');
    if (error) throw error;
    return (data ?? []).map(M.clubFromRow);
  },
  async listMembers(): Promise<ClubMember[]> {
    const { data, error } = await sb().from('club_members').select('*');
    if (error) throw error;
    return (data ?? []).map(M.clubMemberFromRow);
  },
  async createClub(c: Club, owner: ClubMember) {
    const { error } = await sb().from('clubs').upsert(M.clubToRow(c));
    if (error) throw error;
    await sb().from('club_members').upsert(M.clubMemberToRow(owner));
  },
  async join(m: ClubMember) {
    await sb().from('club_members').upsert(M.clubMemberToRow(m));
  },
  async leave(clubId: string, userId: string) {
    await sb().from('club_members').delete().eq('club_id', clubId).eq('user_id', userId);
  },
};
