/**
 * Central environment/config access (§ "DADOS DEMO", Supabase).
 *
 * Only EXPO_PUBLIC_* vars are readable in the client bundle — never put a
 * privileged secret (service_role, API secrets) behind this prefix. Those live
 * server-side only (Edge Function secrets).
 */
function bool(v: string | undefined, fallback: boolean): boolean {
  if (v == null || v === '') return fallback;
  return v === 'true' || v === '1';
}

/** Real project URL (public, safe to ship). The client key must come from env. */
const DEFAULT_SUPABASE_URL = 'https://twszrskepqseogjqpcss.supabase.co';

/**
 * Client key. The current Supabase recommendation is the **Publishable Key**
 * (`sb_publishable_...`); the legacy `anon` JWT key is accepted as a fallback.
 * Both are safe to ship in the client — RLS enforces access. Never put
 * service_role / secret keys here.
 */
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL,
  /** Resolved client key: Publishable Key preferred, anon key as fallback. */
  supabaseKey: publishableKey || anonKey,
  supabasePublishableKey: publishableKey,
  supabaseAnonKey: anonKey,
  /** When true (default when Supabase not set), the app runs fully on local seed. */
  demoMode: bool(process.env.EXPO_PUBLIC_DEMO_MODE, true),
  aiProvider: (process.env.EXPO_PUBLIC_AI_PROVIDER ?? 'mock') as 'mock' | 'openai' | 'anthropic',
  analyticsProvider: (process.env.EXPO_PUBLIC_ANALYTICS_PROVIDER ?? 'noop') as 'noop' | 'posthog',
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseKey);
}

/** Demo mode is on whenever explicitly set OR Supabase isn't configured. */
export function isDemoMode(): boolean {
  return env.demoMode || !isSupabaseConfigured();
}
