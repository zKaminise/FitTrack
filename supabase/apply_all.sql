-- FitTrack — TODAS as migrations (setup novo).

-- === migrations/0001_schema.sql ===
-- FitTrack — core schema (prompt §59).
-- Design rule that drives everything: a workout TEMPLATE is never mutated by a
-- SESSION. Sessions snapshot what actually happened so history is immutable
-- (§27, §60, §92). Private health data is separated from public/social data (§61).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Identity & profile
-- ---------------------------------------------------------------------------

-- Public-facing profile (§53, §59 user_profiles). One row per auth user.
create table if not exists user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  name text,
  bio text,
  avatar_url text,
  is_private boolean not null default true, -- private by default (§54)
  referral_code text unique not null default encode(gen_random_bytes(4), 'hex'),
  created_at timestamptz not null default now()
);

-- Private onboarding data — never exposed publicly (§7, §61 onboarding_profiles).
create table if not exists onboarding_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  birth_date date,
  height_cm numeric,
  weight_kg numeric,
  gender text,
  activity_level text,
  goal_primary text,
  goal_secondary text,
  experience text,
  location text,
  equipment text[] default '{}',
  days_per_week int,
  minutes_per_session int,
  priority_muscles text[] default '{}',
  disliked_exercises text[] default '{}',
  restrictions text,                -- voluntary, private (§7)
  meals text[] default '{}',        -- configured meals (§8)
  dietary_restrictions text[] default '{}',
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Exercise library
-- ---------------------------------------------------------------------------

create table if not exists muscle_groups (
  id text primary key,        -- 'chest', 'back'…
  label text not null
);

-- Global + user-created exercises. owner_id null = global library (admin, §69).
create table if not exists exercises (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  name text not null,
  aliases text[] default '{}',
  primary_muscle text not null references muscle_groups (id),
  secondary_muscles text[] default '{}',
  equipment text not null,
  difficulty text not null default 'beginner',
  register_type text not null default 'weight_reps',
  unilateral boolean not null default false,
  instructions text[] default '{}',      -- editable without an app update (§24)
  common_mistakes text[] default '{}',
  media_url text,                          -- own/licensed media only (§23)
  is_blocked boolean not null default false,
  is_custom boolean not null default false,
  created_at timestamptz not null default now()
);

-- Equivalence rules powering substitution suggestions (§28).
create table if not exists exercise_substitutions_catalog (
  exercise_id text not null references exercises (id) on delete cascade,
  substitute_id text not null references exercises (id) on delete cascade,
  rank int not null default 0,
  primary key (exercise_id, substitute_id)
);

-- ---------------------------------------------------------------------------
-- Templates (the model — §12.1)
-- ---------------------------------------------------------------------------

create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,            -- "Treino A"
  label text,                    -- "Peito + Tríceps"
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references workouts (id) on delete cascade,
  exercise_id text not null references exercises (id),
  position int not null,
  target_sets jsonb not null default '[]',   -- [{type,repRangeMin,repRangeMax,restSeconds,rir,rpe}]
  superset_group text,
  notes text
);

-- ---------------------------------------------------------------------------
-- Programming (when — §12.2, §14–17)
-- ---------------------------------------------------------------------------

create table if not exists workout_programs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  schedule_kind text not null,               -- 'fixed' | 'rotating'
  -- fixed: {"byWeekday": {"1": ["<workout_id>"], ...}}
  -- rotating: {"sequence":[{"kind":"workout","templateId":"..."}|{"kind":"rest"}],
  --            "startDate":"yyyy-mm-dd","missedBehavior":"keep_calendar"|"shift_cycle"}
  schedule jsonb not null,
  created_at timestamptz not null default now()
);

-- Periodization is an independent layer combinable with any schedule (§17).
create table if not exists periodization_programs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  program_id uuid references workout_programs (id) on delete set null,
  name text not null,
  start_date date not null,
  loops boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists periodization_weeks (
  id uuid primary key default gen_random_uuid(),
  periodization_id uuid not null references periodization_programs (id) on delete cascade,
  position int not null,
  name text not null,
  rep_range_min int,
  rep_range_max int,
  intensity_pct numeric,     -- reference vs base load, not a prescription (§17)
  rir int,
  rpe numeric,
  rest_seconds int,
  sets int
);

