create or replace function newspaper_private.recommendation_recipient()
returns uuid language sql stable security definer set search_path='' as $$
 select u.id from newspaper_private.home_pair p join auth.users u on lower(u.email)=p.email
 where newspaper_private.paper_pair_access() and newspaper_private.reader_session_ok()
 and u.id<>auth.uid() and u.email_confirmed_at is not null
 limit 1
$$;
revoke all on function newspaper_private.recommendation_recipient() from public, anon;
grant execute on function newspaper_private.recommendation_recipient() to authenticated;
create or replace function public.newspaper_recommendation_access()
returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(newspaper_private.paper_pair_access() and newspaper_private.reader_session_ok() and newspaper_private.recommendation_recipient() is not null,false)
$$;
revoke all on function public.newspaper_recommendation_access() from public, anon;
grant execute on function public.newspaper_recommendation_access() to authenticated;
create table public.newspaper_recommendations (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient_id uuid not null default newspaper_private.recommendation_recipient() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('article','job')),
 title text not null check(length(btrim(title)) between 1 and 200),
 url text not null check(length(url) between 9 and 2048 and url ~ '^https://[^[:space:]/]+(/|$|[?])' and url !~ '[[:space:]]' and split_part(url,'/',3) !~ '@'),
 note text not null default '' check(length(note)<=1000),
 status text not null default 'inbox' check(status in ('inbox','saved','archived')),
 sent_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
alter table public.newspaper_recommendations enable row level security;
revoke all on public.newspaper_recommendations from public, anon, authenticated;
grant select on public.newspaper_recommendations to authenticated;
grant insert(kind,title,url,note) on public.newspaper_recommendations to authenticated;
grant update(status) on public.newspaper_recommendations to authenticated;
create index newspaper_rec_sender_idx on public.newspaper_recommendations(sender_id,sent_at desc);
create index newspaper_rec_recipient_idx on public.newspaper_recommendations(recipient_id,status,sent_at desc);
create policy rec_read on public.newspaper_recommendations for select to authenticated using ((select public.newspaper_recommendation_access()) and ((select auth.uid())=sender_id or (select auth.uid())=recipient_id));
create policy rec_send on public.newspaper_recommendations for insert to authenticated with check ((select public.newspaper_recommendation_access()) and sender_id=(select auth.uid()) and recipient_id=(select newspaper_private.recommendation_recipient()) and status='inbox');
create policy rec_receive on public.newspaper_recommendations for update to authenticated using ((select public.newspaper_recommendation_access()) and recipient_id=(select auth.uid())) with check ((select public.newspaper_recommendation_access()) and recipient_id=(select auth.uid()));
