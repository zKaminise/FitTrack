/**
 * DEV-ONLY cleanup of QA/test data (§35, §37).
 *
 * Uses the SERVICE ROLE key — NEVER import this from the app, and never put the
 * service role key in EXPO_PUBLIC_*. Run manually from a trusted shell:
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     node --experimental-strip-types scripts/cleanup-test-data.ts --confirm
 *
 * Guards:
 *  • refuses to run without --confirm;
 *  • refuses without a service-role key in the environment;
 *  • only deletes auth users whose email matches known TEST prefixes.
 */
import { createClient } from '@supabase/supabase-js';

const TEST_PREFIXES = ['fittrack.', 'club.', 'qa.', 'probe.'];
const isTestEmail = (email: string) =>
  email.endsWith('@gmail.com') && TEST_PREFIXES.some((p) => email.startsWith(p));

async function main() {
  if (!process.argv.includes('--confirm')) {
    console.error('Refusing to run without --confirm. This permanently deletes test data.');
    process.exit(1);
  }
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in the environment.');
    process.exit(1);
  }

  const admin = createClient(url, serviceKey);
  let page = 1;
  let removed = 0;
  // Paginate auth users and delete matching test accounts (cascades their data).
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const users = data.users ?? [];
    if (users.length === 0) break;
    for (const u of users) {
      if (u.email && isTestEmail(u.email)) {
        await admin.auth.admin.deleteUser(u.id);
        removed++;
        console.log('deleted', u.email);
      }
    }
    if (users.length < 200) break;
    page++;
  }
  console.log(`Done. Removed ${removed} test user(s) and their cascaded data.`);
  console.log('Note: run scripts/cleanup_test_data.sql too for storage objects if needed.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
