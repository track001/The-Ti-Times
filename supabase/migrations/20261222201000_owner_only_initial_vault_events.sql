create table newspaper_private.first_vault_setup (
 account_id uuid not null references auth.users(id) on delete cascade,
 paper text not null check (paper in ('ti','solafliy')),
 feature text not null check (feature in ('Journal','Address book','Travel vault')),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,paper,feature)
);
alter table newspaper_private.first_vault_setup enable row level security;
revoke all on newspaper_private.first_vault_setup from public,anon,authenticated;
create function newspaper_private.capture_first_vault_setup() returns trigger language plpgsql security definer set search_path='' as $$
declare kind text;
begin
 kind:=case
 when new.newspaper='ti' and new.item_key='ti-private-diary-vault' then 'Journal'
 when new.newspaper='ti' and new.item_key='ti-address-history-vault' then 'Address book'
 when (new.newspaper='ti' and new.item_key='ti-flight-tracker-travel-vault') or
      (new.newspaper='solafliy' and new.item_key='solafliy:flight-tracker-travel-vault') then 'Travel vault'
 end;
 if kind is not null and length(new.payload->>'value')>0 then
 insert into newspaper_private.first_vault_setup(account_id,paper,feature) values(new.user_id,new.newspaper,kind) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function newspaper_private.capture_first_vault_setup() from public,anon,authenticated;
create trigger desk_initial_vault_event after insert on public.newspaper_desk for each row
 when (new.item_key in ('ti-private-diary-vault','ti-address-history-vault','ti-flight-tracker-travel-vault','solafliy:flight-tracker-travel-vault'))
 execute function newspaper_private.capture_first_vault_setup();
create function newspaper_private.setup_events() returns table(paper text, feature text, created_at timestamptz) language sql stable security definer set search_path='' as $$
 select e.paper,e.feature,e.created_at from newspaper_private.first_vault_setup e
 where (select newspaper_private.can_read_audit_log()) order by e.created_at desc limit 500
$$;
create function public.newspaper_setup_events() returns table(paper text,feature text,created_at timestamptz) language sql stable security invoker set search_path='' as $$
 select * from newspaper_private.setup_events()
$$;
revoke all on function newspaper_private.setup_events(), public.newspaper_setup_events() from public,anon,authenticated;
grant execute on function newspaper_private.setup_events(), public.newspaper_setup_events() to authenticated;