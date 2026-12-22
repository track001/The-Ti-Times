create table public.newspaper_stream_watch (
 id uuid primary key default gen_random_uuid(),
 title text not null default '' check(char_length(title)<=300),
 url text not null default '' check(char_length(url)<=2000 and (url='' or url ~ '^https?://[^[:space:]]+$')),
 source text not null default '' check(char_length(source)<=500),
 channel text not null default '' check(char_length(channel)<=250),
 posted_on date, scheduled_for date,
 notes text not null default '' check(char_length(notes)<=4000),
 state text not null default 'active' check(state in ('active','watched','archived')),
 updated_at timestamptz not null default now()
);
create table public.newspaper_stream_watch_public (
 id uuid primary key, title text not null, url text not null
);
alter table public.newspaper_stream_watch enable row level security;
alter table public.newspaper_stream_watch_public enable row level security;
revoke all on public.newspaper_stream_watch,public.newspaper_stream_watch_public from public,anon,authenticated;
grant select,insert,update on public.newspaper_stream_watch to authenticated;
grant select on public.newspaper_stream_watch_public to anon,authenticated;
create policy stream_pair_select on public.newspaper_stream_watch for select to authenticated using ((select public.paper_pair_access()));
create policy stream_pair_insert on public.newspaper_stream_watch for insert to authenticated with check ((select public.paper_pair_access()));
create policy stream_pair_update on public.newspaper_stream_watch for update to authenticated using ((select public.paper_pair_access())) with check ((select public.paper_pair_access()));
create policy stream_public_read on public.newspaper_stream_watch_public for select to anon,authenticated using (true);
create function newspaper_private.sync_stream_watch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.updated_at=clock_timestamp();
 if new.state='active' and (new.title<>'' or new.url<>'') then
  insert into public.newspaper_stream_watch_public(id,title,url) values (new.id,new.title,new.url)
  on conflict(id) do update set title=excluded.title,url=excluded.url;
 else
  delete from public.newspaper_stream_watch_public where id=new.id;
 end if;
 return new;
end; $$;
revoke all on function newspaper_private.sync_stream_watch() from public,anon,authenticated;
create trigger sync_stream_watch before insert or update on public.newspaper_stream_watch for each row execute function newspaper_private.sync_stream_watch();
insert into public.newspaper_stream_watch(title,url,source,channel,scheduled_for) values
 ('Board Lords · Christmas Day release','https://www.instagram.com/tensionclimbing/','Tension Climbing Instagram (reader-confirmed announcement; direct upload pending)','Tension Climbing','2026-12-25');