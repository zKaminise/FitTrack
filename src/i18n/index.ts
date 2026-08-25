/**
 * i18n layer (§39, §83). Default pt-BR; en/es available. `t()` reads the current
 * locale; the LocaleProvider re-renders the tree on change so components using
 * `t()` pick up the new language without per-component wiring.
 */
import { ptBR } from './pt-BR';
import { en } from './en';
import { es } from './es';

export type Strings = typeof ptBR;

export type Locale = 'pt-BR' | 'en' | 'es';

const locales: Record<Locale, Strings> = { 'pt-BR': ptBR, en, es };

let current: Locale = 'pt-BR';

export function setLocale(l: Locale) {
  current = l;
}
export function getLocale(): Locale {
  return current;
}
export function t(): Strings {
  return locales[current] ?? ptBR;
}

export const LOCALE_OPTIONS: { value: Locale | 'system'; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'pt-BR', label: 'Português' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
];
