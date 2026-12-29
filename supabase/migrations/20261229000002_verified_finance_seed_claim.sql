begin;
alter table finance_private.pending_owner add column claimed_at timestamptz, add column claimed_by uuid;
create function finance_private.claim_seed() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  verified_email text;
  inserted integer;
begin
  if caller is null then return false; end if;
  select lower(u.email) into verified_email from auth.users u
  where u.id=caller and u.email_confirmed_at is not null and u.is_anonymous is not true;
  if verified_email is null then return false; end if;
  perform 1 from finance_private.pending_owner p where p.email=verified_email and p.claimed_at is null for update;
  if not found then return false; end if;
  if not exists (select 1 from finance_private.seed_transactions) then return false; end if;
  insert into public.finance_workspaces(owner_id,state)
    select caller,jsonb_build_object('rows',jsonb_agg(t.record order by t.ordinal),'imports',jsonb_build_array(jsonb_build_object('date','2026-12-29','format','Private categorized history','added',count(*),'skipped',0))) from finance_private.seed_transactions t
    on conflict(owner_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted=1 then
    update finance_private.pending_owner set claimed_at=now(), claimed_by=caller where email=verified_email;
    return true;
  end if;
  return false;
end;
$$;
revoke all on function finance_private.claim_seed() from public, anon, authenticated;
grant usage on schema finance_private to authenticated;
grant execute on function finance_private.claim_seed() to authenticated;
create function public.claim_finance_seed() returns boolean language sql security invoker set search_path='' as $$ select finance_private.claim_seed() $$;
revoke all on function public.claim_finance_seed() from public, anon, authenticated;
grant execute on function public.claim_finance_seed() to authenticated;

commit;
