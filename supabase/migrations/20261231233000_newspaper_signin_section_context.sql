alter table public.newspaper_signin_events add column if not exists signin_section text;
create or replace function newspaper_private.record_section(p_newspaper text,p_section text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_newspaper is null or p_newspaper not in ('ti','solafliy') then return; end if;
 perform newspaper_private.record_signin(p_newspaper);
 if p_section = any(array['Feed','Church','Current Events','Flight Tracker','Weather','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation','Climbing','Learning','Daily Games','Wellbeing','Finance','Restaurants of the Week','Entertainment','Streaming','Whiteboard','Piano','Art Gallery','Career','Systems Engineering','Technical Overview','Overview','Digital Signal Processing','Electrical Engineering','Quantitative Finance','Chess','Speedcubing','Competition Climbing','Gaming','The Garage','Career Opportunities','The Human Element','Ti’s Café','My Desk','Other section','Saved','Personal workspace','MRT-C','ENGR 3040']) then
 update public.newspaper_signin_events e set signin_section=p_section
 where e.account_id=auth.uid() and e.session_id::text=auth.jwt()->>'session_id' and e.newspaper=p_newspaper and e.signin_section is null and e.signed_in_at>now()-interval '10 minutes' and exists(select 1 from auth.sessions s where s.id=e.session_id and s.user_id=auth.uid());
 end if;
end $$;
create or replace function public.newspaper_record_signin_section(p_newspaper text,p_section text) returns void language sql security invoker set search_path='' as $$select newspaper_private.record_section(p_newspaper,p_section)$$;
create or replace function public.newspaper_read_audit_log_sections() returns table(event_id uuid,account_email text,newspaper text,signed_in_at timestamptz,ip_address text,auth_updated_at timestamptz,session_record_present boolean,signin_section text) language sql stable security invoker set search_path='' as $$select a.*,e.signin_section from public.newspaper_read_audit_log() a left join public.newspaper_signin_events e on e.session_id=a.event_id order by a.signed_in_at desc,a.event_id$$;
revoke all on function newspaper_private.record_section(text,text),public.newspaper_record_signin_section(text,text),public.newspaper_read_audit_log_sections() from public,anon;
grant execute on function newspaper_private.record_section(text,text),public.newspaper_record_signin_section(text,text),public.newspaper_read_audit_log_sections() to authenticated;