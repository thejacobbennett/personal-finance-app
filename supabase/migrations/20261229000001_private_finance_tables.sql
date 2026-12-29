begin;
create table public.finance_workspaces (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 state jsonb not null check (jsonb_typeof(state)='object' and jsonb_typeof(state->'rows')='array'),
 revision bigint not null default 1 check (revision > 0),
 updated_at timestamptz not null default now()
);
alter table public.finance_workspaces enable row level security;
revoke all on public.finance_workspaces from public, anon, authenticated;
grant select, insert, update on public.finance_workspaces to authenticated;
create policy workspace_read on public.finance_workspaces for select to authenticated using ((select auth.uid())=owner_id);
create policy workspace_create on public.finance_workspaces for insert to authenticated with check ((select auth.uid())=owner_id);
create policy workspace_update on public.finance_workspaces for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);

create schema finance_private;
revoke all on schema finance_private from public, anon, authenticated;
create table finance_private.pending_owner (
 email text primary key check (email=lower(email))
);
create table finance_private.seed_transactions (
 ordinal integer primary key,
 record jsonb not null
);
alter table finance_private.pending_owner enable row level security;
alter table finance_private.seed_transactions enable row level security;
revoke all on all tables in schema finance_private from public, anon, authenticated;
commit;
