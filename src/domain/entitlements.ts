/**
 * Entitlement logic (§10, §80) — pure, no framework deps, unit-testable.
 * Feature-flag rollout gating is layered on top by the app hook, keeping this
 * module focused purely on tier → capability.
 */
export type Tier = 'free' | 'pro' | 'referral_reward' | 'promotional';

export type Capability =
  | 'workout_ai'
  | 'nutrition_ai'
  | 'advanced_analytics'
  | 'pdf_export'
  | 'photo_food_scan';

export const PRO_CAPABILITIES: Capability[] = [
  'workout_ai',
  'nutrition_ai',
  'advanced_analytics',
  'pdf_export',
  'photo_food_scan',
];

export interface Entitlement {
  tier: Tier;
  expiresAt?: string | null;
}

export class EntitlementService {
  constructor(
    private entitlement: Entitlement = { tier: 'free' },
    private now: () => number = Date.now,
  ) {}

  get tier(): Tier {
    if (this.entitlement.expiresAt && Date.parse(this.entitlement.expiresAt) < this.now()) {
      return 'free';
    }
    return this.entitlement.tier;
  }

  isPro(): boolean {
    return this.tier !== 'free';
  }

  /** Free users keep all basics (§78); only PRO capabilities require PRO. */
  can(capability: Capability): boolean {
    if (!PRO_CAPABILITIES.includes(capability)) return true;
    return this.isPro();
  }
}
