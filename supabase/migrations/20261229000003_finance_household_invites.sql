begin;
create table public.finance_household_members (
 household_id uuid not null references public.finance_workspaces(owner_id) on delete cascade,
 member_id uuid not null references auth.users(id) on delete cascade,
 member_email text not null,
 joined_at timestamptz not null default now(),
 primary key(household_id,member_id),
 check(household_id<>member_id)
);
create index finance_household_members_member_idx on public.finance_household_members(member_id);
alter table public.finance_household_members enable row level security;
revoke all on public.finance_household_members from public, anon, authenticated;
grant select, delete on public.finance_household_members to authenticated;
create policy household_member_read on public.finance_household_members for select to authenticated using ((select auth.uid()) in (household_id,member_id));
create policy household_member_remove on public.finance_household_members for delete to authenticated using ((select auth.uid())=household_id or (select auth.uid())=member_id);
create policy workspace_family_read on public.finance_workspaces for select to authenticated using (exists (select 1 from public.finance_household_members m where m.household_id=finance_workspaces.owner_id and m.member_id=(select auth.uid())));
create policy workspace_family_update on public.finance_workspaces for update to authenticated using (exists (select 1 from public.finance_household_members m where m.household_id=finance_workspaces.owner_id and m.member_id=(select auth.uid()))) with check (exists (select 1 from public.finance_household_members m where m.household_id=finance_workspaces.owner_id and m.member_id=(select auth.uid())));
create table finance_private.invitations (
 household_id uuid references public.finance_workspaces(owner_id) on delete cascade,
 email text not null check(email=lower(email)),
 created_at timestamptz not null default now(),
 accepted_at timestamptz,
 primary key(household_id,email)
);
alter table finance_private.invitations enable row level security;
revoke all on finance_private.invitations from public,anon,authenticated;
create function finance_private.invite_household(p_email text) returns boolean language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); target text:=lower(trim(p_email));
begin
 if caller is null or length(target)>254 or target !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then return false; end if;
 if not exists(select 1 from auth.users u where u.id=caller and u.email_confirmed_at is not null and not u.is_anonymous and lower(u.email)<>target) then return false; end if;
 if not exists(select 1 from public.finance_workspaces w where w.owner_id=caller) then return false; end if;
 insert into finance_private.invitations(household_id,email) values(caller,target) on conflict(household_id,email) do update set accepted_at=null,created_at=now();
 return true;
end;$$;
create function finance_private.accept_household_invites() returns integer language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); verified_email text; added integer;
begin
 if caller is null then return 0; end if;
 select lower(u.email) into verified_email from auth.users u where u.id=caller and u.email_confirmed_at is not null and not u.is_anonymous;
 if verified_email is null then return 0; end if;
 insert into public.finance_household_members(household_id,member_id,member_email)
 select i.household_id,caller,verified_email from finance_private.invitations i where i.email=verified_email and i.accepted_at is null and i.household_id<>caller and i.created_at>now()-interval '30 days' on conflict do nothing;
 get diagnostics added=row_count;
 update finance_private.invitations i set accepted_at=now() where i.email=verified_email and i.accepted_at is null and i.created_at>now()-interval '30 days' and exists(select 1 from public.finance_household_members m where m.household_id=i.household_id and m.member_id=caller);
 return added;
end;$$;
revoke all on function finance_private.invite_household(text),finance_private.accept_household_invites() from public,anon,authenticated;
grant execute on function finance_private.invite_household(text),finance_private.accept_household_invites() to authenticated;
create function public.invite_finance_household(p_email text) returns boolean language sql security invoker set search_path='' as $$ select finance_private.invite_household(p_email) $$;
create function public.accept_finance_household_invites() returns integer language sql security invoker set search_path='' as $$ select finance_private.accept_household_invites() $$;
revoke all on function public.invite_finance_household(text),public.accept_finance_household_invites() from public,anon,authenticated;
grant execute on function public.invite_finance_household(text),public.accept_finance_household_invites() to authenticated;
commit;
