import type { ISODate } from '@/domain/scheduling/dateUtils';

/** Types for the social / nutrition / profile / growth domains (§42–55, §59). */

// --- Profile & onboarding --------------------------------------------------

export interface Profile {
  userId: string;
  username: string;
  name: string;
  bio: string;
  avatarUrl: string | null;
  isPrivate: boolean; // private by default (§54)
}

export interface OnboardingData {
  // profile
  ageRange?: string;
  birthDate?: string;
  heightCm?: number;
  weightKg?: number;
  gender?: string;
  activityLevel?: string;
  // goal
  goalPrimary?: string;
  goalSecondary?: string;
  // experience
  experience?: string;
  // environment
  location?: string;
  equipment?: string[];
  // availability
  daysPerWeek?: number;
  minutesPerSession?: number;
  preferredDays?: number[];
  // preferences
  priorityMuscles?: string[];
  likedExercises?: string[];
  dislikedExercises?: string[];
  prefersMachines?: boolean;
  prefersFreeWeights?: boolean;
  wantsCardio?: boolean;
  // restrictions (private, voluntary)
  restrictions?: string;
  // nutrition
  nutritionGoal?: string;
  meals?: string[];
  dietaryRestrictions?: string[];
  // referral
  referralCodeUsed?: string;
}

export interface OnboardingState {
  data: OnboardingData;
  stepIndex: number;
  completed: boolean;
}

// --- Growth ----------------------------------------------------------------

export interface Referral {
  id: string;
  code: string;
  referredName?: string;
  status: 'pending' | 'confirmed';
  createdAt: string;
}

export type Tier = 'free' | 'pro' | 'referral_reward' | 'promotional';
export interface EntitlementState {
  tier: Tier;
  expiresAt?: string | null;
}

// --- Nutrition -------------------------------------------------------------

export interface Food {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carb: number;
  fat: number;
  serving: string; // e.g. "100 g", "1 unidade"
  isCustom?: boolean;
}

export interface MealEntry {
  id: string;
  foodId: string;
  name: string;
  quantity: number; // multiplier of serving
  kcal: number;
  protein: number;
  carb: number;
  fat: number;
}

export interface Meal {
  id: string;
  date: ISODate;
  slot: string; // 'breakfast' | 'lunch' | ...
  entries: MealEntry[];
}

// --- Social ----------------------------------------------------------------

export type PostKind = 'text' | 'photo' | 'workout' | 'record' | 'progress' | 'meal';

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  kind: PostKind;
  mediaUrl?: string | null;
  visibility: 'public' | 'followers' | 'club';
  clubId?: string | null;
  createdAt: string;
  likedBy: string[];
  comments: Comment[];
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface Follow {
  followerId: string;
  followeeId: string;
}

export type ClubRole = 'owner' | 'admin' | 'moderator' | 'member';

export interface Club {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  isPrivate: boolean;
  autoApprove: boolean;
  memberLimit?: number | null;
  rules?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  createdAt: string;
}

export interface ClubMember {
  clubId: string;
  userId: string;
  userName: string;
  role: ClubRole;
  approved: boolean;
}

// --- Club challenges (§27–28) ----------------------------------------------

export type ChallengeMetric = 'workouts' | 'checkins' | 'streak' | 'frequency';

export interface ClubChallenge {
  id: string;
  clubId: string;
  createdBy: string;
  name: string;
  description: string;
  metric: ChallengeMetric;
  goal: number;
  startDate: ISODate;
  endDate: ISODate;
  status: 'active' | 'ended';
  createdAt: string;
}

export interface ChallengeParticipant {
  challengeId: string;
  userId: string;
  userName: string;
  progress: number;
}

export interface AppNotification {
  id: string;
  kind: 'workout_today' | 'rest_over' | 'streak' | 'comment' | 'like' | 'follow' | 'club_invite';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
