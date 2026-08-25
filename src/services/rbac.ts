import { useAuth } from '@/auth/AuthProvider';
import { isDemoMode } from '@/config/env';

/**
 * Role-based access control (§69). Admin status must be authoritative
 * server-side (a Supabase custom claim / `is_admin` column checked via RLS).
 * In demo mode the seeded demo user is treated as admin so the area is reachable;
 * in production this returns false until the server grants the role.
 */
export type Role = 'admin' | 'user';

export function useRole(): Role {
  const { user } = useAuth();
  if (isDemoMode() && (user?.id === 'demo-user' || user == null)) return 'admin';
  // TODO(server): read admin claim from the authenticated session / profile.
  return 'user';
}

export function useIsAdmin(): boolean {
  return useRole() === 'admin';
}
