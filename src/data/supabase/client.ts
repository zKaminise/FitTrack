import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '@/config/env';

/**
 * Supabase client — the swap-in point for the backend (§1, §5).
 *
 * Screens depend on the local stores, not on this client, so wiring the backend
 * means backing the repositories with these queries — no screen changes needed.
 *
 * The anon key is safe on the client; RLS (0002_rls.sql) enforces access.
 * Service-role keys and AI provider keys NEVER ship in the client (§ SEGREDOS).
 */
let cached: SupabaseClient | null = null;

export { isSupabaseConfigured };

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase não configurado. Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    );
  }
  if (!cached) {
    // Uses the Publishable Key (or anon fallback); RLS enforces per-user access.
    cached = createClient(env.supabaseUrl, env.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return cached;
}
