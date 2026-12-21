-- Both newspapers share this migration; apply once to their common project.
-- Resolve the existing Ti owner and the other explicitly approved account
-- without publishing email addresses or hardcoding generated auth IDs.
DO $$
DECLARE ti_owner text; sol_owner text;
BEGIN
  SELECT email INTO STRICT ti_owner FROM newspaper_private.music_editors WHERE newspaper='ti';
  SELECT email INTO STRICT sol_owner FROM newspaper_private.account_members WHERE email<>ti_owner;
  IF NOT EXISTS (SELECT 1 FROM newspaper_private.account_members WHERE email=ti_owner)
    OR NOT EXISTS (SELECT 1 FROM newspaper_private.dining_members WHERE email=sol_owner)
    OR (SELECT count(*) FROM newspaper_private.account_members)<>2
  THEN RAISE EXCEPTION 'Account ownership requires administrator review'; END IF;
  DELETE FROM newspaper_private.music_editors WHERE newspaper='solafliy' AND email<>sol_owner;
  INSERT INTO newspaper_private.music_editors(newspaper,email) VALUES('solafliy',sol_owner)
    ON CONFLICT DO NOTHING;
END $$;

-- Restrictive policies mean a later permissive policy cannot silently widen ownership.
CREATE POLICY newspaper_desk_owner_boundary ON public.newspaper_desk
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id);
CREATE POLICY newspaper_gallery_owner_boundary ON public.newspaper_whiteboard_gallery
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id);
CREATE POLICY newspaper_music_owner_boundary ON public.newspaper_listening
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (newspaper_private.can_edit_music(newspaper))
  WITH CHECK (newspaper_private.can_edit_music(newspaper));

-- Invitations must match the current verified account record, not a stale JWT email.
CREATE FUNCTION newspaper_private.is_invitation_recipient(p_email text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT newspaper_private.is_account_member() AND EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id=(SELECT auth.uid())
      AND u.email_confirmed_at IS NOT NULL AND lower(u.email)=p_email
      AND NOT coalesce(u.is_anonymous,false)
  )
$$;
REVOKE ALL ON FUNCTION newspaper_private.is_invitation_recipient(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION newspaper_private.is_invitation_recipient(text) TO authenticated;
ALTER POLICY invitation_recipient_read ON public.solafliy_private_invitation
  USING (newspaper_private.is_invitation_recipient(recipient_email));
CREATE POLICY invitation_recipient_boundary ON public.solafliy_private_invitation
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (newspaper_private.is_invitation_recipient(recipient_email));

-- No change to the intentionally shared dining wishlist or public music SELECT.
