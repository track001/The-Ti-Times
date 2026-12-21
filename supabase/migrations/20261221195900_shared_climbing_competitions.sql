create table public.newspaper_shared_competitions (
 id uuid primary key default gen_random_uuid(),
 title text not null default '' check (char_length(title)<=240),
 venue text not null default '' check (char_length(venue)<=240),
 location text not null default '' check (char_length(location)<=240),
 event_date date,
 source_url text not null default '' check (length(source_url)<=2048 and (source_url='' or source_url ~ '^https://')),
 registration_url text not null default '' check (length(registration_url)<=2048 and (registration_url='' or registration_url ~ '^https://')),
 details jsonb not null default '{}'::jsonb check (jsonb_typeof(details)='object' and octet_length(details::text)<=32000),
 archived boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.newspaper_shared_competitions enable row level security;
revoke all on public.newspaper_shared_competitions from public, anon, authenticated;
grant select,insert,update on public.newspaper_shared_competitions to authenticated;
create policy shared_competition_select on public.newspaper_shared_competitions for select to authenticated using ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member()));
create policy shared_competition_insert on public.newspaper_shared_competitions for insert to authenticated with check ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member()));
create policy shared_competition_update on public.newspaper_shared_competitions for update to authenticated using ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member())) with check ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member()));
create unique index shared_competition_title_date on public.newspaper_shared_competitions (lower(regexp_replace(title,'[^a-zA-Z0-9]','','g')),event_date,lower(regexp_replace(venue,'[^a-zA-Z0-9]','','g'))) where title<>'' and event_date is not null and venue<>'';
create unique index shared_competition_registration on public.newspaper_shared_competitions (lower(registration_url)) where registration_url<>'';
create unique index shared_competition_source_date on public.newspaper_shared_competitions (lower(source_url),event_date) where source_url<>'' and event_date is not null;
create function newspaper_private.touch_shared_competition() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now(); return new; end;$$;
create trigger shared_competition_touch before update on public.newspaper_shared_competitions for each row execute function newspaper_private.touch_shared_competition();
