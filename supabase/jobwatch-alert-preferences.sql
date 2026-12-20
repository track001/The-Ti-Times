-- Additive migration, run once on the shared project after jobwatch.sql.
begin;
alter table public.newspaper_jobwatch_devices
 add column if not exists preferences jsonb
  check(preferences is null or (jsonb_typeof(preferences)='object' and octet_length(preferences::text)<4000)),
 add column if not exists pending jsonb not null default '[]'::jsonb
  check(jsonb_typeof(pending)='array' and octet_length(pending::text)<36000),
 add column if not exists pending_since timestamptz;
-- Keep existing legacy filters, delivery history, and sessions intact.
commit;
