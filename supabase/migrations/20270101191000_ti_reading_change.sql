create function public.ti_reading_change(story text, link text, choice text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare history jsonb; previous text; who uuid:=auth.uid();
begin
 if who is null or story is null or link is null or choice is null or choice not in ('read','dismissed','')
 or length(story)>8192 or length(link)>8192 or link !~ '^https?://' or (story<>link and story not like 'headline:%')
 then raise exception 'Invalid reading change'; end if;
 insert into public.newspaper_desk(user_id,newspaper,item_key,payload,updated_at)
 values(who,'ti','ti-reading-progress-v1','{"value":"{}"}',now()) on conflict(user_id,newspaper,item_key) do nothing;
 select (payload->>'value')::jsonb into strict history from public.newspaper_desk
 where user_id=who and newspaper='ti' and item_key='ti-reading-progress-v1' for update;
 if jsonb_typeof(history) is distinct from 'object' then raise exception 'Unexpected history format';end if;
 previous:=history->>('~'||link);
 history:=history-link-story-('~'||link);
 if previous like 'headline:%' then history:=history-previous;end if;
 if choice<>'' then
  history:=history||jsonb_build_object(story,choice);
  if story<>link then history:=history||jsonb_build_object('~'||link,story);end if;
 end if;
 select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) into history from jsonb_each_text(history) as h(k,v)
 where left(k,1)<>'~' or history ? v;
 update public.newspaper_desk set payload=jsonb_build_object('value',history::text),updated_at=now()
 where user_id=who and newspaper='ti' and item_key='ti-reading-progress-v1';
 if not found then raise exception 'Reading change not saved'; end if;
 return history;
end$$;
revoke all on function public.ti_reading_change(text,text,text) from public,anon;
grant execute on function public.ti_reading_change(text,text,text) to authenticated;