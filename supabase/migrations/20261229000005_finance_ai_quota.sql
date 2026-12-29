begin;
create table finance_private.ai_usage (
 household_id uuid not null,
 day date not null,
 requests int not null default 0 check(requests>=0),
 primary key(household_id,day)
);
alter table finance_private.ai_usage enable row level security;
revoke all on finance_private.ai_usage from public,anon,authenticated;
create function finance_private.reserve_ai_request(p_household uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); used int;
begin
 if caller is null or not exists(select 1 from finance_private.pending_owner p where p.claimed_by=p_household and p.claimed_at is not null) then return false; end if;
 if not (caller=p_household or exists(select 1 from public.finance_household_members m where m.household_id=p_household and m.member_id=caller)) then return false; end if;
 insert into finance_private.ai_usage(household_id,day,requests) values(p_household,current_date,1) on conflict(household_id,day) do update set requests=finance_private.ai_usage.requests+1 where finance_private.ai_usage.requests<15 returning requests into used;
 return used is not null;
end;$$;
revoke all on function finance_private.reserve_ai_request(uuid) from public,anon,authenticated;
grant execute on function finance_private.reserve_ai_request(uuid) to authenticated;
create function public.reserve_finance_ai(p_household uuid) returns boolean language sql security invoker set search_path='' as $$select finance_private.reserve_ai_request(p_household)$$;
revoke all on function public.reserve_finance_ai(uuid) from public,anon,authenticated;
grant execute on function public.reserve_finance_ai(uuid) to authenticated;
commit;
