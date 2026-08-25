import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured } from '@/config/env';

/**
 * Offline sync queue (§ OFFLINE / LOCAL-FIRST).
 *
 * The stores are the source of truth and already persist locally, so a workout
 * is never lost on network loss / app close. When a backend is configured,
 * mutations are also enqueued here and flushed with retry; conflicts resolve
 * last-write-wins per record (a reasonable default for single-user data).
 */
export type SyncOp = {
  id: string;
  entity: 'session' | 'template' | 'meal' | 'bodyweight' | 'post' | 'profile';
  action: 'upsert' | 'delete';
  payload: unknown;
  createdAt: string;
  attempts: number;
};

const KEY = 'fittrack.syncQueue';

export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'offline' | 'error';

let queue: SyncOp[] = [];
let status: SyncStatus = 'idle';
const listeners = new Set<() => void>();

export async function loadQueue(): Promise<void> {
  const raw = await AsyncStorage.getItem(KEY);
  queue = raw ? (JSON.parse(raw) as SyncOp[]) : [];
  status = queue.length ? 'pending' : 'idle';
  notify();
}

function persist() {
  AsyncStorage.setItem(KEY, JSON.stringify(queue)).catch(() => {});
}
function notify() {
  listeners.forEach((l) => l());
}

export function enqueue(op: Omit<SyncOp, 'id' | 'createdAt' | 'attempts'>): void {
  queue.push({ ...op, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, createdAt: new Date().toISOString(), attempts: 0 });
  status = 'pending';
  persist();
  notify();
}

/**
 * Flush pending ops to the backend. No-op (kept as offline) until Supabase is
 * configured, so demo/local usage never blocks. Real flush lives in the
 * repositories; here we just manage the queue + retry accounting.
 */
export async function flush(sendOp: (op: SyncOp) => Promise<void>): Promise<void> {
  if (!isSupabaseConfigured()) {
    status = 'offline';
    notify();
    return;
  }
  status = 'syncing';
  notify();
  const remaining: SyncOp[] = [];
  for (const op of queue) {
    try {
      await sendOp(op);
    } catch {
      remaining.push({ ...op, attempts: op.attempts + 1 });
    }
  }
  queue = remaining.filter((op) => op.attempts < 5); // drop poison ops after retries
  status = queue.length ? 'error' : 'idle';
  persist();
  notify();
}

export function getSyncStatus(): SyncStatus {
  return status;
}
export function subscribeSync(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export function pendingCount(): number {
  return queue.length;
}
