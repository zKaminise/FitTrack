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
