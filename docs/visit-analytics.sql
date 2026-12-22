-- Applied shared Supabase migration; do not execute again.
create table newspaper_private.visit_daily (
day date not null, paper text not null check(paper in ('ti','solafliy')), metric text not null check(metric in ('visit','return','tab')), topic text not null default '', total bigint not null default 0 check(total between 0 and 1000000), primary key(day,paper,metric,topic));
alter table newspaper_private.visit_daily enable row level security;
revoke all on newspaper_private.visit_daily from public,anon,authenticated;
create function newspaper_private.record_visit_metric(p_paper text,p_topic text,p_visit boolean,p_return boolean) returns void language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'America/Denver')::date;
begin
 if p_paper is null or p_topic is null or p_visit is null or p_return is null or (p_return and not p_visit) or not (
 (p_paper='ti' and p_topic=any(array['Feed','Church','Current Events','Flight Tracker','Weather','Cyber & Tech','AI & Emerging Technology','DoD · Space & Cyber','Space & Aviation','Climbing','Learning','Daily Games','Wellbeing','Finance','Restaurants of the Week','Entertainment','Streaming','Whiteboard','Piano','Art Gallery','Career','Systems Engineering','Technical Overview'])) or
 (p_paper='solafliy' and p_topic=any(array['Overview','Current Events','Digital Signal Processing','Electrical Engineering','Quantitative Finance','AI & Emerging Technology','Chess','Speedcubing','Daily Games','Whiteboard','Competition Climbing','Gaming','Streaming','Learning','The Garage','Career Opportunities','The Human Element','Restaurants of the Week','Weather','Flight Tracker','Technical Overview']))
 ) then raise exception 'Invalid analytics metric'; end if;
 insert into newspaper_private.visit_daily(day,paper,metric,topic,total) values(d,p_paper,'tab',p_topic,1) on conflict(day,paper,metric,topic) do update set total=least(1000000,visit_daily.total+1);
 if p_visit then insert into newspaper_private.visit_daily(day,paper,metric,topic,total) values(d,p_paper,'visit','',1) on conflict(day,paper,metric,topic) do update set total=least(1000000,visit_daily.total+1); end if;
 if p_return then insert into newspaper_private.visit_daily(day,paper,metric,topic,total) values(d,p_paper,'return','',1) on conflict(day,paper,metric,topic) do update set total=least(1000000,visit_daily.total+1); end if;
end $$;
revoke all on function newspaper_private.record_visit_metric(text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function newspaper_private.record_visit_metric(text,text,boolean,boolean) to anon;
create function public.newspaper_record_visit(p_paper text,p_topic text,p_visit boolean,p_return boolean) returns void language sql set search_path='' as $$ select newspaper_private.record_visit_metric(p_paper,p_topic,p_visit,p_return) $$;
revoke all on function public.newspaper_record_visit(text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.newspaper_record_visit(text,text,boolean,boolean) to anon;
grant usage on schema newspaper_private to anon;
create function newspaper_private.read_visit_metrics(p_days integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d date := (now() at time zone 'America/Denver')::date;
begin
 if not newspaper_private.can_read_audit_log() then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_days is null or p_days not in (7,30,90) then raise exception 'Invalid range'; end if;
 return coalesce((select jsonb_agg(to_jsonb(r) order by r.day,r.paper,r.metric,r.topic) from newspaper_private.visit_daily r where r.day between d-p_days+1 and d),'[]'::jsonb);
end $$;
revoke all on function newspaper_private.read_visit_metrics(integer) from public,anon,authenticated;
grant execute on function newspaper_private.read_visit_metrics(integer) to authenticated;
create function public.newspaper_read_visit_metrics(p_days integer) returns jsonb language sql stable set search_path='' as $$ select newspaper_private.read_visit_metrics(p_days) $$;
revoke all on function public.newspaper_read_visit_metrics(integer) from public,anon,authenticated;
grant execute on function public.newspaper_read_visit_metrics(integer) to authenticated;
notify pgrst,'reload schema';