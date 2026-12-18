-- Applied once to the shared Supabase project; migration record, not an automatic deployment.
ALTER TABLE public.newspaper_desk
  ADD CONSTRAINT newspaper_desk_key_scope_check CHECK (
    char_length(item_key) BETWEEN 1 AND 128
    AND ((newspaper = 'ti' AND item_key LIKE 'ti-%') OR
         (newspaper = 'solafliy' AND item_key LIKE 'solafliy:%'))
  ),
  ADD CONSTRAINT newspaper_desk_payload_format_check CHECK (
    jsonb_typeof(payload) IS NOT DISTINCT FROM 'object'
    AND jsonb_typeof(payload->'value') IS NOT DISTINCT FROM 'string'
    AND octet_length(payload::text) <= 2097152
  );
