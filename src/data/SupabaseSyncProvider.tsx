import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { useStore } from './store';
import { useApp } from './appStore';
import { isDemoMode } from '@/config/env';
import { backendReady, profileRepository } from './supabase/repositories';
import { pullApp, pullTraining, pushApp, pushTraining } from './supabase/syncEngine';
import { mergeById, mergeByKey, pickScalar } from './supabase/merge';

/**
 * Wires the local stores to Supabase (§9, §17–20, §29–32).
 *
 * Correctness guarantees (hard-won in QA):
 *  - Pull waits for local hydration, so a merge never reads stale initial state.
 *  - Pull is DIRTY-GATED: replace when clean (multi-device refresh), MERGE when
 *    there are unsynced local changes (local wins by id, tombstones removed) —
 *    a pull never destroys offline work (§29/§30).
 *  - Push is single-flight + debounced with retry; `doPush` is stable (reads
 *    latest state via refs) so it never self-triggers an infinite loop.
 *  - Upserts by client UUID make retries idempotent (§31).
 */
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncContextValue {
  status: SyncStatus;
  connected: boolean;
  lastSync: string | null;
  pending: boolean;
  lastError: string | null;
  syncNow: () => void;
}

const SyncContext = createContext<SyncContextValue>({
  status: 'idle', connected: false, lastSync: null, pending: false, lastError: null, syncNow: () => {},
});

const dirtyKey = (userId: string) => `fittrack.sync.dirty.${userId}`;

