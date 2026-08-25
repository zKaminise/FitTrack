import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import type {
  AppNotification,
  ChallengeMetric,
  ChallengeParticipant,
  Club,
  ClubChallenge,
  ClubMember,
  ClubRole,
  Comment,
  EntitlementState,
  Food,
  Meal,
  MealEntry,
  OnboardingData,
  OnboardingState,
  Post,
  PostKind,
  Profile,
  Referral,
  Tier,
} from './appTypes';
import { usePersistedReducer, type HydrateAction } from './persist';
import { makeId } from './ids';
import { todayISO, type ISODate } from '@/domain/scheduling/dateUtils';
import { FOODS_SEED } from './foodsSeed';
import { DEMO_CLUB_MEMBERS, DEMO_CLUBS, DEMO_POSTS, DEMO_PROFILE, DEMO_USERS } from './appSeed';
import { useAuth } from '@/auth/AuthProvider';
import { track } from '@/services/analytics';
import { isDemoMode } from '@/config/env';
import { backendReady, clubRepository, socialRepository } from './supabase/repositories';

/**
 * App-data store (§42–55). Local-first source of truth for profile, onboarding,
 * nutrition, social graph, clubs, referrals, entitlements and notifications.
 * Swap-in point for Supabase repositories. Privacy defaults follow §54/§61.
 */

/** Referral reward rules — configurable, never hardcoded in the UI (§9). */
export interface ReferralConfig {
  requiredReferrals: number;
  rewardTier: Tier;
  rewardDays: number;
}

interface AppState {
  profile: Profile;
  users: Profile[];
  onboarding: OnboardingState;
  entitlement: EntitlementState;
  referrals: Referral[];
  referralConfig: ReferralConfig;
  foods: Food[];
  meals: Meal[];
  posts: Post[];
  follows: { followerId: string; followeeId: string }[];
  blocks: { blockerId: string; blockedId: string }[];
  clubs: Club[];
  clubMembers: ClubMember[];
  challenges: ClubChallenge[];
  challengeParticipants: ChallengeParticipant[];
  notifications: AppNotification[];
}

const DEFAULT_MEAL_SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];
const DEFAULT_REFERRAL_CONFIG: ReferralConfig = { requiredReferrals: 3, rewardTier: 'referral_reward', rewardDays: 30 };
const BLANK_PROFILE: Profile = { userId: '', username: '', name: '', bio: '', avatarUrl: null, isPrivate: true };

const demoInitialState: AppState = {
  profile: DEMO_PROFILE,
  users: [DEMO_PROFILE, ...DEMO_USERS],
  onboarding: { data: { meals: DEFAULT_MEAL_SLOTS }, stepIndex: 0, completed: false },
  entitlement: { tier: 'free' },
  referrals: [],
  referralConfig: DEFAULT_REFERRAL_CONFIG,
  foods: FOODS_SEED,
  meals: [],
  posts: DEMO_POSTS,
  follows: [{ followerId: 'demo-user', followeeId: 'u_ana' }],
  blocks: [],
  clubs: DEMO_CLUBS,
  clubMembers: DEMO_CLUB_MEMBERS,
  challenges: [
    { id: 'ch1', clubId: 'club_hipertrofia', createdBy: 'u_bruno', name: 'Treine 20 dias em agosto', description: 'Consistência é tudo.', metric: 'workouts', goal: 20, startDate: '2026-08-01', endDate: '2026-08-31', status: 'active', createdAt: '2026-08-01T12:00:00.000Z' },
  ],
  challengeParticipants: [
    { challengeId: 'ch1', userId: 'u_bruno', userName: 'Bruno Lima', progress: 17 },
    { challengeId: 'ch1', userId: 'u_ana', userName: 'Ana Souza', progress: 15 },
  ],
  notifications: [
    { id: 'n1', kind: 'streak', title: 'Sequência de 8 dias 🔥', body: 'Continue assim!', read: false, createdAt: '2026-08-24T08:00:00.000Z' },
  ],
};

// Real mode starts blank (foods stay as shared reference library) and hydrates
// from Supabase; demo mode uses local seed. Kept in separate persist keys.
const emptyInitialState: AppState = {
  profile: BLANK_PROFILE,
  users: [],
  onboarding: { data: { meals: DEFAULT_MEAL_SLOTS }, stepIndex: 0, completed: false },
  entitlement: { tier: 'free' },
  referrals: [],
  referralConfig: DEFAULT_REFERRAL_CONFIG,
  foods: FOODS_SEED,
  meals: [],
  posts: [],
  follows: [],
  blocks: [],
  clubs: [],
  clubMembers: [],
  challenges: [],
  challengeParticipants: [],
  notifications: [],
};