-- ---------------------------------------------------------------------------
-- Sessions (what happened — §12.3/4). Snapshots; never recomputed (§60).
-- ---------------------------------------------------------------------------

create table if not exists workout_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  workout_id uuid references workouts (id) on delete set null,
  template_name text not null,        -- snapshot of the template name (§60)
  session_date date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'in_progress',
  feeling text,
  note text
);

create table if not exists workout_session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions (id) on delete cascade,
  planned_exercise_id text references exercises (id),   -- what the template asked
  performed_exercise_id text not null references exercises (id), -- what was done (§27)
  substitution_reason text,
  position int not null,
  superset_group text,
  notes text
);

create table if not exists workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_exercise_id uuid not null references workout_session_exercises (id) on delete cascade,
  position int not null,
  set_type text not null default 'working',
  weight numeric,
  reps int,
  time_seconds int,
  distance_meters numeric,
  completed boolean not null default false,
  completed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Body & nutrition (private — §52, §48)
-- ---------------------------------------------------------------------------

create table if not exists body_weight_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null,
  weight_kg numeric not null,
  created_at timestamptz not null default now(),
  unique (owner_id, logged_on)
);

create table if not exists foods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade, -- null = global
  name text not null,
  kcal numeric, protein_g numeric, carb_g numeric, fat_g numeric,
  serving text
);

create table if not exists meals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  meal_date date not null,
  slot text not null            -- 'breakfast','lunch'…
);

create table if not exists meal_entries (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references meals (id) on delete cascade,
  -- Not an FK: entries are self-contained (name+macros copied) and may reference
  -- either a global seed food (text id) or a user's custom food (uuid).
  food_id text,
  name text not null,
  quantity numeric,
  kcal numeric, protein_g numeric, carb_g numeric, fat_g numeric
);

-- ---------------------------------------------------------------------------
-- Social (public when allowed — §42–47)
-- ---------------------------------------------------------------------------

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  body text,
  media_url text,
  kind text not null default 'text',   -- text|photo|workout|record|progress|meal
  visibility text not null default 'followers',
  club_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists post_likes (
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  followee_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create table if not exists blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  primary key (blocker_id, blocked_id)
);

create table if not exists clubs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  avatar_url text, cover_url text,
  category text,
  is_private boolean not null default false,
  member_limit int,
  auto_approve boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists club_members (
  club_id uuid not null references clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member',   -- owner|admin|moderator|member
  approved boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Growth & platform
-- ---------------------------------------------------------------------------

create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  referred_id uuid references auth.users (id) on delete cascade,
  code text not null,
  status text not null default 'pending',  -- pending|confirmed
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free',        -- free|pro|referral_reward|promotional (§80)
  status text not null default 'active',
  source text,                               -- stripe|apple|google|referral
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Server-controlled rollout switches (§70). Read-only to clients.
create table if not exists feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text
);

create index if not exists idx_sessions_owner_date on workout_sessions (owner_id, session_date desc);
create index if not exists idx_session_exercises_session on workout_session_exercises (session_id);
create index if not exists idx_posts_author on posts (author_id, created_at desc);
create index if not exists idx_follows_followee on follows (followee_id);


-- === migrations/0002_rls.sql ===
-- Row Level Security (prompt §61).
-- Default deny: enabling RLS with no policy blocks all access. We then grant the
-- narrowest access that each feature needs. Private health data (onboarding,
-- weight, meals, sessions) is owner-only. Social data is visible per privacy.

alter table user_profiles           enable row level security;
alter table onboarding_profiles     enable row level security;
alter table exercises               enable row level security;
alter table workouts                enable row level security;
alter table workout_exercises       enable row level security;
alter table workout_programs        enable row level security;
alter table periodization_programs  enable row level security;
alter table periodization_weeks     enable row level security;
alter table workout_sessions        enable row level security;
alter table workout_session_exercises enable row level security;
alter table workout_sets            enable row level security;
alter table body_weight_logs        enable row level security;
alter table foods                   enable row level security;
alter table meals                   enable row level security;
alter table meal_entries            enable row level security;
alter table posts                   enable row level security;
alter table comments                enable row level security;
alter table post_likes              enable row level security;
alter table follows                 enable row level security;
alter table blocks                  enable row level security;
alter table clubs                   enable row level security;
alter table club_members            enable row level security;
alter table referrals               enable row level security;
alter table subscriptions           enable row level security;
alter table notifications           enable row level security;
alter table feature_flags           enable row level security;

