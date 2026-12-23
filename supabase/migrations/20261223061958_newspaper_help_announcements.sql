-- Reader-facing notes only; never publish paper_feedback or private developer notes here.
create table public.newspaper_help_updates (
 id uuid primary key default gen_random_uuid(),
 audience text not null check (audience in ('ti','solafliy','both')),
 title text not null check (char_length(btrim(title)) between 1 and 120),
 message text not null check (char_length(btrim(message)) between 1 and 1800),
 created_at timestamptz not null default now()
);
create table public.newspaper_help_update_receipts (
 announcement_id uuid not null references public.newspaper_help_updates(id) on delete cascade,
 reader_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key(reader_id,announcement_id)
);
create index newspaper_help_updates_created_idx on public.newspaper_help_updates(created_at desc);
create index newspaper_help_update_receipts_announcement_idx on public.newspaper_help_update_receipts(announcement_id);
alter table public.newspaper_help_updates enable row level security;
alter table public.newspaper_help_update_receipts enable row level security;
revoke all on public.newspaper_help_updates,public.newspaper_help_update_receipts from public,anon,authenticated;
grant select on public.newspaper_help_updates,public.newspaper_help_update_receipts to authenticated;
grant insert(audience,title,message) on public.newspaper_help_updates to authenticated;
grant insert(announcement_id,reader_id) on public.newspaper_help_update_receipts to authenticated;
create policy help_updates_read on public.newspaper_help_updates for select to authenticated using ((select newspaper_private.reader_session_ok()));
create policy help_updates_publish_owner on public.newspaper_help_updates for insert to authenticated with check ((select newspaper_private.reader_session_ok()) and (select public.newspaper_can_read_audit_log()));
create policy help_update_receipts_read_own on public.newspaper_help_update_receipts for select to authenticated using ((select newspaper_private.reader_session_ok()) and reader_id=(select auth.uid()));
create policy help_update_receipts_insert_own on public.newspaper_help_update_receipts for insert to authenticated with check ((select newspaper_private.reader_session_ok()) and reader_id=(select auth.uid()));
create function public.newspaper_help_announcements(operation text, edition text, item uuid default null, heading text default null, body text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if not newspaper_private.reader_session_ok() or auth.uid() is null then raise insufficient_privilege; end if;
 if operation='publish' then
  if edition is null or edition not in ('ti','solafliy','both') or not public.newspaper_can_read_audit_log() then raise insufficient_privilege; end if;
  insert into public.newspaper_help_updates(audience,title,message) values(edition,btrim(heading),btrim(body));
  return jsonb_build_object('published',true);
 elsif edition is null or edition not in ('ti','solafliy') then raise insufficient_privilege;
 elsif operation='read' then
  insert into public.newspaper_help_update_receipts(announcement_id,reader_id)
   select a.id,auth.uid() from public.newspaper_help_updates a where a.id=item and a.audience in (edition,'both')
   on conflict (reader_id,announcement_id) do nothing;
 elsif operation is distinct from 'inbox' then raise insufficient_privilege;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'message',a.message,'created',a.created_at,'seen',r.announcement_id is not null) order by a.created_at desc)
  from (select * from public.newspaper_help_updates where audience in (edition,'both') order by created_at desc limit 100) a
  left join public.newspaper_help_update_receipts r on r.announcement_id=a.id and r.reader_id=auth.uid()),'[]'::jsonb);
end; $$;
revoke all on function public.newspaper_help_announcements(text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.newspaper_help_announcements(text,text,uuid,text,text) to authenticated;