const initialState: AppState = isDemoMode() ? demoInitialState : emptyInitialState;

type Action = HydrateAction<AppState> | { type: 'patch'; payload: Partial<AppState> };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case '@hydrate':
      return { ...state, ...action.payload };
    case 'patch':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

function macrosOf(entries: MealEntry[]) {
  return entries.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, carb: a.carb + e.carb, fat: a.fat + e.fat }),
    { kcal: 0, protein: 0, carb: 0, fat: 0 },
  );
}

export interface DayMacros {
  kcal: number;
  protein: number;
  carb: number;
  fat: number;
}

interface AppContextValue extends AppState {
  hydrated: boolean;
  currentUserId: string;
  // profile / onboarding
  updateProfile: (patch: Partial<Profile>) => void;
  getUser: (id: string) => Profile | undefined;
  searchUsers: (q: string) => Profile[];
  setOnboardingData: (patch: Partial<OnboardingData>) => void;
  setOnboardingStep: (i: number) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  // entitlement
  isPro: () => boolean;
  setTier: (tier: Tier, days?: number) => void;
  // referral
  referralProgress: () => { confirmed: number; required: number; unlocked: boolean };
  addDemoReferral: (name: string) => void;
  setReferralConfig: (patch: Partial<ReferralConfig>) => void;
  // nutrition
  configuredSlots: () => string[];
  mealsForDate: (date: ISODate) => Record<string, Meal>;
  macrosForDate: (date: ISODate) => DayMacros;
  addMealEntry: (date: ISODate, slot: string, food: Food, quantity: number) => void;
  removeMealEntry: (mealId: string, entryId: string) => void;
  searchFoods: (q: string) => Food[];
  addCustomFood: (food: Omit<Food, 'id' | 'isCustom'>) => Food;
  // social
  visiblePosts: (filter: 'explore' | 'following' | 'clubs') => Post[];
  createPost: (body: string, kind?: PostKind, opts?: { clubId?: string; visibility?: Post['visibility']; mediaUrl?: string | null }) => void;
  deletePost: (id: string) => void;
  toggleLike: (id: string) => void;
  addComment: (postId: string, body: string) => void;
  isFollowing: (userId: string) => boolean;
  follow: (userId: string) => void;
  unfollow: (userId: string) => void;
  removeFollower: (userId: string) => void;
  followersOf: (userId: string) => string[];
  followingOf: (userId: string) => string[];
  block: (userId: string) => void;
  unblock: (userId: string) => void;
  isBlocked: (userId: string) => boolean;
  // clubs
  myClubs: () => Club[];
  searchClubs: (q: string, category?: string) => Club[];
  isMember: (clubId: string) => boolean;
  joinClub: (clubId: string) => void;
  leaveClub: (clubId: string) => void;
  createClub: (input: Omit<Club, 'id' | 'ownerId' | 'createdAt'>) => Club;
  membersOf: (clubId: string) => ClubMember[];
  postsForClub: (clubId: string) => Post[];
  // challenges
  challengesForClub: (clubId: string) => ClubChallenge[];
  participantsOf: (challengeId: string) => ChallengeParticipant[];
  isInChallenge: (challengeId: string) => boolean;
  createChallenge: (input: Omit<ClubChallenge, 'id' | 'createdBy' | 'createdAt' | 'status'>) => ClubChallenge;
  joinChallenge: (challengeId: string) => void;
  setChallengeProgress: (challengeId: string, progress: number) => void;
  // notifications
  unreadCount: () => number;
  markAllRead: () => void;
  pushLocalNotification: (n: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => void;
  // sync
  replaceState: (partial: Partial<AppState>) => void;
  snapshot: () => AppState;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const persistKey = isDemoMode() ? 'fittrack.app.demo' : 'fittrack.app.real';
  const [state, dispatch, hydrated] = usePersistedReducer(persistKey, reducer, initialState, 2);
  const auth = useAuth();
  const patch = useCallback((p: Partial<AppState>) => dispatch({ type: 'patch', payload: p }), [dispatch]);

  // The acting user: authed user if present, else the demo profile.
  const currentUserId = auth.user?.id ?? state.profile.userId;
  // Best-effort remote mirroring for social writes (local state stays authoritative).
  const online = !isDemoMode() && backendReady();
  const fire = (p: Promise<unknown>) => void p.catch(() => {});

  // profile / onboarding ------------------------------------------------------
  const updateProfile = useCallback((p: Partial<Profile>) => patch({ profile: { ...state.profile, ...p } }), [state.profile, patch]);
  const getUser = useCallback((id: string) => state.users.find((u) => u.userId === id), [state.users]);
  const searchUsers = useCallback(
    (q: string) => {
      const s = q.trim().toLowerCase();
      if (!s) return state.users;
      return state.users.filter((u) => u.name.toLowerCase().includes(s) || u.username.toLowerCase().includes(s));
    },
    [state.users],
  );
  const setOnboardingData = useCallback(
    (p: Partial<OnboardingData>) => patch({ onboarding: { ...state.onboarding, data: { ...state.onboarding.data, ...p } } }),
    [state.onboarding, patch],
  );
  const setOnboardingStep = useCallback((i: number) => patch({ onboarding: { ...state.onboarding, stepIndex: i } }), [state.onboarding, patch]);
  const completeOnboarding = useCallback(() => {
    const d = state.onboarding.data;
    patch({
      onboarding: { ...state.onboarding, completed: true },
      profile: { ...state.profile, name: state.profile.name || auth.user?.name || 'Você' },
    });
    if (d.referralCodeUsed) {
      // Attribution to a referrer would happen server-side; recorded locally in demo.
    }
    track('onboarding_completed');
  }, [state.onboarding, state.profile, auth.user, patch]);
  const resetOnboarding = useCallback(() => patch({ onboarding: { data: { meals: DEFAULT_MEAL_SLOTS }, stepIndex: 0, completed: false } }), [patch]);

  // entitlement ---------------------------------------------------------------
  const isPro = useCallback(() => {
    const e = state.entitlement;
    if (e.expiresAt && Date.parse(e.expiresAt) < Date.now()) return false;
    return e.tier !== 'free';
  }, [state.entitlement]);
  const setTier = useCallback(
    (tier: Tier, days?: number) =>
      patch({ entitlement: { tier, expiresAt: days ? new Date(Date.now() + days * 86400000).toISOString() : null } }),
    [patch],
  );

  // referral ------------------------------------------------------------------
  const referralProgress = useCallback(() => {
    const confirmed = state.referrals.filter((r) => r.status === 'confirmed').length;
    const required = state.referralConfig.requiredReferrals;
    return { confirmed, required, unlocked: confirmed >= required };
  }, [state.referrals, state.referralConfig]);
  const addDemoReferral = useCallback(
    (name: string) => {
      const ref: Referral = { id: makeId('ref'), code: state.profile.username, referredName: name, status: 'confirmed', createdAt: new Date().toISOString() };
      const next = [...state.referrals, ref];
      patch({ referrals: next });
      track('referral_converted');
      // Auto-grant reward when threshold reached.
      if (next.filter((r) => r.status === 'confirmed').length >= state.referralConfig.requiredReferrals && !isPro()) {
        setTier(state.referralConfig.rewardTier, state.referralConfig.rewardDays);
      }
    },
    [state.referrals, state.profile.username, state.referralConfig, patch, isPro, setTier],
  );
  const setReferralConfig = useCallback((p: Partial<ReferralConfig>) => patch({ referralConfig: { ...state.referralConfig, ...p } }), [state.referralConfig, patch]);

  // nutrition -----------------------------------------------------------------
  const configuredSlots = useCallback(() => state.onboarding.data.meals ?? DEFAULT_MEAL_SLOTS, [state.onboarding.data.meals]);
  const mealsForDate = useCallback(
    (date: ISODate) => {
      const out: Record<string, Meal> = {};
      for (const m of state.meals) if (m.date === date) out[m.slot] = m;
      return out;
    },
    [state.meals],
  );
  const macrosForDate = useCallback(
    (date: ISODate): DayMacros => {
      const entries = state.meals.filter((m) => m.date === date).flatMap((m) => m.entries);
      return macrosOf(entries);
    },
    [state.meals],
  );
  const addMealEntry = useCallback(
    (date: ISODate, slot: string, food: Food, quantity: number) => {
      const entry: MealEntry = {
        id: makeId('me'),
        foodId: food.id,
        name: food.name,
        quantity,
        kcal: Math.round(food.kcal * quantity),
        protein: Math.round(food.protein * quantity),
        carb: Math.round(food.carb * quantity),
        fat: Math.round(food.fat * quantity),
      };
      const existing = state.meals.find((m) => m.date === date && m.slot === slot);
      let meals: Meal[];
      if (existing) meals = state.meals.map((m) => (m.id === existing.id ? { ...m, entries: [...m.entries, entry] } : m));
      else meals = [...state.meals, { id: makeId('meal'), date, slot, entries: [entry] }];
      patch({ meals });
      track('meal_logged');
    },
    [state.meals, patch],
  );
  const removeMealEntry = useCallback(
    (mealId: string, entryId: string) =>
      patch({ meals: state.meals.map((m) => (m.id === mealId ? { ...m, entries: m.entries.filter((e) => e.id !== entryId) } : m)) }),
    [state.meals, patch],
  );
  const searchFoods = useCallback(
    (q: string) => {
      const s = q.trim().toLowerCase();
      return s ? state.foods.filter((f) => f.name.toLowerCase().includes(s)) : state.foods;
    },
    [state.foods],
  );
  const addCustomFood = useCallback(
    (food: Omit<Food, 'id' | 'isCustom'>): Food => {
      const created: Food = { ...food, id: makeId('food'), isCustom: true };
      patch({ foods: [...state.foods, created] });
      return created;
    },
    [state.foods, patch],
  );

  // social --------------------------------------------------------------------
  const isBlocked = useCallback((userId: string) => state.blocks.some((b) => b.blockerId === currentUserId && b.blockedId === userId), [state.blocks, currentUserId]);
  const followingOf = useCallback((userId: string) => state.follows.filter((f) => f.followerId === userId).map((f) => f.followeeId), [state.follows]);
  const followersOf = useCallback((userId: string) => state.follows.filter((f) => f.followeeId === userId).map((f) => f.followerId), [state.follows]);
  const isFollowing = useCallback((userId: string) => state.follows.some((f) => f.followerId === currentUserId && f.followeeId === userId), [state.follows, currentUserId]);

  const visiblePosts = useCallback(
    (filter: 'explore' | 'following' | 'clubs'): Post[] => {
      const following = new Set(followingOf(currentUserId));
      const myClubIds = new Set(state.clubMembers.filter((m) => m.userId === currentUserId).map((m) => m.clubId));
      return state.posts
        .filter((p) => !isBlocked(p.authorId))
        .filter((p) => {
          if (filter === 'following') return following.has(p.authorId) || p.authorId === currentUserId;
          if (filter === 'clubs') return p.clubId != null && myClubIds.has(p.clubId);
          return p.visibility === 'public' || p.authorId === currentUserId; // explore
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },
    [state.posts, state.clubMembers, currentUserId, followingOf, isBlocked],
  );

  const createPost = useCallback(
    (body: string, kind: PostKind = 'text', opts?: { clubId?: string; visibility?: Post['visibility']; mediaUrl?: string | null }) => {
      const post: Post = {
        id: makeId('post'),
        authorId: currentUserId,
        authorName: state.profile.name || 'Você',
        body,
        kind,
        mediaUrl: opts?.mediaUrl ?? null,
        visibility: opts?.visibility ?? (opts?.clubId ? 'club' : 'followers'),
        clubId: opts?.clubId ?? null,
        createdAt: new Date().toISOString(),
        likedBy: [],
        comments: [],
      };
      patch({ posts: [post, ...state.posts] });
      if (online) fire(socialRepository.createPost(post));
    },
    [state.posts, state.profile.name, currentUserId, patch, online],
  );
  const deletePost = useCallback((id: string) => { patch({ posts: state.posts.filter((p) => p.id !== id || p.authorId !== currentUserId) }); if (online) fire(socialRepository.deletePost(id)); }, [state.posts, currentUserId, patch, online]);
  const toggleLike = useCallback(
    (id: string) => {
      const willLike = !state.posts.find((p) => p.id === id)?.likedBy.includes(currentUserId);
      patch({
        posts: state.posts.map((p) =>
          p.id !== id ? p : { ...p, likedBy: p.likedBy.includes(currentUserId) ? p.likedBy.filter((u) => u !== currentUserId) : [...p.likedBy, currentUserId] },
        ),
      });
      if (online) fire(socialRepository.setLike(id, currentUserId, willLike));
    },
    [state.posts, currentUserId, patch, online],
  );
  const addComment = useCallback(
    (postId: string, body: string) => {
      const comment: Comment = { id: makeId('cmt'), authorId: currentUserId, authorName: state.profile.name || 'Você', body, createdAt: new Date().toISOString() };
      patch({ posts: state.posts.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, comment] } : p)) });
      if (online) fire(socialRepository.addComment(postId, currentUserId, body, comment.id));
    },
    [state.posts, state.profile.name, currentUserId, patch, online],
  );
  const follow = useCallback((userId: string) => { if (!isFollowing(userId) && userId !== currentUserId) { patch({ follows: [...state.follows, { followerId: currentUserId, followeeId: userId }] }); if (online) fire(socialRepository.follow(currentUserId, userId)); } }, [state.follows, currentUserId, isFollowing, patch, online]);
  const unfollow = useCallback((userId: string) => { patch({ follows: state.follows.filter((f) => !(f.followerId === currentUserId && f.followeeId === userId)) }); if (online) fire(socialRepository.unfollow(currentUserId, userId)); }, [state.follows, currentUserId, patch, online]);
  const removeFollower = useCallback((userId: string) => patch({ follows: state.follows.filter((f) => !(f.followerId === userId && f.followeeId === currentUserId)) }), [state.follows, currentUserId, patch]);
  const block = useCallback((userId: string) => { patch({ blocks: [...state.blocks, { blockerId: currentUserId, blockedId: userId }], follows: state.follows.filter((f) => !((f.followerId === currentUserId && f.followeeId === userId) || (f.followerId === userId && f.followeeId === currentUserId))) }); }, [state.blocks, state.follows, currentUserId, patch]);
  const unblock = useCallback((userId: string) => patch({ blocks: state.blocks.filter((b) => !(b.blockerId === currentUserId && b.blockedId === userId)) }), [state.blocks, currentUserId, patch]);

  // clubs ---------------------------------------------------------------------
  const isMember = useCallback((clubId: string) => state.clubMembers.some((m) => m.clubId === clubId && m.userId === currentUserId), [state.clubMembers, currentUserId]);
  const myClubs = useCallback(() => { const ids = new Set(state.clubMembers.filter((m) => m.userId === currentUserId).map((m) => m.clubId)); return state.clubs.filter((c) => ids.has(c.id)); }, [state.clubs, state.clubMembers, currentUserId]);
  const searchClubs = useCallback(
    (q: string, category?: string) => {
      const s = q.trim().toLowerCase();
      return state.clubs.filter((c) => (!s || c.name.toLowerCase().includes(s)) && (!category || c.category === category));
    },
    [state.clubs],
  );
  const joinClub = useCallback(
    (clubId: string) => {
      if (isMember(clubId)) return;
      const member: ClubMember = { clubId, userId: currentUserId, userName: state.profile.name || 'Você', role: 'member', approved: true };
      patch({ clubMembers: [...state.clubMembers, member] });
      if (online) fire(clubRepository.join(member));
    },
    [state.clubMembers, state.profile.name, currentUserId, isMember, patch, online],
  );
  const leaveClub = useCallback((clubId: string) => { patch({ clubMembers: state.clubMembers.filter((m) => !(m.clubId === clubId && m.userId === currentUserId)) }); if (online) fire(clubRepository.leave(clubId, currentUserId)); }, [state.clubMembers, currentUserId, patch, online]);
  const createClub = useCallback(
    (input: Omit<Club, 'id' | 'ownerId' | 'createdAt'>): Club => {
      const club: Club = { ...input, id: makeId('club'), ownerId: currentUserId, createdAt: new Date().toISOString() };
      const owner: ClubMember = { clubId: club.id, userId: currentUserId, userName: state.profile.name || 'Você', role: 'owner' as ClubRole, approved: true };
      patch({ clubs: [...state.clubs, club], clubMembers: [...state.clubMembers, owner] });
      if (online) fire(clubRepository.createClub(club, owner));
      return club;
    },
    [state.clubs, state.clubMembers, state.profile.name, currentUserId, patch, online],
  );
  const membersOf = useCallback((clubId: string) => state.clubMembers.filter((m) => m.clubId === clubId), [state.clubMembers]);
  const postsForClub = useCallback((clubId: string) => state.posts.filter((p) => p.clubId === clubId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)), [state.posts]);

  // challenges ----------------------------------------------------------------
  const challengesForClub = useCallback((clubId: string) => state.challenges.filter((c) => c.clubId === clubId), [state.challenges]);
  const participantsOf = useCallback(
    (challengeId: string) => state.challengeParticipants.filter((p) => p.challengeId === challengeId).sort((a, b) => b.progress - a.progress),
    [state.challengeParticipants],
  );
  const isInChallenge = useCallback(
    (challengeId: string) => state.challengeParticipants.some((p) => p.challengeId === challengeId && p.userId === currentUserId),
    [state.challengeParticipants, currentUserId],
  );
  const createChallenge = useCallback(
    (input: Omit<ClubChallenge, 'id' | 'createdBy' | 'createdAt' | 'status'>): ClubChallenge => {
      const ch: ClubChallenge = { ...input, id: makeId('ch'), createdBy: currentUserId, createdAt: new Date().toISOString(), status: 'active' };
      const me: ChallengeParticipant = { challengeId: ch.id, userId: currentUserId, userName: state.profile.name || 'Você', progress: 0 };
      patch({ challenges: [...state.challenges, ch], challengeParticipants: [...state.challengeParticipants, me] });
      return ch;
    },
    [state.challenges, state.challengeParticipants, state.profile.name, currentUserId, patch],
  );
  const joinChallenge = useCallback(
    (challengeId: string) => {
      if (isInChallenge(challengeId)) return;
      patch({ challengeParticipants: [...state.challengeParticipants, { challengeId, userId: currentUserId, userName: state.profile.name || 'Você', progress: 0 }] });
    },
    [state.challengeParticipants, state.profile.name, currentUserId, isInChallenge, patch],
  );
  const setChallengeProgress = useCallback(
    (challengeId: string, progress: number) => {
      patch({
        challengeParticipants: state.challengeParticipants.map((p) =>
          p.challengeId === challengeId && p.userId === currentUserId ? { ...p, progress } : p,
        ),
      });
    },
    [state.challengeParticipants, currentUserId, patch],
  );

  // notifications -------------------------------------------------------------
  const unreadCount = useCallback(() => state.notifications.filter((n) => !n.read).length, [state.notifications]);
  const markAllRead = useCallback(() => patch({ notifications: state.notifications.map((n) => ({ ...n, read: true })) }), [state.notifications, patch]);
  const pushLocalNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => patch({ notifications: [{ ...n, id: makeId('ntf'), read: false, createdAt: new Date().toISOString() }, ...state.notifications] }),
    [state.notifications, patch],
  );

  const replaceState = useCallback((partial: Partial<AppState>) => patch(partial), [patch]);
  const snapshot = useCallback(() => state, [state]);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state, hydrated, currentUserId,
      updateProfile, getUser, searchUsers, setOnboardingData, setOnboardingStep, completeOnboarding, resetOnboarding,
      isPro, setTier, referralProgress, addDemoReferral, setReferralConfig,
      configuredSlots, mealsForDate, macrosForDate, addMealEntry, removeMealEntry, searchFoods, addCustomFood,
      visiblePosts, createPost, deletePost, toggleLike, addComment,
      isFollowing, follow, unfollow, removeFollower, followersOf, followingOf, block, unblock, isBlocked,
      myClubs, searchClubs, isMember, joinClub, leaveClub, createClub, membersOf, postsForClub,
      challengesForClub, participantsOf, isInChallenge, createChallenge, joinChallenge, setChallengeProgress,
      unreadCount, markAllRead, pushLocalNotification, replaceState, snapshot,
    }),
    [
      state, hydrated, currentUserId, updateProfile, getUser, searchUsers, setOnboardingData, setOnboardingStep, completeOnboarding, resetOnboarding,
      isPro, setTier, referralProgress, addDemoReferral, setReferralConfig, configuredSlots, mealsForDate, macrosForDate, addMealEntry, removeMealEntry,
      searchFoods, addCustomFood, visiblePosts, createPost, deletePost, toggleLike, addComment, isFollowing, follow, unfollow, removeFollower, followersOf,
      followingOf, block, unblock, isBlocked, myClubs, searchClubs, isMember, joinClub, leaveClub, createClub, membersOf, postsForClub,
      challengesForClub, participantsOf, isInChallenge, createChallenge, joinChallenge, setChallengeProgress,
      unreadCount, markAllRead, pushLocalNotification, replaceState, snapshot,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppStoreProvider');
  return ctx;
}
