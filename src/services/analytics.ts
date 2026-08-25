import { env } from '@/config/env';

/**
 * Analytics abstraction (§ ANALYTICS, §65).
 *
 * Events are defined here as a closed union so we never log free-form strings.
 * The default provider is a no-op (dev). Never log passwords, tokens or
 * unnecessary sensitive data — payloads are restricted to safe primitives.
 */
export type AnalyticsEvent =
  | 'signup_started'
  | 'signup_completed'
  | 'onboarding_completed'
  | 'workout_created'
  | 'workout_started'
  | 'workout_finished'
  | 'exercise_added'
  | 'meal_logged'
  | 'paywall_viewed'
  | 'subscription_purchased'
  | 'referral_sent'
  | 'referral_converted';

type SafeProps = Record<string, string | number | boolean>;

interface AnalyticsProvider {
  capture(event: AnalyticsEvent, props?: SafeProps): void;
}

const noopProvider: AnalyticsProvider = {
  capture(event, props) {
    if (__DEV__) console.log(`[analytics:noop] ${event}`, props ?? {});
  },
};

// A real provider (e.g. PostHog) would be selected here when configured.
function selectProvider(): AnalyticsProvider {
  switch (env.analyticsProvider) {
    case 'posthog':
      // Not configured in code yet — falls back to noop until wired (§ EXTERNAL_SETUP).
      return noopProvider;
    default:
      return noopProvider;
  }
}

const provider = selectProvider();

export function track(event: AnalyticsEvent, props?: SafeProps): void {
  provider.capture(event, props);
}
