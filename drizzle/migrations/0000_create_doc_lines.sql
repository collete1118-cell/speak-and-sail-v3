CREATE TABLE public.doc_lines (
  doc_id text NOT NULL,
  line_hash text NOT NULL,
  line text NOT NULL,
  sentence jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (doc_id, line_hash)
);

GRANT SELECT ON public.doc_lines TO anon, authenticated;
GRANT ALL ON public.doc_lines TO service_role;

ALTER TABLE public.doc_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read game sentences" ON public.doc_lines
  FOR SELECT TO anon, authenticated USING (true);