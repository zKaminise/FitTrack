import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setLocale, type Locale } from './index';

/**
 * Locale provider (§39). Holds the user preference ('system' or a specific
 * locale), persists it, resolves 'system' against the device, and pushes the
 * resolved locale into the i18n module. State change re-renders the tree so all
 * `t()` reads reflect the new language.
 */
export type LocalePreference = 'system' | Locale;

interface LocaleContextValue {
  preference: LocalePreference;
  locale: Locale;
  setPreference: (p: LocalePreference) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function resolveSystem(): Locale {
  try {
    const nav = (globalThis as { navigator?: { language?: string } }).navigator;
    const lang = nav?.language ?? Intl.DateTimeFormat().resolvedOptions().locale ?? 'pt';
    if (lang.startsWith('en')) return 'en';
    if (lang.startsWith('es')) return 'es';
    return 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LocalePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem('fittrack.locale').then((v) => {
      if (v === 'system' || v === 'pt-BR' || v === 'en' || v === 'es') setPreferenceState(v);
    });
  }, []);

  const locale: Locale = preference === 'system' ? resolveSystem() : preference;
  setLocale(locale); // keep module in sync for t()

  const setPreference = (p: LocalePreference) => {
    setPreferenceState(p);
    AsyncStorage.setItem('fittrack.locale', p).catch(() => {});
  };

  const value = useMemo<LocaleContextValue>(() => ({ preference, locale, setPreference }), [preference, locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
