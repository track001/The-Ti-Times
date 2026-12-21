create table public.newspaper_shared_grocery (
 id integer primary key check(id=1),
 version bigint not null default 0 check(version>=0),
 payload jsonb check(payload is null or (jsonb_typeof(payload)='object' and jsonb_typeof(payload->'url')='string' and jsonb_typeof(payload->'items')='array' and jsonb_array_length(payload->'items')<=200 and pg_column_size(payload)<=32768))
);
insert into public.newspaper_shared_grocery(id) values (1);
alter table public.newspaper_shared_grocery enable row level security;
revoke all on public.newspaper_shared_grocery from anon,authenticated,public;
grant select on public.newspaper_shared_grocery to authenticated;
grant update(payload,version) on public.newspaper_shared_grocery to authenticated;
create policy grocery_shared_select on public.newspaper_shared_grocery for select to authenticated using ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member()));
create policy grocery_shared_update on public.newspaper_shared_grocery for update to authenticated using ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member())) with check ((select newspaper_private.is_dining_member()) and (select newspaper_private.is_account_member()));