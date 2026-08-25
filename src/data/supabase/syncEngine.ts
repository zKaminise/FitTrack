/**
 * Sync engine (§9, §17–19). Plain async orchestration over the repositories,
 * so the provider stays thin. Pull replaces local with the account's remote
 * state on login; push mirrors local changes upward (last-write-wins per record,
 * §20 — finished sessions are upserted by id, never wiped).
 */
import type { Exercise, WorkoutSession, WorkoutTemplate } from '@/domain/workout/types';
import { registerExercises } from '@/data/exerciseRegistry';
import type { PeriodizationProgram, Schedule } from '@/domain/scheduling/types';
import type { AppNotification, Club, ClubMember, EntitlementState, Food, Meal, OnboardingData, Post, Profile, Referral } from '@/data/appTypes';
import { FOODS_SEED } from '@/data/foodsSeed';
import {
  clubRepository,
  growthRepository,
  nutritionRepository,
  onboardingRepository,
  profileRepository,
  sessionRepository,
  socialRepository,
  workoutRepository,
} from './repositories';

export interface TrainingSnapshot {
  templates: WorkoutTemplate[];
  schedule: Schedule | null;
  periodization: PeriodizationProgram | null;
  sessions: WorkoutSession[];
  bodyWeightLogs: { id: string; date: string; weightKg: number }[];
  customExercises: Exercise[];
}

export interface AppSnapshot {
  profile: Profile;
  onboarding: { data: OnboardingData; stepIndex: number; completed: boolean };
  meals: Meal[];
  foods: Food[];
  referrals: Referral[];
  entitlement: EntitlementState;
  notifications: AppNotification[];
  posts: Post[];
  follows: { followerId: string; followeeId: string }[];
  clubs: Club[];
  clubMembers: ClubMember[];
}

/** Non-fatal fetch — social reads shouldn't break the whole pull if RLS/network hiccups. */
async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

export async function pullTraining(userId: string): Promise<TrainingSnapshot> {
  const [templates, schedule, periodization, sessions, bodyWeightLogs, customExercises] = await Promise.all([
    workoutRepository.listTemplates(userId),
    workoutRepository.getProgram(userId),
    workoutRepository.getPeriodization(userId),
    sessionRepository.list(userId),
    nutritionRepository.listBodyWeight(userId),
    workoutRepository.listCustomExercises(userId),
  ]);
  // Register pulled custom exercises so name/detail lookups resolve.
  registerExercises(customExercises as Exercise[]);
  return { templates, schedule, periodization, sessions, bodyWeightLogs, customExercises: customExercises as Exercise[] };
}

export async function pullApp(userId: string, currentProfile: Profile): Promise<AppSnapshot> {
  const [profile, onboarding, meals, customFoods, referrals, entitlement, notifications, posts, follows, clubs, clubMembers] =
    await Promise.all([
      safe(profileRepository.get(userId), null),
      safe(onboardingRepository.get(userId), null),
      safe(nutritionRepository.listMeals(userId), []),
      safe(nutritionRepository.listCustomFoods(userId), []),
      safe(growthRepository.listReferrals(userId), []),
      safe(growthRepository.getEntitlement(userId), { tier: 'free' as const }),
      safe(growthRepository.listNotifications(userId), []),
      safe(socialRepository.listFeed(userId), []),
      safe(socialRepository.listFollows(userId), []),
      safe(clubRepository.listClubs(), []),
      safe(clubRepository.listMembers(), []),
    ]);
  return {
    profile: profile ?? currentProfile,
    onboarding: onboarding ?? { data: { meals: ['breakfast', 'lunch', 'snack', 'dinner'] }, stepIndex: 0, completed: false },
    meals,
    foods: [...FOODS_SEED, ...customFoods],
    referrals,
    entitlement,
    notifications,
    posts,
    follows,
    clubs,
    clubMembers,
  };
}

export async function pushTraining(userId: string, s: TrainingSnapshot): Promise<void> {
  // Custom exercises first — templates/sessions reference them by FK.
  await workoutRepository.pushCustomExercises(userId, s.customExercises);
  await workoutRepository.pushTemplates(userId, s.templates);
  await workoutRepository.pushProgram(userId, s.schedule);
  await workoutRepository.pushPeriodization(userId, s.periodization);
  await sessionRepository.pushSessions(userId, s.sessions);
  await nutritionRepository.pushBodyWeight(userId, s.bodyWeightLogs);
}

export async function pushApp(
  userId: string,
  s: { profile: Profile; onboarding: AppSnapshot['onboarding']; meals: Meal[]; foods: Food[] },
): Promise<void> {
  await profileRepository.upsert(s.profile);
  await onboardingRepository.upsert(userId, s.onboarding.data, s.onboarding.stepIndex, s.onboarding.completed);
  await nutritionRepository.pushMeals(userId, s.meals);
  await nutritionRepository.pushCustomFoods(userId, s.foods);
  // Referrals are created server-side (anti-abuse, §42) — read-only from client.
}
