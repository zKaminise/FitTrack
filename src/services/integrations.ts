import { isEnabled, type FeatureFlag } from '@/config/featureFlags';

/**
 * Health/fitness integration adapters (§ INTEGRAÇÕES, §55).
 *
 * The architecture is ready; connectivity depends on external credentials/SDKs.
 * Each provider reports an honest status — we never fake a working integration.
 *   implemented   → code + connection possible now
 *   configurable  → code ready, needs credentials/build config
 *   unavailable   → external approval/SDK still blocks it
 */
export type IntegrationStatus = 'implemented' | 'configurable' | 'unavailable';

export interface IntegrationAdapter {
  key: string;
  label: string;
  status: IntegrationStatus;
  /** Human-readable note shown in the UI. */
  note: string;
  flag?: FeatureFlag;
}

export const INTEGRATIONS: IntegrationAdapter[] = [
  {
    key: 'apple_health',
    label: 'Apple Health',
    status: 'configurable',
    note: 'Requer build nativo iOS e permissões HealthKit. Não disponível na web.',
    flag: 'apple_health',
  },
  {
    key: 'health_connect',
    label: 'Health Connect',
    status: 'configurable',
    note: 'Requer build nativo Android e o app Health Connect instalado.',
    flag: 'garmin_integration',
  },
  {
    key: 'strava',
    label: 'Strava',
    status: 'configurable',
    note: 'Requer client ID/secret do Strava e fluxo OAuth server-side.',
  },
  {
    key: 'garmin',
    label: 'Garmin',
    status: 'unavailable',
    note: 'Depende de aprovação no Garmin Connect Developer Program.',
    flag: 'garmin_integration',
  },
];

export function integrationEnabled(a: IntegrationAdapter): boolean {
  return a.status === 'implemented' && (!a.flag || isEnabled(a.flag));
}
