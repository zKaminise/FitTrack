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
