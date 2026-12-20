BEGIN;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('ti-toolbelt-pdfs','ti-toolbelt-pdfs',false,5242880,ARRAY['application/pdf']);
CREATE POLICY "ti toolbelt own pdf read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='ti-toolbelt-pdfs' AND (SELECT public.newspaper_account_access()) AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
-- Capacity is evaluated by a private, owner-scoped helper to avoid recursive
-- row-level policies on storage.objects. It returns only a boolean.
CREATE FUNCTION newspaper_private.toolbelt_pdf_capacity() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT (SELECT auth.uid()) IS NOT NULL AND newspaper_private.is_account_member()
 AND (SELECT count(*) FROM storage.objects o WHERE o.bucket_id='ti-toolbelt-pdfs' AND (storage.foldername(o.name))[1]=(SELECT auth.uid())::text)<10
$$;
REVOKE ALL ON FUNCTION newspaper_private.toolbelt_pdf_capacity() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION newspaper_private.toolbelt_pdf_capacity() TO authenticated;
CREATE POLICY "ti toolbelt own pdf create" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='ti-toolbelt-pdfs' AND (SELECT public.newspaper_account_access()) AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND array_length(storage.foldername(name),1)=1 AND lower(storage.extension(name))='pdf' AND (SELECT newspaper_private.toolbelt_pdf_capacity()));
CREATE POLICY "ti toolbelt own pdf remove" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='ti-toolbelt-pdfs' AND (SELECT public.newspaper_account_access()) AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
COMMIT;
