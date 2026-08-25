import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Feature flags (§70). Local defaults, runtime-toggleable by admins, persisted.
 * In production these are hydrated from the server `feature_flags` table so
 * features roll out gradually without an app release. Never gate destructive or
 * security-critical logic on a client-only flag.
 */
export const FEATURE_FLAGS = {
  nutrition_ai: false,
  workout_ai: false,
  photo_food_scan: false,
  garmin_integration: false,
  apple_health: false,
  pdf_export: false,
  referrals_rewards: true,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

let overrides: Partial<Record<FeatureFlag, boolean>> = {};
const listeners = new Set<() => void>();
const KEY = 'fittrack.flags';

function computeSnapshot(): Record<FeatureFlag, boolean> {
  const out = {} as Record<FeatureFlag, boolean>;
  (Object.keys(FEATURE_FLAGS) as FeatureFlag[]).forEach((k) => (out[k] = overrides[k] ?? FEATURE_FLAGS[k]));
  return out;
}
// Cached, stable reference — required by useSyncExternalStore.
let cachedSnapshot = computeSnapshot();

// Hydrate persisted overrides once at module load.
AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) {
      overrides = JSON.parse(raw);
      cachedSnapshot = computeSnapshot();
      listeners.forEach((l) => l());
    }
  })
  .catch(() => {});

function emit() {
  cachedSnapshot = computeSnapshot();
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(overrides)).catch(() => {});
}

export function setFlags(remote: Partial<Record<FeatureFlag, boolean>>) {
  overrides = { ...overrides, ...remote };
  emit();
}

export function setFlag(flag: FeatureFlag, value: boolean) {
  overrides = { ...overrides, [flag]: value };
  emit();
}

export function isEnabled(flag: FeatureFlag): boolean {
  return overrides[flag] ?? FEATURE_FLAGS[flag];
}

export function snapshotFlags(): Record<FeatureFlag, boolean> {
  return cachedSnapshot;
}

/** Reactive hook for the admin UI. */
export function useFeatureFlags(): Record<FeatureFlag, boolean> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    snapshotFlags,
    snapshotFlags,
  );
}
