-- Apply once to the shared newspaper Supabase project.
-- Enroll the two verified Google account emails separately in the private allowlist.
-- Do not commit the actual email addresses to a public repository.
begin;
create schema if not exists newspaper_private;
revoke all on schema newspaper_private from public, anon, authenticated;
grant usage on schema newspaper_private to authenticated;

create table newspaper_private.dining_members (
  email text primary key check (email = lower(btrim(email)) and length(email) between 3 and 254)
);
alter table newspaper_private.dining_members enable row level security;
revoke all on newspaper_private.dining_members from public, anon, authenticated;

-- The helper is not in an exposed schema and returns only whether the current
-- authenticated, verified account is explicitly allowed. No user_metadata claims.
create function newspaper_private.is_dining_member()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from auth.users u
    join newspaper_private.dining_members m on m.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function newspaper_private.is_dining_member() from public, anon, authenticated;
grant execute on function newspaper_private.is_dining_member() to authenticated;

-- An invoker-only API endpoint exposes membership status without disclosing
-- the other member's identity or the contents of the private allowlist.
create function public.newspaper_dining_access()
returns boolean
language sql stable security invoker
set search_path = ''
as $$ select newspaper_private.is_dining_member(); $$;
revoke all on function public.newspaper_dining_access() from public, anon, authenticated;
grant execute on function public.newspaper_dining_access() to authenticated;

create table public.newspaper_dining_wishlist (
  restaurant_key text primary key check (restaurant_key in (
    'restaurant:MacKenzie''s Chop House',
    'restaurant:The Rabbit Hole',
    'restaurant:Marigold Bistro',
    'restaurant:La Baguette French Bistro',
    'restaurant:Aiki Japanese BBQ',
    'restaurant:Sushi O Sushi',
    'restaurant:Guard & Grace',
    'restaurant:The Kitchen American Bistro',
    'restaurant:Le French · DTC',
    'restaurant:Bistro Vendôme',
    'restaurant:Gyu-Kaku Japanese BBQ · Cherry Creek',
    'restaurant:Sushi Den'
  )),
  created_at timestamptz not null default now()
);
alter table public.newspaper_dining_wishlist enable row level security;
revoke all on public.newspaper_dining_wishlist from public, anon, authenticated;
grant select, delete on public.newspaper_dining_wishlist to authenticated;
grant insert (restaurant_key) on public.newspaper_dining_wishlist to authenticated;
create policy dining_member_select on public.newspaper_dining_wishlist
  for select to authenticated using ((select newspaper_private.is_dining_member()));
create policy dining_member_insert on public.newspaper_dining_wishlist
  for insert to authenticated with check ((select newspaper_private.is_dining_member()));
create policy dining_member_delete on public.newspaper_dining_wishlist
  for delete to authenticated using ((select newspaper_private.is_dining_member()));
commit;
