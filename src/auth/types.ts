/** Auth contracts (§5). One interface, swappable implementations (demo ↔ Supabase). */

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

export type AuthResult = { ok: true; user: AuthUser } | { ok: false; error: string };

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthService {
  /** Returns the persisted session, if any (session recovery, §5). */
  getSession(): Promise<AuthUser | null>;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  /** OAuth. In demo mode this creates a local demo user; real impl uses provider. */
  signInWithGoogle(): Promise<AuthResult>;
  signInWithApple(): Promise<AuthResult>;
  resetPassword(email: string): Promise<{ ok: boolean; message: string }>;
  signOut(): Promise<void>;
  /** Permanent account deletion (§5, LGPD). */
  deleteAccount(): Promise<void>;
}

export const AUTH_ERRORS = {
  invalidEmail: 'Informe um e-mail válido.',
  weakPassword: 'A senha deve ter pelo menos 8 caracteres.',
  mismatch: 'As senhas não coincidem.',
  emailInUse: 'Este e-mail já está cadastrado.',
  notFound: 'E-mail ou senha incorretos.',
  required: 'Preencha todos os campos.',
  notConfigured: 'Login social não configurado neste ambiente.',
} as const;
