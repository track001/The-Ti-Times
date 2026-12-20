-- Shared by both newspapers. Apply once to the existing project.
begin;
create table if not exists public.newspaper_jobwatch_devices(
 endpoint_id text primary key check(endpoint_id ~ '^[0-9a-f]{64}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 newspaper text not null check(newspaper in ('ti','solafliy')),
 subscription jsonb not null check(jsonb_typeof(subscription)='object' and octet_length(subscription::text)<2600),
 q text not null check(length(q) between 2 and 100),
 location text not null check(length(location)<=100),
 live boolean not null default true,
 seen jsonb not null default '{}'::jsonb check(jsonb_typeof(seen)='object' and octet_length(seen::text)<600000),
 revision uuid not null default gen_random_uuid(),
 last_checked timestamptz,
 last_sent timestamptz,
 last_test timestamptz,
 status text not null default 'Waiting for first check' check(length(status)<=200),
 updated_at timestamptz not null default now()
);
create index if not exists newspaper_jobwatch_owner_idx on public.newspaper_jobwatch_devices(user_id,newspaper);
alter table public.newspaper_jobwatch_devices enable row level security;
drop policy if exists jobwatch_no_direct_client_access on public.newspaper_jobwatch_devices;
create policy jobwatch_no_direct_client_access on public.newspaper_jobwatch_devices as restrictive for all to anon,authenticated using (false) with check (false);
revoke all on public.newspaper_jobwatch_devices from public,anon,authenticated;
grant select,insert,update,delete on public.newspaper_jobwatch_devices to service_role;
-- Invoker function; only the server role can read these vault secrets.
create or replace function public.newspaper_jobwatch_config() returns jsonb
 language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(name,decrypted_secret),'{}'::jsonb)
 from vault.decrypted_secrets
 where name in ('newspaper_jobwatch_public','newspaper_jobwatch_private','newspaper_jobwatch_cron')
 $$;
revoke all on function public.newspaper_jobwatch_config() from public,anon,authenticated;
grant execute on function public.newspaper_jobwatch_config() to service_role;
-- Service-only membership check for scheduled delivery, to respect revoked accounts.
-- The server's existing service role can read the limited result, never user details.
create or replace function newspaper_private.jobwatch_member(p_user uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists (select 1 from auth.users u join newspaper_private.account_members m on lower(u.email)=m.email
  where u.id=p_user and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))
 $$;
revoke all on function newspaper_private.jobwatch_member(uuid) from public,anon,authenticated;
grant usage on schema newspaper_private to service_role;
grant execute on function newspaper_private.jobwatch_member(uuid) to service_role;
create or replace function public.newspaper_jobwatch_member(p_user uuid) returns boolean
 language sql stable security invoker set search_path='' as $$
 select newspaper_private.jobwatch_member(p_user)
 $$;
revoke all on function public.newspaper_jobwatch_member(uuid) from public,anon,authenticated;
grant execute on function public.newspaper_jobwatch_member(uuid) to service_role;
commit;