-- --- Profiles: public rows readable by all; private rows only by owner/followers.
create policy profiles_select on user_profiles for select using (
  not is_private
  or user_id = auth.uid()
  or exists (select 1 from follows f where f.followee_id = user_profiles.user_id and f.follower_id = auth.uid())
);
create policy profiles_write on user_profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --- Onboarding: strictly owner-only (private, §7/§61).
create policy onboarding_owner on onboarding_profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --- Exercises: global library readable by all; custom ones owner-only.
create policy exercises_select on exercises for select using (
  owner_id is null or owner_id = auth.uid()
);
create policy exercises_write on exercises for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- --- Owner-only helper applied to all private, owner-scoped tables.
create policy workouts_owner on workouts for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy programs_owner on workout_programs for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy periodization_owner on periodization_programs for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy sessions_owner on workout_sessions for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy bodyweight_owner on body_weight_logs for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy meals_owner on meals for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy notifications_owner on notifications for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy subscriptions_read on subscriptions for select using (user_id = auth.uid());

-- --- Child tables inherit ownership through their parent.
create policy workout_exercises_owner on workout_exercises for all using (
  exists (select 1 from workouts w where w.id = workout_exercises.workout_id and w.owner_id = auth.uid())
) with check (
  exists (select 1 from workouts w where w.id = workout_exercises.workout_id and w.owner_id = auth.uid())
);
create policy periodization_weeks_owner on periodization_weeks for all using (
  exists (select 1 from periodization_programs p where p.id = periodization_weeks.periodization_id and p.owner_id = auth.uid())
) with check (
  exists (select 1 from periodization_programs p where p.id = periodization_weeks.periodization_id and p.owner_id = auth.uid())
);
create policy session_exercises_owner on workout_session_exercises for all using (
  exists (select 1 from workout_sessions s where s.id = workout_session_exercises.session_id and s.owner_id = auth.uid())
) with check (
  exists (select 1 from workout_sessions s where s.id = workout_session_exercises.session_id and s.owner_id = auth.uid())
);
create policy sets_owner on workout_sets for all using (
  exists (
    select 1 from workout_session_exercises se
    join workout_sessions s on s.id = se.session_id
    where se.id = workout_sets.session_exercise_id and s.owner_id = auth.uid()
  )
) with check (
  exists (
    select 1 from workout_session_exercises se
    join workout_sessions s on s.id = se.session_id
    where se.id = workout_sets.session_exercise_id and s.owner_id = auth.uid()
  )
);
create policy meal_entries_owner on meal_entries for all using (
  exists (select 1 from meals m where m.id = meal_entries.meal_id and m.owner_id = auth.uid())
) with check (
  exists (select 1 from meals m where m.id = meal_entries.meal_id and m.owner_id = auth.uid())
);
create policy foods_access on foods for select using (owner_id is null or owner_id = auth.uid());
create policy foods_write on foods for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- --- Social visibility, honoring follows and blocks.
create policy posts_select on posts for select using (
  author_id = auth.uid()
  or (visibility = 'public')
  or (visibility = 'followers' and exists (
        select 1 from follows f where f.followee_id = posts.author_id and f.follower_id = auth.uid()))
  or (club_id is not null and exists (
        select 1 from club_members cm where cm.club_id = posts.club_id and cm.user_id = auth.uid()))
);
create policy posts_write on posts for all
  using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy comments_select on comments for select using (
  exists (select 1 from posts p where p.id = comments.post_id)  -- gated by posts RLS
);
create policy comments_write on comments for all
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy likes_write on post_likes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy follows_read on follows for select using (
  follower_id = auth.uid() or followee_id = auth.uid()
);
create policy follows_write on follows for all
  using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy blocks_owner on blocks for all
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- --- Clubs: public clubs discoverable; private clubs to members only.
create policy clubs_select on clubs for select using (
  not is_private
  or owner_id = auth.uid()
  or exists (select 1 from club_members cm where cm.club_id = clubs.id and cm.user_id = auth.uid())
);
create policy clubs_write on clubs for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy club_members_select on club_members for select using (
  user_id = auth.uid()
  or exists (select 1 from clubs c where c.id = club_members.club_id and c.owner_id = auth.uid())
);
create policy club_members_self on club_members for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --- Referrals visible to the people involved.
create policy referrals_read on referrals for select using (
  referrer_id = auth.uid() or referred_id = auth.uid()
);
create policy referrals_write on referrals for insert with check (referrer_id = auth.uid());

