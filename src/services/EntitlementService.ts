import type { FeatureFlag } from '@/config/featureFlags';
import type { Capability } from '@/domain/entitlements';

/**
 * Re-exports the pure entitlement logic (§10) and maps PRO capabilities to
 * their rollout flags. The app hook (`useEntitlements`) combines tier gating
 * with flag gating so commercial rules stay centralized (no scattered
 * `if (user.pro)` checks).
 */
export { EntitlementService, PRO_CAPABILITIES } from '@/domain/entitlements';
export type { Tier, Capability, Entitlement } from '@/domain/entitlements';

export const CAPABILITY_FLAG: Partial<Record<Capability, FeatureFlag>> = {
  workout_ai: 'workout_ai',
  nutrition_ai: 'nutrition_ai',
  photo_food_scan: 'photo_food_scan',
  pdf_export: 'pdf_export',
};
