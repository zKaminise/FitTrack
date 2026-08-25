import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useReducer, useState, type Reducer } from 'react';

/**
 * Persisted reducer — hydrates a reducer's state from AsyncStorage once and
 * writes it back (debounced) on every change. This is the local-first backbone
 * (§ OFFLINE / LOCAL-FIRST): state survives reloads and app closes.
 *
 * `version` lets us discard incompatible persisted shapes after a schema change.
 */
export function usePersistedReducer<S, A>(
  key: string,
  reducer: Reducer<S, A>,
  initial: S,
  version = 1,
): [S, React.Dispatch<A>, boolean] {
  const [state, dispatch] = useReducer(reducer, initial);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(`${key}.v${version}`);
        if (!cancelled && raw) {
          const parsed = JSON.parse(raw) as S;
          dispatch({ type: '@hydrate', payload: parsed } as unknown as A);
        }
      } catch {
        // ignore corrupt cache — fall back to initial
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key, version]);

  useEffect(() => {
    if (!hydrated) return;
    const id = setTimeout(() => {
      AsyncStorage.setItem(`${key}.v${version}`, JSON.stringify(state)).catch(() => {});
    }, 150);
    return () => clearTimeout(id);
  }, [key, version, state, hydrated]);

  return [state, dispatch, hydrated];
}

/** Reducers should handle this to support hydration from persist.ts. */
export type HydrateAction<S> = { type: '@hydrate'; payload: S };
