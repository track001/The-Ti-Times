alter table public.newspaper_listening add column track_video_matches jsonb not null default '{}'::jsonb;
alter table public.newspaper_listening add constraint listening_video_matches_valid check (jsonb_typeof(track_video_matches)='object' and octet_length(track_video_matches::text)<=250);
grant update (track_video_matches) on public.newspaper_listening to authenticated;
create function public.newspaper_music_save_playback(p_newspaper text,p_keys text[],p_labels text[],p_artists text[],p_notes text[],p_video_ids text[],p_expected_version integer)
returns public.newspaper_listening language plpgsql security invoker set search_path='' as $fn$
declare result public.newspaper_listening; matches jsonb;
begin
 if not newspaper_private.can_edit_music(p_newspaper) then raise exception 'Not an approved music editor' using errcode='42501';end if;
 if p_video_ids is null or cardinality(p_video_ids)<>cardinality(p_keys) or cardinality(p_video_ids)>3 or coalesce(array_ndims(p_video_ids),1)<>1 or coalesce(array_lower(p_video_ids,1),1)<>1 or array_position(p_video_ids,null::text) is not null or exists(select 1 from unnest(p_video_ids) v where v<>'' and v!~'^[A-Za-z0-9_-]{11}$') then raise exception 'Invalid video matches' using errcode='22023';end if;
 select coalesce(jsonb_object_agg(k,p_video_ids[n]),'{}'::jsonb) into matches from unnest(p_keys) with ordinality as u(k,n) where k like 'spotify:%' and p_video_ids[n]<>'';
 update public.newspaper_listening set track_keys=p_keys,track_labels=p_labels,track_artists=p_artists,track_notes=p_notes,track_video_matches=matches where newspaper=p_newspaper and version=p_expected_version returning * into result;
 if not found then raise exception 'Music picks changed; reload first' using errcode='40001';end if;
 return result;
end;
$fn$;
revoke all on function public.newspaper_music_save_playback(text,text[],text[],text[],text[],text[],integer) from public,anon;
grant execute on function public.newspaper_music_save_playback(text,text[],text[],text[],text[],text[],integer) to authenticated;