/**
 * Design tokens — single source of truth for the FitTrack visual identity.
 *
 * Everything visual routes through here so the brand (accent color, radius,
 * spacing) can be re-skinned globally without touching screens. See prompt §3.
 */

export type ColorScheme = 'dark' | 'light';

/** Brand accent. Warm orange by default (§3); swap here to re-brand. */
const accent = {
  50: '#FFF3EC',
  100: '#FFE1CC',
  300: '#FFB27A',
  500: '#FF6B2C', // primary
  600: '#F2571A',
  700: '#C7420F',
} as const;

const semantic = {
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',
} as const;

export interface ThemeColors {
  /** App background, near-black in dark mode (§3). */
  background: string;
  /** Elevated surfaces / cards, slightly lighter than background. */
  surface: string;
  surfaceAlt: string;
  /** Pressed / active surface. */
  surfacePressed: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textFaint: string;
  /** On-accent foreground (text/icon sitting on the accent color). */
  onAccent: string;
  accent: string;
  accentSoft: string;
  accentPressed: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  /** Bottom navigation background. */
  tabBar: string;
  tabInactive: string;
  overlay: string;
}

export const palette: Record<ColorScheme, ThemeColors> = {
  dark: {
    background: '#0B0B0F',
    surface: '#16161C',
    surfaceAlt: '#1E1E26',
    surfacePressed: '#26262F',
    border: '#26262F',
    borderStrong: '#3A3A45',
    text: '#F5F5F7',
    textMuted: '#A1A1AB',
    textFaint: '#6B6B75',
    onAccent: '#FFFFFF',
    accent: accent[500],
    accentSoft: 'rgba(255,107,44,0.14)',
    accentPressed: accent[600],
    success: semantic.success,
    warning: semantic.warning,
    danger: semantic.danger,
    info: semantic.info,
    tabBar: '#101015',
    tabInactive: '#6B6B75',
    overlay: 'rgba(0,0,0,0.6)',
  },
  light: {
    background: '#F6F6F8',
    surface: '#FFFFFF',
    surfaceAlt: '#F0F0F3',
    surfacePressed: '#E7E7EC',
    border: '#E4E4EA',
    borderStrong: '#D0D0D8',
    text: '#141419',
    textMuted: '#5C5C66',
    textFaint: '#9A9AA4',
    onAccent: '#FFFFFF',
    accent: accent[600],
    accentSoft: 'rgba(242,87,26,0.12)',
    accentPressed: accent[700],
    success: '#059669',
    warning: '#D97706',
    danger: '#DC2626',
    info: '#2563EB',
    tabBar: '#FFFFFF',
    tabInactive: '#9A9AA4',
    overlay: 'rgba(0,0,0,0.4)',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 26,
  xxxl: 34,
  /** Big numbers during a workout (§72). */
  display: 44,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

export const timing = {
  fast: 120,
  base: 200,
  slow: 320,
} as const;

export type Spacing = keyof typeof spacing;
export type Radius = keyof typeof radius;
