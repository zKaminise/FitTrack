import type { AuthService, AuthResult } from './types';
import { AUTH_ERRORS } from './types';
import { isStrongEnough, isValidEmail } from './validation';
import { getSupabase } from '@/data/supabase/client';

/**
 * Real Supabase auth (§5). Selected automatically when Supabase env vars are set.
 * Session persistence/refresh is handled by the SDK (client.ts config).
 */
function mapUser(u: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null) {
  if (!u) return null;
  return { id: u.id, email: u.email ?? '', name: (u.user_metadata?.name as string) ?? undefined };
}

export const supabaseAuthService: AuthService = {
  async getSession() {
    const { data } = await getSupabase().auth.getSession();
    return mapUser(data.session?.user ?? null);
  },

  async signUp({ name, email, password }): Promise<AuthResult> {
    if (!name || !email || !password) return { ok: false, error: AUTH_ERRORS.required };
    if (!isValidEmail(email)) return { ok: false, error: AUTH_ERRORS.invalidEmail };
    if (!isStrongEnough(password)) return { ok: false, error: AUTH_ERRORS.weakPassword };
    const { data, error } = await getSupabase().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim() } },
    });
    if (error) return { ok: false, error: error.message };
    const user = mapUser(data.user);
    return user ? { ok: true, user } : { ok: false, error: 'Confirme seu e-mail para continuar.' };
  },

  async signIn(email, password): Promise<AuthResult> {
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { ok: false, error: AUTH_ERRORS.notFound };
    const user = mapUser(data.user);
    return user ? { ok: true, user } : { ok: false, error: AUTH_ERRORS.notFound };
  },

  async signInWithGoogle(): Promise<AuthResult> {
    const { error } = await getSupabase().auth.signInWithOAuth({ provider: 'google' });
    if (error) return { ok: false, error: error.message };
    // OAuth completes via redirect; the session listener picks it up.
    return { ok: false, error: 'Redirecionando para o Google…' };
  },

  async signInWithApple(): Promise<AuthResult> {
    const { error } = await getSupabase().auth.signInWithOAuth({ provider: 'apple' });
    if (error) return { ok: false, error: error.message };
    return { ok: false, error: 'Redirecionando para a Apple…' };
  },

  async resetPassword(email) {
    if (!isValidEmail(email)) return { ok: false, message: AUTH_ERRORS.invalidEmail };
    const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase());
    return error
      ? { ok: false, message: error.message }
      : { ok: true, message: 'Enviamos instruções de recuperação para seu e-mail.' };
  },

  async signOut() {
    await getSupabase().auth.signOut();
  },

  async deleteAccount() {
    // Hard delete requires the service role — must run in an Edge Function (§ SEGREDOS).
    // Here we sign out; the Edge Function `delete-account` performs the deletion.
    await getSupabase().auth.signOut();
  },
};
