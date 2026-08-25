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
