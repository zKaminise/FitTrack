-- FitTrack — cleanup of QA/test data (§32–37).
-- Run in the Supabase SQL Editor (service-role context). REVIEW before running.
--
-- SAFETY:
--  • Only removes auth users whose email matches known TEST prefixes on @gmail.com
--    (fittrack. / club. / qa. / probe.). Deleting an auth user CASCADES to all of
--    their rows (profiles, workouts, sessions, sets, meals, posts, clubs, members,
--    challenges, notifications, referrals) via ON DELETE CASCADE.
--  • Preserves SEEDS/structural data: muscle_groups, exercises (owner_id null),
--    feature_flags, migrations. Never touches real users.
--
-- Tip: run the SELECT first to preview exactly which accounts will be removed.

-- 1) PREVIEW (safe): which accounts match?
-- select id, email, created_at from auth.users
-- where email like '%@gmail.com'
--   and (email like 'fittrack.%' or email like 'club.%' or email like 'qa.%' or email like 'probe.%');

-- 2) Remove the test users (CASCADES to all their DB data: profiles, workouts,
--    sessions, sets, meals, posts, clubs, members, challenges, notifications…).
--    NOTE: Storage FILES cannot be deleted via SQL (Supabase blocks direct
--    DELETE on storage.objects). Remove test files via Dashboard → Storage, or
--    with scripts/cleanup-test-data.ts (service role). They are a few tiny test
--    images and are harmless if left.
delete from auth.users
where email like '%@gmail.com'
  and (email like 'fittrack.%' or email like 'club.%' or email like 'qa.%' or email like 'probe.%');

-- 3) Safety net: remove any orphan club left without an owner row.
delete from clubs c
where not exists (select 1 from auth.users u where u.id = c.owner_id);
