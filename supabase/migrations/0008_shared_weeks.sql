-- Friends' board: which days of this week someone logged anything. Additive and safe to run twice; the app hides the
-- board until this is applied.
--
-- One row a person, and the row is the switch: "Show my days to friends" writes it, turning it off deletes it. It holds
-- dates and nothing else: no meal, no number. The app replaces the days as they change, so older weeks are not kept.
-- The row goes with the profile, as when the account is deleted, through the foreign key.
create table if not exists public.shared_weeks (
  owner uuid   primary key references public.profiles (user_id) on delete cascade,
  days  date[] not null check (cardinality(days) <= 7)
);

-- Whether the caller shows their own days. Definer, because a policy that reads its own table would call itself; it
-- answers about the caller only. In the schema the API does not expose, beside private.sees (0005).
create or replace function private.shows_week() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shared_weeks w where w.owner = (select auth.uid()))
$$;
revoke execute on function private.shows_week() from public;
grant execute on function private.shows_week() to authenticated;

alter table public.shared_weeks enable row level security;
revoke all on public.shared_weeks from anon, authenticated;
grant select, insert, update, delete on public.shared_weeks to authenticated;

-- your own row; an accepted friend's only while your own is there: you see days as long as you show yours
drop policy if exists shared_weeks_select on public.shared_weeks;
create policy shared_weeks_select on public.shared_weeks for select to authenticated
  using (owner = (select auth.uid()) or ((select private.shows_week()) and private.sees(owner)));
-- only your own row is ever written, and it cannot be given to someone else
drop policy if exists shared_weeks_insert on public.shared_weeks;
create policy shared_weeks_insert on public.shared_weeks for insert to authenticated with check (owner = (select auth.uid()));
drop policy if exists shared_weeks_update on public.shared_weeks;
create policy shared_weeks_update on public.shared_weeks for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists shared_weeks_delete on public.shared_weeks;
create policy shared_weeks_delete on public.shared_weeks for delete to authenticated using (owner = (select auth.uid()));
