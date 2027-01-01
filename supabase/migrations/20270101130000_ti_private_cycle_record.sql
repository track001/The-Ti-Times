create table public.ti_cycle(
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1,
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<2000000)
);
alter table public.ti_cycle enable row level security;
revoke all on public.ti_cycle from public,anon,authenticated;
grant select,update(payload,revision) on public.ti_cycle to authenticated;
create function newspaper_private.cycle_session() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from auth.sessions s join auth.users u on u.id=s.user_id
 where s.id::text=auth.jwt()->>'session_id' and s.user_id=auth.uid()
 and u.email_confirmed_at is not null and u.email=auth.jwt()->>'email'
 and u.raw_app_meta_data->>'provider'='google' and (u.banned_until is null or u.banned_until<now())
 and (s.not_after is null or s.not_after>now()) and newspaper_private.can_read_audit_log())
$$;
revoke all on function newspaper_private.cycle_session() from public,anon;
grant execute on function newspaper_private.cycle_session() to authenticated;
create policy own_cycle on public.ti_cycle for all to authenticated using(owner_id=(select auth.uid()) and (select newspaper_private.cycle_session())) with check(owner_id=(select auth.uid()) and (select newspaper_private.cycle_session()));
create function public.ti_cycle_record(operation text,expected integer default null,record_data jsonb default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.ti_cycle;
begin
 if operation='available' then return to_jsonb(exists(select 1 from public.ti_cycle where owner_id=auth.uid())); end if;
 if operation='read' then select * into r from public.ti_cycle where owner_id=auth.uid();
 elsif operation='save' then
 update public.ti_cycle set payload=record_data,revision=revision+1 where owner_id=auth.uid() and revision=expected returning * into r;
 else raise exception 'Unknown action'; end if;
 if r.owner_id is null then raise exception 'Unavailable or changed'; end if;
 return jsonb_build_object('revision',r.revision,'payload',r.payload);
end$$;
revoke all on function public.ti_cycle_record(text,integer,jsonb) from public,anon;
grant execute on function public.ti_cycle_record(text,integer,jsonb) to authenticated;