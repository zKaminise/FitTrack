import { Platform } from 'react-native';
import type { Tier } from '@/data/appTypes';

/**
 * Payments abstraction (§80). Web uses a gateway (Stripe); native uses IAP
 * (Apple/Google) or a manager like RevenueCat. Commercial secrets NEVER live in
 * the client — checkout/entitlement sync happens server-side. Until configured,
 * the provider reports "not configured" and the UI grants a demo entitlement.
 */
export interface Plan {
  id: string;
  title: string;
  priceLabel: string; // loaded dynamically in production (§79)
  period: 'month' | 'year';
  tier: Tier;
}

export interface PaymentProvider {
  readonly configured: boolean;
  listPlans(): Promise<Plan[]>;
  /** Returns a checkout URL (web) or triggers native purchase. */
  purchase(planId: string): Promise<{ ok: boolean; message: string }>;
}

/** Placeholder catalog until a real gateway returns live prices. */
const DEMO_PLANS: Plan[] = [
  { id: 'pro_monthly', title: 'PRO Mensal', priceLabel: 'R$ 19,90/mês', period: 'month', tier: 'pro' },
  { id: 'pro_yearly', title: 'PRO Anual', priceLabel: 'R$ 149,90/ano', period: 'year', tier: 'pro' },
];

const notConfiguredProvider: PaymentProvider = {
  configured: false,
  async listPlans() {
    return DEMO_PLANS;
  },
  async purchase() {
    return {
      ok: false,
      message:
        Platform.OS === 'web'
          ? 'Pagamento não configurado. Configure o gateway (ver EXTERNAL_SETUP.md).'
          : 'Compra no app não configurada (Apple/Google/RevenueCat). Ver EXTERNAL_SETUP.md.',
    };
  },
};

export function getPaymentProvider(): PaymentProvider {
  // A configured provider (Stripe/RevenueCat) would be returned here when keys exist.
  return notConfiguredProvider;
}