export function SupabaseSyncProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const store = useStore();
  const app = useApp();
  const enabled = !isDemoMode() && backendReady();

  const [status, setStatus] = useState<SyncStatus>('idle');
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  // Latest values read by the (stable) doPush without changing its identity.
  // Updated in an effect (not during render) so the stable doPush always sees
  // the freshest state without being re-created on every store/app change.
  const storeRef = useRef(store);
  const appRef = useRef(app);
  const userRef = useRef(user);
  useEffect(() => {
    storeRef.current = store;
    appRef.current = app;
    userRef.current = user;
  });

  const pulledFor = useRef<string | null>(null);
  const readyToPush = useRef(false);
  const inFlight = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setDirty = useCallback((v: boolean) => {
    const u = userRef.current;
    if (u) AsyncStorage.setItem(dirtyKey(u.id), v ? '1' : '0').catch(() => {});
  }, []);

  // Stable push: single-flight, reads latest state via refs.
  const doPush = useCallback(async () => {
    if (!enabled) return;
    const u = userRef.current;
    if (!u || inFlight.current) return;
    inFlight.current = true;
    setStatus('syncing');
    const s = storeRef.current;
    const a = appRef.current;
    try {
      await pushTraining(u.id, {
        templates: s.templates, schedule: s.schedule, periodization: s.periodization,
        sessions: s.sessions, bodyWeightLogs: s.bodyWeightLogs, customExercises: s.customExercises,
      });
      await pushApp(u.id, { profile: a.profile, onboarding: a.onboarding, meals: a.meals, foods: a.foods });
      if (s.deletedIds.length) s.clearDeleted();
      setDirty(false);
      setStatus('synced');
      setLastSync(new Date().toISOString());
      setPending(false);
      setLastError(null);
    } catch (e) {
      setStatus('error');
      setPending(true);
      setLastError((e as Error).message);
    } finally {
      inFlight.current = false;
    }
  }, [enabled, setDirty]);

  // --- Pull on login, AFTER hydration (dirty-gated) --------------------------
  useEffect(() => {
    if (!enabled || !user || !store.hydrated || !app.hydrated) return;
    if (pulledFor.current === user.id) return;
    pulledFor.current = user.id;
    let cancelled = false;
    (async () => {
      setStatus('syncing');
      try {
        const wasDirty = (await AsyncStorage.getItem(dirtyKey(user.id))) === '1';
        const profile = await profileRepository.ensure(user.id, user.name ?? '', user.email);
        const [remoteT, remoteA] = await Promise.all([pullTraining(user.id), pullApp(user.id, profile)]);
        if (cancelled) return;
        const localT = storeRef.current.snapshot();
        const localA = appRef.current.snapshot();

        if (wasDirty) {
          const del = new Set(localT.deletedIds);
          store.replaceState({
            templates: mergeById(remoteT.templates, localT.templates, del),
            sessions: mergeById(remoteT.sessions, localT.sessions, del),
            bodyWeightLogs: mergeById(remoteT.bodyWeightLogs, localT.bodyWeightLogs, del),
            customExercises: mergeById(remoteT.customExercises, localT.customExercises, del),
            schedule: pickScalar(remoteT.schedule, localT.schedule, true),
            periodization: pickScalar(remoteT.periodization, localT.periodization, true),
          });
          app.replaceState({
            profile: pickScalar(remoteA.profile, localA.profile, true),
            onboarding: pickScalar(remoteA.onboarding, localA.onboarding, true),
            meals: mergeById(remoteA.meals, localA.meals),
            foods: mergeById(remoteA.foods, localA.foods),
            posts: mergeById(remoteA.posts, localA.posts),
            clubs: mergeById(remoteA.clubs, localA.clubs),
            clubMembers: mergeByKey(remoteA.clubMembers, localA.clubMembers, (m) => `${m.clubId}:${m.userId}`),
            follows: mergeByKey(remoteA.follows, localA.follows, (f) => `${f.followerId}:${f.followeeId}`),
            referrals: remoteA.referrals, entitlement: remoteA.entitlement, notifications: remoteA.notifications,
          });
        } else {
          store.replaceState(remoteT);
          app.replaceState({
            profile: remoteA.profile, onboarding: remoteA.onboarding, meals: remoteA.meals, foods: remoteA.foods,
            referrals: remoteA.referrals, entitlement: remoteA.entitlement, notifications: remoteA.notifications,
            posts: remoteA.posts, follows: remoteA.follows, clubs: remoteA.clubs, clubMembers: remoteA.clubMembers,
          });
        }

        setLastSync(new Date().toISOString());
        setLastError(null);
        readyToPush.current = true;
        if (wasDirty) {
          setPending(true);
          setTimeout(() => void doPush(), 400); // reconcile merged local-won records
        } else {
          setStatus('synced');
        }
      } catch (e) {
        if (!cancelled) {
          setStatus('offline');
          setLastError((e as Error).message);
          readyToPush.current = true; // allow local edits to push when back online
          pulledFor.current = null; // retry the pull on a later render (reconnect)
        }
      }
    })();
    return () => { cancelled = true; };
  }, [enabled, user, store.hydrated, app.hydrated, store, app, doPush]);

  useEffect(() => {
    if (!user) { pulledFor.current = null; readyToPush.current = false; }
  }, [user]);

  // --- Debounced push on real local changes ---------------------------------
  useEffect(() => {
    if (!enabled || !user || !readyToPush.current) return;
    setPending(true);
    setDirty(true);
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => void doPush(), 1200);
    return () => { if (pushTimer.current) clearTimeout(pushTimer.current); };
    // Depends ONLY on data slices (+ stable doPush) — never on churny objects.
  }, [
    enabled, user, doPush, setDirty,
    store.templates, store.schedule, store.periodization, store.sessions, store.bodyWeightLogs, store.customExercises, store.deletedIds,
    app.profile, app.onboarding, app.meals, app.foods,
  ]);

  // --- Retry while unsynced --------------------------------------------------
  useEffect(() => {
    if (!enabled || !pending) return;
    const id = setInterval(() => { if (readyToPush.current) void doPush(); }, 15000);
    return () => clearInterval(id);
  }, [enabled, pending, doPush]);

  const value = useMemo<SyncContextValue>(
    () => ({ status, connected: enabled, lastSync, pending, lastError, syncNow: () => void doPush() }),
    [status, enabled, lastSync, pending, lastError, doPush],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  return useContext(SyncContext);
}
