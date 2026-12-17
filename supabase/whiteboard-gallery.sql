-- Shared schema reference: applied once to the newspapers' Supabase project.
create table public.newspaper_whiteboard_gallery (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 newspaper text not null check (newspaper in ('ti','solafliy')),
 created_at timestamptz not null default now(),
 image_png text not null check (left(image_png,22)='data:image/png;base64,' and length(image_png) between 80 and 6000000),
 thumbnail text not null check (left(thumbnail,23)='data:image/jpeg;base64,' and length(thumbnail) between 80 and 200000)
);
create index newspaper_whiteboard_gallery_owner_date_idx on public.newspaper_whiteboard_gallery(user_id,newspaper,created_at desc,id desc);
alter table public.newspaper_whiteboard_gallery enable row level security;
revoke all on public.newspaper_whiteboard_gallery from public,anon,authenticated;
grant select,delete on public.newspaper_whiteboard_gallery to authenticated;
grant insert (id,user_id,newspaper,image_png,thumbnail) on public.newspaper_whiteboard_gallery to authenticated;
create policy gallery_owner_select on public.newspaper_whiteboard_gallery for select to authenticated using ((select auth.uid())=user_id);
create policy gallery_owner_insert on public.newspaper_whiteboard_gallery for insert to authenticated with check ((select auth.uid())=user_id);
create policy gallery_owner_delete on public.newspaper_whiteboard_gallery for delete to authenticated using ((select auth.uid())=user_id);

