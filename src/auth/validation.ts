/** Shared form validation used by auth screens and services (§5, §94). */

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isStrongEnough(password: string): boolean {
  return password.length >= 8;
}

/** Non-cryptographic hash for the LOCAL demo store only — never used for real
 *  auth (Supabase handles that server-side). Avoids storing plaintext in demo. */
export function demoHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = (h * 33) ^ input.charCodeAt(i);
  return (h >>> 0).toString(36);
}
