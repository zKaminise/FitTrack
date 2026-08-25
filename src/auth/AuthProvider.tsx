import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthService, AuthUser, SignUpInput } from './types';
import { demoAuthService } from './demoAuth';
import { supabaseAuthService } from './supabaseAuth';
import { isDemoMode } from '@/config/env';
import { track } from '@/services/analytics';

/** Picks the concrete auth implementation from config (demo ↔ Supabase). */
function selectService(): AuthService {
  return isDemoMode() ? demoAuthService : supabaseAuthService;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  signUp: (input: SignUpInput) => Promise<{ ok: boolean; error?: string }>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signInWithApple: () => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const service = useMemo(() => selectService(), []);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setUser(await service.getSession());
      } finally {
        setLoading(false);
      }
    })();
  }, [service]);

  const signUp = useCallback(
    async (input: SignUpInput) => {
      track('signup_started');
      const res = await service.signUp(input);
      if (res.ok) {
        setUser(res.user);
        track('signup_completed');
      }
      return res.ok ? { ok: true } : { ok: false, error: res.error };
    },
    [service],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await service.signIn(email, password);
      if (res.ok) setUser(res.user);
      return res.ok ? { ok: true } : { ok: false, error: res.error };
    },
    [service],
  );

  const signInWithGoogle = useCallback(async () => {
    const res = await service.signInWithGoogle();
    if (res.ok) setUser(res.user);
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  }, [service]);

  const signInWithApple = useCallback(async () => {
    const res = await service.signInWithApple();
    if (res.ok) setUser(res.user);
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  }, [service]);

  const resetPassword = useCallback((email: string) => service.resetPassword(email), [service]);

  const signOut = useCallback(async () => {
    await service.signOut();
    setUser(null);
  }, [service]);

  const deleteAccount = useCallback(async () => {
    await service.deleteAccount();
    setUser(null);
  }, [service]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      signUp,
      signIn,
      signInWithGoogle,
      signInWithApple,
      resetPassword,
      signOut,
      deleteAccount,
    }),
    [user, loading, signUp, signIn, signInWithGoogle, signInWithApple, resetPassword, signOut, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
