import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  palette,
  spacing,
  radius,
  fontSize,
  fontWeight,
  timing,
  type ColorScheme,
  type ThemeColors,
} from './tokens';

/** User preference for appearance (§55 "Aplicativo"). */
export type ThemePreference = 'system' | 'dark' | 'light';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  timing: typeof timing;
}

interface ThemeContextValue extends Theme {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  // Persist the appearance preference (§55 "Aplicativo").
  useEffect(() => {
    AsyncStorage.getItem('fittrack.theme').then((v) => {
      if (v === 'dark' || v === 'light' || v === 'system') setPreferenceState(v);
    });
  }, []);
  const setPreference = (p: ThemePreference) => {
    setPreferenceState(p);
    AsyncStorage.setItem('fittrack.theme', p).catch(() => {});
  };

  const value = useMemo<ThemeContextValue>(() => {
    const scheme: ColorScheme =
      preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
    return {
      scheme,
      colors: palette[scheme],
      spacing,
      radius,
      fontSize,
      fontWeight,
      timing,
      preference,
      setPreference,
    };
  }, [preference, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
