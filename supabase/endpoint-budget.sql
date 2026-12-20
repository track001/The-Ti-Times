BEGIN;
CREATE TABLE newspaper_private.endpoint_budget (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 endpoint text NOT NULL CHECK(endpoint IN ('newspaper-bookmark-title','newspaper-flight-alerts','newspaper-flight-positions','newspaper-nearby-aircraft')),
 window_start timestamptz NOT NULL,
 used integer NOT NULL CHECK(used > 0),
 PRIMARY KEY(user_id,endpoint)
);
ALTER TABLE newspaper_private.endpoint_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON newspaper_private.endpoint_budget FROM PUBLIC,anon,authenticated;
CREATE FUNCTION newspaper_private.consume_endpoint_budget(p_endpoint text) RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE cap integer; allowed integer; current_window timestamptz := date_trunc('minute', clock_timestamp());
BEGIN
 IF NOT newspaper_private.is_account_member() THEN RETURN 403; END IF;
 cap := CASE p_endpoint WHEN 'newspaper-bookmark-title' THEN 60 WHEN 'newspaper-flight-alerts' THEN 12 WHEN 'newspaper-flight-positions' THEN 6 WHEN 'newspaper-nearby-aircraft' THEN 6 ELSE 0 END;
 IF cap=0 THEN RETURN 400; END IF;
 INSERT INTO newspaper_private.endpoint_budget AS budget(user_id,endpoint,window_start,used)
 VALUES ((SELECT auth.uid()),p_endpoint,current_window,1)
 ON CONFLICT(user_id,endpoint) DO UPDATE SET window_start=excluded.window_start,used=CASE WHEN budget.window_start=excluded.window_start THEN budget.used+1 ELSE 1 END
 WHERE budget.window_start<>excluded.window_start OR budget.used<cap
 RETURNING used INTO allowed;
 RETURN CASE WHEN allowed IS NULL THEN 429 ELSE 200 END;
END $$;
REVOKE ALL ON FUNCTION newspaper_private.consume_endpoint_budget(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION newspaper_private.consume_endpoint_budget(text) TO authenticated;
CREATE FUNCTION public.newspaper_endpoint_budget(p_endpoint text) RETURNS integer LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path='' AS $$ SELECT newspaper_private.consume_endpoint_budget(p_endpoint) $$;
REVOKE ALL ON FUNCTION public.newspaper_endpoint_budget(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.newspaper_endpoint_budget(text) TO authenticated;
COMMIT;
