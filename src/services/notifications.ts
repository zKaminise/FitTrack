import { Platform } from 'react-native';
import { isEnabled } from '@/config/featureFlags';

/**
 * Notifications service (§56).
 *
 * In-app notifications are handled by the app store. Device PUSH requires
 * `expo-notifications` + a push credential (APNs/FCM) and a build — so it's kept
 * behind an adapter that reports "not configured" until wired (§ EXTERNAL_SETUP).
 * We never fake delivery.
 */
export type NotificationTrigger =
  | { kind: 'workout_today' }
  | { kind: 'rest_over'; seconds: number }
  | { kind: 'streak' }
  | { kind: 'social'; type: 'comment' | 'like' | 'follow' | 'club_invite' };

export interface PushStatus {
  supported: boolean;
  configured: boolean;
  reason?: string;
}

export function getPushStatus(): PushStatus {
  if (Platform.OS === 'web') {
    return { supported: 'Notification' in globalThis, configured: false, reason: 'Web Push requer service worker + VAPID keys.' };
  }
  return { supported: true, configured: false, reason: 'Requer build nativo + credencial de push (APNs/FCM).' };
}

/**
 * Schedule a local reminder. On native with expo-notifications this would call
 * the SDK; here it returns whether it could be scheduled so callers can fall
 * back to in-app notifications.
 */
export async function scheduleLocalReminder(_trigger: NotificationTrigger): Promise<{ scheduled: boolean; reason?: string }> {
  // expo-notifications is not installed to avoid a native-only dependency in the
  // web/PWA build. When added, schedule here. For now report honestly.
  return { scheduled: false, reason: 'Notificações locais serão agendadas via expo-notifications no build nativo.' };
}

export function pushEventsEnabled(): boolean {
  // Server-driven rollout switch example.
  return isEnabled('referrals_rewards') && getPushStatus().configured;
}
