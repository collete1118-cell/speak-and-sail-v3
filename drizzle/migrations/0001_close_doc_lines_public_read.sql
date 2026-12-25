DROP POLICY IF EXISTS "Anyone can read game sentences" ON public.doc_lines;
REVOKE ALL ON public.doc_lines FROM anon, authenticated;