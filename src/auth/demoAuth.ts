import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthService, AuthResult, AuthUser, SignUpInput } from './types';
import { AUTH_ERRORS } from './types';
import { demoHash, isStrongEnough, isValidEmail } from './validation';
import { makeId } from '@/data/ids';

/**
 * Local demo auth (§ "DADOS DEMO"). Lets the whole app be used with no backend.
 * Accounts live in AsyncStorage; passwords are stored only as a non-crypto hash
 * (demo-only — real auth is Supabase). Pre-seeds a demo account for quick login.
 */
const USERS_KEY = 'fittrack.auth.users';
const SESSION_KEY = 'fittrack.auth.session';

interface StoredUser extends AuthUser {
  passwordHash: string;
}

async function readUsers(): Promise<StoredUser[]> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  const users = raw ? (JSON.parse(raw) as StoredUser[]) : [];
  if (!users.some((u) => u.email === 'demo@fittrack.app')) {
    users.push({
      id: 'demo-user',
      email: 'demo@fittrack.app',
      name: 'Gabriel',
      passwordHash: demoHash('demo1234'),
    });
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  return users;
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function setSession(user: AuthUser | null): Promise<void> {
  if (user) await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else await AsyncStorage.removeItem(SESSION_KEY);
}

export const demoAuthService: AuthService = {
  async getSession() {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  },

  async signUp({ name, email, password }: SignUpInput): Promise<AuthResult> {
    if (!name || !email || !password) return { ok: false, error: AUTH_ERRORS.required };
    if (!isValidEmail(email)) return { ok: false, error: AUTH_ERRORS.invalidEmail };
    if (!isStrongEnough(password)) return { ok: false, error: AUTH_ERRORS.weakPassword };
    const users = await readUsers();
    if (users.some((u) => u.email === email.trim().toLowerCase())) {
      return { ok: false, error: AUTH_ERRORS.emailInUse };
    }
    const user: StoredUser = {
      id: makeId('user'),
      email: email.trim().toLowerCase(),
      name: name.trim(),
      passwordHash: demoHash(password),
    };
    await writeUsers([...users, user]);
    const session = { id: user.id, email: user.email, name: user.name };
    await setSession(session);
    return { ok: true, user: session };
  },

  async signIn(email, password): Promise<AuthResult> {
    if (!email || !password) return { ok: false, error: AUTH_ERRORS.required };
    const users = await readUsers();
    const user = users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || user.passwordHash !== demoHash(password)) {
      return { ok: false, error: AUTH_ERRORS.notFound };
    }
    const session = { id: user.id, email: user.email, name: user.name };
    await setSession(session);
    return { ok: true, user: session };
  },

  async signInWithGoogle(): Promise<AuthResult> {
    // Demo: create/reuse a local "google" user so the flow is walkable.
    const users = await readUsers();
    let user = users.find((u) => u.email === 'google.demo@fittrack.app');
    if (!user) {
      user = { id: makeId('user'), email: 'google.demo@fittrack.app', name: 'Convidado Google', passwordHash: '' };
      await writeUsers([...users, user]);
    }
    const session = { id: user.id, email: user.email, name: user.name };
    await setSession(session);
    return { ok: true, user: session };
  },

  async signInWithApple(): Promise<AuthResult> {
    return { ok: false, error: AUTH_ERRORS.notConfigured };
  },

  async resetPassword(email) {
    if (!isValidEmail(email)) return { ok: false, message: AUTH_ERRORS.invalidEmail };
    // Demo: no email is actually sent; the real impl triggers Supabase recovery.
    return { ok: true, message: 'Se o e-mail existir, enviaremos instruções de recuperação.' };
  },

  async signOut() {
    await setSession(null);
  },

  async deleteAccount() {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    const current = raw ? (JSON.parse(raw) as AuthUser) : null;
    if (current) {
      const users = await readUsers();
      await writeUsers(users.filter((u) => u.id !== current.id));
    }
    await setSession(null);
  },
};
