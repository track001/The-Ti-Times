-- Disposable test database only. All identities and sessions are fictional.
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
create schema auth;create schema newspaper_private;
grant usage on schema auth,newspaper_private to authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
create table auth.sessions(id uuid, user_id uuid,created_at timestamptz,not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('test.identity',true)::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
create table newspaper_private.account_reviews(account_id uuid,blocked boolean);
create table newspaper_private.account_members(email text);
create table newspaper_private.home_pair(email text);
create table newspaper_private.dining_members(email text);
create table newspaper_private.board_owners(paper text,email text);
create table newspaper_private.board_art(id uuid default gen_random_uuid(),artist uuid,paper text,note text,image_png text,thumbnail text,created_at timestamptz,state text default 'shown');
create table public.newspaper_desk(user_id uuid,payload jsonb);
create table public.newspaper_whiteboard_gallery(id uuid default gen_random_uuid(),user_id uuid,newspaper text,image_png text, thumbnail text,created_at timestamptz);
create table public.paper_feedback(id uuid default gen_random_uuid(),sender uuid,paper text,section text,category text,message text,created_at timestamptz);
create table newspaper_private.help_replies(id uuid,report uuid,message text,created_at timestamptz,read_at timestamptz);
create table newspaper_private.board_marks(k text,src text);
create table newspaper_private.sketch_notes(drawing uuid primary key,note text);
insert into auth.users(id,email,email_confirmed_at) select ('00000000-0000-4000-8000-00000000000'||n)::uuid,'u'||n||'@example.invalid',now() from generate_series(1,5)n;
insert into auth.sessions select id,id,now(),null from auth.users;
insert into newspaper_private.account_members select email from auth.users where email like 'u1%' or email like 'u2%';
insert into newspaper_private.home_pair select * from newspaper_private.account_members;
insert into newspaper_private.dining_members select * from newspaper_private.account_members;
-- Minimal pre-migration contracts. Do not copy production identities or content.
CREATE FUNCTION newspaper_private.is_account_member() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM auth.users u JOIN newspaper_private.account_members a ON a.email=u.email WHERE u.id=auth.uid())
$$;
CREATE FUNCTION newspaper_private.is_dining_member() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT newspaper_private.is_account_member()
$$;
CREATE FUNCTION newspaper_private.is_saved_dining_reader() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT newspaper_private.is_dining_member() OR EXISTS(SELECT FROM auth.users WHERE id=auth.uid() AND email='u3@example.invalid')
$$;
CREATE FUNCTION newspaper_private.can_read_audit_log() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT FROM auth.users WHERE id=auth.uid() AND email='u1@example.invalid')
$$;
CREATE FUNCTION public.paper_pair_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT newspaper_private.is_account_member() AND EXISTS(SELECT FROM auth.users u JOIN newspaper_private.home_pair p ON u.email=p.email WHERE u.id=auth.uid())
$$;
CREATE FUNCTION public.paper_competition_reader() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT newspaper_private.is_saved_dining_reader()
$$;
CREATE FUNCTION public.paper_rent_recipient() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.paper_pair_access() AND newspaper_private.can_read_audit_log()
$$;
CREATE FUNCTION public.newspaper_board(text,text,uuid,text,text,text,integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF $1='post' THEN
  INSERT INTO newspaper_private.board_art(artist,paper,note,image_png,thumbnail) VALUES(auth.uid(),$2,$4,$5,$6);
 END IF;
 RETURN '{"ok":true}'::jsonb;
END; $$;
CREATE FUNCTION public.newspaper_help_replies(text,text,uuid,text) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT '[]'::jsonb $$;
create function public.newspaper_can_read_audit_log() returns boolean language sql as $$select newspaper_private.can_read_audit_log()$$;
grant select,insert,delete,update on all tables in schema public to authenticated;
alter table public.newspaper_desk enable row level security;
create policy owner_only on public.newspaper_desk for all to authenticated using (auth.uid()=user_id and newspaper_private.is_account_member()) with check (auth.uid()=user_id and newspaper_private.is_account_member());
alter table public.paper_feedback enable row level security;
create policy sender on public.paper_feedback for insert to authenticated with check (auth.uid()=sender);
alter table public.newspaper_whiteboard_gallery enable row level security;
create policy owner_gallery on public.newspaper_whiteboard_gallery for all to authenticated using (auth.uid()=user_id and newspaper_private.is_account_member());


REVOKE ALL ON FUNCTION public.newspaper_board(text, text, uuid, text, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.newspaper_board(text, text, uuid, text, text, text, integer) TO authenticated;
REVOKE ALL ON FUNCTION public.newspaper_help_replies(text, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.newspaper_help_replies(text, text, uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.paper_competition_reader() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.paper_competition_reader() TO authenticated;
REVOKE ALL ON FUNCTION public.paper_pair_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.paper_pair_access() TO authenticated;
REVOKE ALL ON FUNCTION public.paper_rent_recipient() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.paper_rent_recipient() TO authenticated;