-- --- Feature flags: readable by everyone, writable only by service role (§70).
create policy flags_read on feature_flags for select using (true);

-- --- Muscle groups: reference data — RLS on, public read (avoids Security
--     Advisor "RLS disabled on public table" warning, §27). Writes: service role.
alter table muscle_groups enable row level security;
create policy muscle_groups_read on muscle_groups for select using (true);


-- === migrations/0003_onboarding_challenges_storage.sql ===
-- 0003 — onboarding resume, club challenges, and storage (§8, §27–30).

-- --- Onboarding resume across devices (§8) --------------------------------
alter table onboarding_profiles add column if not exists current_step int not null default 0;
alter table onboarding_profiles add column if not exists completed boolean not null default false;

-- --- Club challenges (§27–28) --------------------------------------------
create table if not exists club_challenges (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references clubs (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  metric text not null default 'workouts',   -- workouts|checkins|streak|frequency
  goal int not null default 20,
  start_date date not null,
  end_date date not null,
  status text not null default 'active',      -- active|ended
  created_at timestamptz not null default now()
);

create table if not exists club_challenge_participants (
  challenge_id uuid not null references club_challenges (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  user_name text,
  progress int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

alter table club_challenges enable row level security;
alter table club_challenge_participants enable row level security;

-- Challenges visible to club members; managed by owner/admin.
create policy challenges_select on club_challenges for select using (
  exists (select 1 from club_members cm where cm.club_id = club_challenges.club_id and cm.user_id = auth.uid())
  or exists (select 1 from clubs c where c.id = club_challenges.club_id and not c.is_private)
);
create policy challenges_manage on club_challenges for all using (
  exists (select 1 from club_members cm where cm.club_id = club_challenges.club_id and cm.user_id = auth.uid() and cm.role in ('owner','admin'))
) with check (
  exists (select 1 from club_members cm where cm.club_id = club_challenges.club_id and cm.user_id = auth.uid() and cm.role in ('owner','admin'))
);

create policy challenge_parts_select on club_challenge_participants for select using (
  exists (select 1 from club_members cm join club_challenges ch on ch.id = club_challenge_participants.challenge_id
          where cm.club_id = ch.club_id and cm.user_id = auth.uid())
);
create policy challenge_parts_self on club_challenge_participants for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --- Referred name convenience (§9) --------------------------------------
alter table referrals add column if not exists referred_name text;

-- --- Storage buckets (§29) ------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('post-media', 'post-media', true),
  ('club-media', 'club-media', true),
  ('exercise-media', 'exercise-media', true)
on conflict (id) do nothing;

-- Public read for these buckets.
create policy "public read media" on storage.objects for select
  using (bucket_id in ('avatars', 'post-media', 'club-media', 'exercise-media'));

-- Users write only inside their own folder (path prefix = their uid).
create policy "user writes own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "user updates own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "user writes own post media" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "user updates own post media" on storage.objects for update to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "user writes own club media" on storage.objects for insert to authenticated
  with check (bucket_id = 'club-media' and (storage.foldername(name))[1] = auth.uid()::text);


-- === migrations/0004_seed.sql ===
-- 0004 — reference seeds (§35, §36): muscle groups, feature flags, exercise library.
-- Generated from src/data/exercises.ts (keep IDs in sync). Global rows (owner_id null).

insert into muscle_groups (id, label) values
  ('chest', 'Peito'),
  ('back', 'Costas'),
  ('legs', 'Pernas'),
  ('quads', 'Quadríceps'),
  ('hamstrings', 'Posteriores'),
  ('glutes', 'Glúteos'),
  ('shoulders', 'Ombros'),
  ('biceps', 'Bíceps'),
  ('triceps', 'Tríceps'),
  ('abs', 'Abdômen'),
  ('forearms', 'Antebraço'),
  ('calves', 'Panturrilha'),
  ('lower_back', 'Lombar'),
  ('traps', 'Trapézio'),
  ('cardio', 'Cardio'),
  ('full_body', 'Corpo inteiro')
on conflict (id) do update set label = excluded.label;

insert into feature_flags (key, enabled) values
  ('nutrition_ai', false),
  ('workout_ai', false),
  ('photo_food_scan', false),
  ('garmin_integration', false),
  ('apple_health', false),
  ('pdf_export', false),
  ('referrals_rewards', true)
on conflict (key) do nothing;

insert into exercises (id, owner_id, name, aliases, primary_muscle, secondary_muscles, equipment, difficulty, register_type, unilateral, instructions, common_mistakes, is_custom) values
  ('ex_supino_reto_maquina', null, 'Supino reto máquina', array['Chest press','Supino máquina']::text[], 'chest', array['triceps','shoulders']::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o banco de forma que as pegadas fiquem na linha do peito.','Mantenha as escápulas retraídas e apoiadas.','Empurre de forma controlada até quase estender os cotovelos.','Retorne lentamente controlando a fase excêntrica.']::text[], array['Descer rápido demais','Tirar os ombros do apoio']::text[], false),
  ('ex_supino_reto_halteres', null, 'Supino reto com halteres', array[]::text[], 'chest', array['triceps','shoulders']::text[], 'dumbbell', 'intermediate', 'weight_reps', false, array['Deite no banco com um halter em cada mão sobre o peito.','Desça os halteres até a linha do peito mantendo controle.','Empurre de volta sem travar os cotovelos.']::text[], array[]::text[], false),
  ('ex_supino_reto_barra', null, 'Supino reto com barra', array[]::text[], 'chest', array['triceps','shoulders']::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Deite no banco com a barra na linha dos olhos.','Pegada pouco mais aberta que os ombros.','Desça até tocar o peito e empurre de volta.']::text[], array[]::text[], false),
  ('ex_supino_inclinado_maquina', null, 'Supino inclinado máquina', array[]::text[], 'chest', array['shoulders','triceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o assento.','Empurre para cima e à frente.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_crucifixo_maquina', null, 'Crucifixo máquina (peck deck)', array[]::text[], 'chest', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Cotovelos levemente flexionados.','Aproxime os braços à frente.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_crossover', null, 'Crossover na polia', array[]::text[], 'chest', array['shoulders']::text[], 'cable', 'intermediate', 'weight_reps', false, array['Incline levemente o tronco.','Cruze as mãos à frente.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_flexao', null, 'Flexão de braço', array[]::text[], 'chest', array['triceps','shoulders','abs']::text[], 'bodyweight', 'beginner', 'reps', false, array['Mãos na largura dos ombros.','Desça o corpo alinhado.','Empurre de volta.']::text[], array[]::text[], false),
  ('ex_triceps_corda', null, 'Tríceps corda na polia', array[]::text[], 'triceps', array[]::text[], 'cable', 'beginner', 'weight_reps', false, array['Cotovelos junto ao corpo.','Estenda abrindo a corda no fim.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_triceps_unilateral', null, 'Tríceps unilateral na polia', array[]::text[], 'triceps', array[]::text[], 'cable', 'intermediate', 'weight_reps', true, array['Uma mão por vez.','Estenda o cotovelo.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_puxada_frente', null, 'Puxada frontal', array[]::text[], 'back', array['biceps']::text[], 'cable', 'beginner', 'weight_reps', false, array['Pegada aberta.','Puxe até a linha do queixo.','Controle a subida.']::text[], array[]::text[], false),
  ('ex_remada_maquina', null, 'Remada máquina', array[]::text[], 'back', array['biceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Peito apoiado.','Puxe aproximando as escápulas.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_rosca_direta', null, 'Rosca direta com barra', array[]::text[], 'biceps', array['forearms']::text[], 'barbell', 'beginner', 'weight_reps', false, array['Cotovelos fixos.','Suba a barra.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_agachamento', null, 'Agachamento livre', array[]::text[], 'quads', array['glutes','hamstrings','lower_back']::text[], 'barbell', 'advanced', 'weight_reps', false, array['Barra apoiada no trapézio.','Desça até a coxa paralela.','Suba empurrando o chão.']::text[], array[]::text[], false),
  ('ex_leg_press', null, 'Leg press 45°', array[]::text[], 'quads', array['glutes','hamstrings']::text[], 'machine', 'beginner', 'weight_reps', false, array['Pés na largura dos ombros.','Desça controlando.','Empurre sem travar joelhos.']::text[], array[]::text[], false),
  ('ex_cadeira_extensora', null, 'Cadeira extensora', array[]::text[], 'quads', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Ajuste o encosto.','Estenda os joelhos.','Retorne controlando.']::text[], array[]::text[], false),
  ('ex_desenvolvimento_maquina', null, 'Desenvolvimento máquina', array[]::text[], 'shoulders', array['triceps']::text[], 'machine', 'beginner', 'weight_reps', false, array['Costas apoiadas.','Empurre para cima.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_esteira', null, 'Esteira', array[]::text[], 'cardio', array['legs']::text[], 'cardio_machine', 'beginner', 'time', false, array['Ajuste a velocidade.','Mantenha a postura ereta.']::text[], array[]::text[], false),
  ('ex_barra_fixa', null, 'Barra fixa', array[]::text[], 'back', array['biceps']::text[], 'bodyweight', 'advanced', 'reps', false, array['Pegada pronada.','Puxe até o queixo passar a barra.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_levantamento_terra', null, 'Levantamento terra', array[]::text[], 'back', array['glutes','hamstrings','lower_back','traps']::text[], 'barbell', 'advanced', 'weight_reps', false, array['Coluna neutra.','Empurre o chão e estenda quadril.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_encolhimento', null, 'Encolhimento com halteres', array[]::text[], 'traps', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Eleve os ombros.','Segure no topo.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_rosca_alternada', null, 'Rosca alternada', array[]::text[], 'biceps', array['forearms']::text[], 'dumbbell', 'beginner', 'weight_reps', true, array['Alterne os braços.','Cotovelo fixo.','Controle a descida.']::text[], array[]::text[], false),
  ('ex_rosca_punho', null, 'Rosca de punho', array[]::text[], 'forearms', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Apoie os antebraços.','Flexione os punhos.','Controle.']::text[], array[]::text[], false),
  ('ex_triceps_testa', null, 'Tríceps testa', array[]::text[], 'triceps', array[]::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Deitado, desça a barra à testa.','Estenda os cotovelos.']::text[], array[]::text[], false),
  ('ex_mergulho', null, 'Mergulho no banco', array[]::text[], 'triceps', array['chest','shoulders']::text[], 'bodyweight', 'beginner', 'reps', false, array['Mãos no banco.','Desça flexionando cotovelos.','Empurre de volta.']::text[], array[]::text[], false),
  ('ex_elevacao_lateral', null, 'Elevação lateral', array[]::text[], 'shoulders', array[]::text[], 'dumbbell', 'beginner', 'weight_reps', false, array['Eleve os braços até a linha dos ombros.','Controle a descida.']::text[], array[]::text[], false),
  ('ex_desenvolvimento_halteres', null, 'Desenvolvimento com halteres', array[]::text[], 'shoulders', array['triceps']::text[], 'dumbbell', 'intermediate', 'weight_reps', false, array['Empurre os halteres acima da cabeça.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_agachamento_hack', null, 'Hack squat', array[]::text[], 'quads', array['glutes']::text[], 'machine', 'intermediate', 'weight_reps', false, array['Pés na plataforma.','Desça controlando.','Empurre sem travar.']::text[], array[]::text[], false),
  ('ex_cadeira_flexora', null, 'Cadeira flexora', array[]::text[], 'hamstrings', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Flexione os joelhos.','Controle o retorno.']::text[], array[]::text[], false),
  ('ex_stiff', null, 'Stiff com barra', array[]::text[], 'hamstrings', array['glutes','lower_back']::text[], 'barbell', 'intermediate', 'weight_reps', false, array['Joelhos semiflexionados.','Desça a barra rente às pernas.','Suba estendendo o quadril.']::text[], array[]::text[], false),
  ('ex_elevacao_pelvica', null, 'Elevação pélvica', array[]::text[], 'glutes', array['hamstrings']::text[], 'barbell', 'beginner', 'weight_reps', false, array['Apoie as costas no banco.','Estenda o quadril.','Contraia no topo.']::text[], array[]::text[], false),
  ('ex_panturrilha_pe', null, 'Panturrilha em pé', array[]::text[], 'calves', array[]::text[], 'machine', 'beginner', 'weight_reps', false, array['Eleve os calcanhares.','Pausa no topo.','Desça alongando.']::text[], array[]::text[], false),
  ('ex_abdominal', null, 'Abdominal supra', array[]::text[], 'abs', array[]::text[], 'bodyweight', 'beginner', 'reps', false, array['Deite com joelhos flexionados.','Eleve o tronco.','Desça controlando.']::text[], array[]::text[], false),
  ('ex_prancha', null, 'Prancha', array[]::text[], 'abs', array['lower_back']::text[], 'bodyweight', 'beginner', 'time', false, array['Apoie antebraços e pontas dos pés.','Mantenha o corpo alinhado.']::text[], array[]::text[], false),
  ('ex_hiperextensao', null, 'Hiperextensão lombar', array[]::text[], 'lower_back', array['glutes']::text[], 'bodyweight', 'beginner', 'reps', false, array['No banco romano, desça o tronco.','Suba até alinhar a coluna.']::text[], array[]::text[], false),
  ('ex_burpee', null, 'Burpee', array[]::text[], 'full_body', array['chest','quads','cardio']::text[], 'bodyweight', 'intermediate', 'reps', false, array['Agache, prancha, flexão, salte.']::text[], array[]::text[], false),
  ('ex_bike', null, 'Bicicleta ergométrica', array[]::text[], 'cardio', array['legs']::text[], 'cardio_machine', 'beginner', 'time', false, array['Ajuste a resistência.','Mantenha a cadência.']::text[], array[]::text[], false)
on conflict (id) do update set
  name = excluded.name, primary_muscle = excluded.primary_muscle,
  secondary_muscles = excluded.secondary_muscles, equipment = excluded.equipment,
  instructions = excluded.instructions;


-- === migrations/0005_fix_club_rls.sql ===
-- 0005 — corrige recursão infinita de RLS (42P17) entre clubs ↔ club_members.
-- As policies se referenciavam mutuamente. Usamos funções SECURITY DEFINER
-- (executam como owner, IGNORANDO RLS) para quebrar o ciclo. Idempotente.

create or replace function public.is_club_member(cid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.club_members
    where club_id = cid and user_id = auth.uid()
  );
$$;

create or replace function public.is_club_owner(cid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.clubs
    where id = cid and owner_id = auth.uid()
  );
$$;

-- Clubes: públicos, do dono, ou dos quais o usuário é membro (via função).
drop policy if exists clubs_select on clubs;
create policy clubs_select on clubs for select using (
  not is_private
  or owner_id = auth.uid()
  or public.is_club_member(id)
);

-- Membros: o próprio, o dono do clube, ou co-membros (via funções — sem recursão).
drop policy if exists club_members_select on club_members;
create policy club_members_select on club_members for select using (
  user_id = auth.uid()
  or public.is_club_owner(club_id)
  or public.is_club_member(club_id)
);

-- Posts: usa a função para o caso de clube (evita recursão via club_members).
drop policy if exists posts_select on posts;
create policy posts_select on posts for select using (
  author_id = auth.uid()
  or visibility = 'public'
  or (visibility = 'followers' and exists (
        select 1 from follows f where f.followee_id = posts.author_id and f.follower_id = auth.uid()))
  or (club_id is not null and public.is_club_member(club_id))
);

-- Desafios: visíveis a membros do clube ou se o clube é público.
drop policy if exists challenges_select on club_challenges;
create policy challenges_select on club_challenges for select using (
  public.is_club_member(club_id)
  or exists (select 1 from clubs c where c.id = club_challenges.club_id and not c.is_private)
);

drop policy if exists challenge_parts_select on club_challenge_participants;
create policy challenge_parts_select on club_challenge_participants for select using (
  exists (
    select 1 from club_challenges ch
    where ch.id = club_challenge_participants.challenge_id
      and public.is_club_member(ch.club_id)
  )
);

-- Gestão de desafios por owner/admin (usa função — sem recursão via clubs).
drop policy if exists challenges_manage on club_challenges;
create policy challenges_manage on club_challenges for all using (
  exists (
    select 1 from club_members cm
    where cm.club_id = club_challenges.club_id
      and cm.user_id = auth.uid()
      and cm.role in ('owner', 'admin')
  )
) with check (
  exists (
    select 1 from club_members cm
    where cm.club_id = club_challenges.club_id
      and cm.user_id = auth.uid()
      and cm.role in ('owner', 'admin')
  )
);


-- === migrations/0006_storage_limits.sql ===
-- 0006 — Storage bucket constraints (§28–29): enforce max size + image MIME
-- server-side, so client validation is backed by the backend. Idempotent.

update storage.buckets
set file_size_limit = 5242880,  -- 5 MB
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id in ('avatars', 'post-media', 'club-media', 'exercise-media');

