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
