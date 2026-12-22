SET LOCAL lock_timeout = '4s';
CREATE FUNCTION newspaper_private.reader_session_ok() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(auth.jwt()->'app_metadata'->>'provider'='google',false)
 AND coalesce(auth.jwt()->>'is_anonymous','false')='false'
 AND EXISTS (
   SELECT FROM auth.sessions s JOIN auth.users u ON u.id=s.user_id
   WHERE u.id=auth.uid() AND s.id::text=auth.jwt()->>'session_id'
   AND u.email_confirmed_at IS NOT NULL AND NOT coalesce(u.is_anonymous,false)
   AND (u.banned_until IS NULL OR u.banned_until<=now())
   AND s.created_at>now()-interval '12 hours' AND (s.not_after IS NULL OR s.not_after>now())
   AND NOT EXISTS (SELECT FROM newspaper_private.account_reviews r WHERE r.account_id=u.id AND r.blocked)
 )
$$;
REVOKE ALL ON FUNCTION newspaper_private.reader_session_ok() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION newspaper_private.reader_session_ok() TO authenticated,service_role;

-- Keep existing policy dependencies and the original membership checks.
DO $guard$
DECLARE r record; n int:=0;
BEGIN
 FOR r IN SELECT p.oid,p.proname,p.prosrc FROM pg_proc p
   WHERE p.pronamespace='newspaper_private'::regnamespace AND p.pronargs=0
   AND p.proname IN ('is_account_member','can_read_audit_log','is_saved_dining_reader','is_dining_member')
 LOOP
   IF r.prosrc !~* '^\s*select\s' THEN RAISE EXCEPTION 'Unexpected membership function'; END IF;
   EXECUTE format('CREATE OR REPLACE FUNCTION newspaper_private.%I() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='''' AS %L',
     r.proname,'SELECT newspaper_private.reader_session_ok() AND ('||rtrim(btrim(r.prosrc,E' \n\t\r'),';')||')');
   n:=n+1;
 END LOOP;
 IF n<>4 THEN RAISE EXCEPTION 'Missing gate'; END IF;
END $guard$;

-- Preserve existing signatures and argument defaults. Public callers execute only invoker wrappers.
ALTER FUNCTION public.newspaper_board(text, text, uuid, text, text, text, integer) SET SCHEMA newspaper_private;
CREATE FUNCTION public.newspaper_board(action text, paper_id text, entry uuid DEFAULT NULL::uuid, words text DEFAULT ''::text, picture text DEFAULT NULL::text, thumb text DEFAULT NULL::text, page_start integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NOT newspaper_private.reader_session_ok() THEN RAISE insufficient_privilege USING MESSAGE='Please sign in again.'; END IF;
 RETURN newspaper_private.newspaper_board($1,$2,$3,$4,$5,$6,$7);
END;
$$;
REVOKE ALL ON FUNCTION public.newspaper_board(text, text, uuid, text, text, text, integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.newspaper_board(text, text, uuid, text, text, text, integer) TO authenticated,service_role;
ALTER FUNCTION public.newspaper_help_replies(text, text, uuid, text) SET SCHEMA newspaper_private;
CREATE FUNCTION public.newspaper_help_replies(operation text, edition text, item uuid DEFAULT NULL::uuid, reply text DEFAULT NULL::text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NOT newspaper_private.reader_session_ok() THEN RAISE insufficient_privilege USING MESSAGE='Please sign in again.'; END IF;
 RETURN newspaper_private.newspaper_help_replies($1,$2,$3,$4);
END;
$$;
REVOKE ALL ON FUNCTION public.newspaper_help_replies(text, text, uuid, text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.newspaper_help_replies(text, text, uuid, text) TO authenticated,service_role;
ALTER FUNCTION public.paper_competition_reader() SET SCHEMA newspaper_private;
CREATE FUNCTION public.paper_competition_reader() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT CASE WHEN newspaper_private.reader_session_ok() THEN newspaper_private.paper_competition_reader() ELSE false END
$$;
REVOKE ALL ON FUNCTION public.paper_competition_reader() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.paper_competition_reader() TO authenticated,service_role;
ALTER FUNCTION public.paper_pair_access() SET SCHEMA newspaper_private;
CREATE FUNCTION public.paper_pair_access() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT CASE WHEN newspaper_private.reader_session_ok() THEN newspaper_private.paper_pair_access() ELSE false END
$$;
REVOKE ALL ON FUNCTION public.paper_pair_access() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.paper_pair_access() TO authenticated,service_role;
ALTER FUNCTION public.paper_rent_recipient() SET SCHEMA newspaper_private;
CREATE FUNCTION public.paper_rent_recipient() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT CASE WHEN newspaper_private.reader_session_ok() THEN newspaper_private.paper_rent_recipient() ELSE false END
$$;
REVOKE ALL ON FUNCTION public.paper_rent_recipient() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.paper_rent_recipient() TO authenticated,service_role;
-- An extra restriction never substitutes for existing owner or pair checks.
DO $guard$
DECLARE t text;
BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND rowsecurity
 AND tablename NOT IN ('newspaper_listening','newspaper_stream_watch_public','newspaper_jobwatch_devices')
 LOOP
   EXECUTE format('CREATE POLICY newspaper_active_reader ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT newspaper_private.reader_session_ok())) WITH CHECK ((SELECT newspaper_private.reader_session_ok()))',t);
 END LOOP;
END $guard$;

CREATE TABLE newspaper_private.reader_limits(
 account_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 lane text NOT NULL, times timestamptz[] NOT NULL DEFAULT '{}',
 PRIMARY KEY(account_id,lane)
);
ALTER TABLE newspaper_private.reader_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON newspaper_private.reader_limits FROM public,anon,authenticated;
CREATE POLICY counters_internal ON newspaper_private.reader_limits FOR ALL TO postgres USING(true) WITH CHECK(true);
CREATE FUNCTION newspaper_private.check_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; lane_name text:=TG_TABLE_NAME; moments timestamptz[];
 ts timestamptz:=clock_timestamp(); short_cap int; daily_cap int; recent int;
BEGIN
 IF TG_TABLE_NAME='paper_feedback' THEN actor:=NEW.sender;short_cap:=5;daily_cap:=20;
 ELSIF TG_TABLE_NAME='board_art' THEN actor:=NEW.artist;short_cap:=10;daily_cap:=40;
 ELSE actor:=NEW.user_id;short_cap:=20;daily_cap:=80; END IF;
 IF actor IS NULL OR actor IS DISTINCT FROM auth.uid() OR NOT newspaper_private.reader_session_ok() THEN
   RAISE insufficient_privilege USING MESSAGE='Please sign in again.';
 END IF;
 NEW.created_at:=ts;
 INSERT INTO newspaper_private.reader_limits(account_id,lane,times) VALUES(actor,lane_name,ARRAY[ts])
 ON CONFLICT(account_id,lane) DO UPDATE SET times=ARRAY(
   SELECT stamp FROM unnest(newspaper_private.reader_limits.times) stamp WHERE stamp>ts-interval '24 hours'
 )||ARRAY[ts] RETURNING times INTO moments;
 SELECT count(*) INTO recent FROM unnest(moments) v WHERE v>ts-interval '10 minutes';
 IF recent>short_cap OR cardinality(moments)>daily_cap THEN
   RAISE EXCEPTION USING ERRCODE='PT429', MESSAGE='Submission limit reached. Try again later.';
 END IF;
 IF TG_TABLE_NAME='paper_feedback' THEN
   IF EXISTS(SELECT FROM public.paper_feedback f WHERE f.sender=actor AND f.paper=NEW.paper AND f.category=NEW.category
     AND f.created_at>ts-interval '10 minutes' AND lower(btrim(f.message))=lower(btrim(NEW.message))) THEN
     RAISE EXCEPTION USING ERRCODE='PT429',MESSAGE='This feedback was already submitted.';
   END IF;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION newspaper_private.check_submission() FROM public,anon,authenticated;
CREATE TRIGGER feedback_submit_guard BEFORE INSERT ON public.paper_feedback FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_submission();
CREATE TRIGGER public_art_submit_guard BEFORE INSERT ON newspaper_private.board_art FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_submission();
CREATE TRIGGER gallery_submit_guard BEFORE INSERT ON public.newspaper_whiteboard_gallery FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_submission();

CREATE FUNCTION newspaper_private.check_reader_space() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; bytes bigint; cap bigint; entries bigint;
BEGIN
 IF TG_TABLE_NAME='board_art' THEN actor:=NEW.artist; ELSE actor:=NEW.user_id; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME||actor::text,0));
 IF TG_TABLE_NAME='newspaper_desk' THEN
   cap:=16777216;
   SELECT sum(octet_length(payload::text)),count(*) INTO bytes,entries FROM public.newspaper_desk WHERE user_id=actor;
 ELSIF TG_TABLE_NAME='board_art' THEN
   cap:=25165824;
   SELECT sum(octet_length(image_png)+octet_length(thumbnail)),count(*) INTO bytes,entries FROM newspaper_private.board_art WHERE artist=actor;
 ELSE
   cap:=33554432;
   SELECT sum(octet_length(image_png)+octet_length(thumbnail)),count(*) INTO bytes,entries FROM public.newspaper_whiteboard_gallery WHERE user_id=actor;
 END IF;
 IF bytes>cap OR entries>1000 THEN
   RAISE EXCEPTION USING ERRCODE='PT413',MESSAGE='Account storage limit reached. Remove older items before saving.';
 END IF;
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION newspaper_private.check_reader_space() FROM public,anon,authenticated;
CREATE TRIGGER desk_space_guard AFTER INSERT OR UPDATE OF payload ON public.newspaper_desk FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_reader_space();
CREATE TRIGGER public_art_space_guard AFTER INSERT ON newspaper_private.board_art FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_reader_space();
CREATE TRIGGER gallery_space_guard AFTER INSERT ON public.newspaper_whiteboard_gallery FOR EACH ROW EXECUTE FUNCTION newspaper_private.check_reader_space();
NOTIFY pgrst,'reload schema';
DO $verify$
BEGIN
 IF (SELECT count(*) FROM pg_proc WHERE pronamespace='public'::regnamespace
   AND proname IN ('paper_pair_access','paper_competition_reader','paper_rent_recipient','newspaper_board','newspaper_help_replies')
   AND NOT prosecdef AND has_function_privilege('authenticated',oid,'EXECUTE') AND NOT has_function_privilege('anon',oid,'EXECUTE'))<>5
 THEN RAISE EXCEPTION 'Unexpected public privileges'; END IF;
 IF EXISTS (SELECT FROM pg_proc WHERE pronamespace='newspaper_private'::regnamespace
   AND proname IN ('paper_pair_access','paper_competition_reader','paper_rent_recipient','newspaper_board','newspaper_help_replies')
   AND (has_function_privilege('anon',oid,'EXECUTE') OR NOT has_function_privilege('authenticated',oid,'EXECUTE')))
 THEN RAISE EXCEPTION 'Unexpected private privileges'; END IF;
 IF auth.uid() IS NULL AND newspaper_private.reader_session_ok() THEN RAISE EXCEPTION 'Unauthenticated session accepted'; END IF;
END $verify$;