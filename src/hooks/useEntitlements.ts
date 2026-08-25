import { useMemo } from 'react';
import { useApp } from '@/data/appStore';
import { EntitlementService, CAPABILITY_FLAG, type Capability } from '@/services/EntitlementService';
import { isEnabled } from '@/config/featureFlags';

/**
 * Central entitlement access (§10, §80). UI asks `can(capability)` here rather
 * than scattering `if (user.pro)` checks. Combines tier gating (pure service)
 * with feature-flag rollout gating.
 */
export function useEntitlements() {
  const app = useApp();
  const service = useMemo(() => new EntitlementService(app.entitlement), [app.entitlement]);
  return {
    tier: service.tier,
    isPro: service.isPro(),
    can: (c: Capability) => {
      if (!service.can(c)) return false;
      const flag = CAPABILITY_FLAG[c];
      return flag ? isEnabled(flag) : true;
    },
  };
}
