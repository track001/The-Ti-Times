-- Applied to the shared project once. Safe to re-run.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.newspaper_desk FROM PUBLIC, anon, authenticated;
