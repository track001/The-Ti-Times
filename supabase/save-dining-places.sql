create or replace function public.save_dining_places(p_key text, p_original jsonb, p_places jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_key not in ('local','out') or jsonb_typeof(p_places) is distinct from 'array' then return false; end if;
  update public.newspaper_saved_dining_lists set places=p_places
    where list_key=p_key and places=p_original;
  return found;
end;
$$;
revoke all on function public.save_dining_places(text,jsonb,jsonb) from public, anon;
grant execute on function public.save_dining_places(text,jsonb,jsonb) to authenticated;
notify pgrst, 'reload schema';
