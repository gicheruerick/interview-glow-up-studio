CREATE TABLE public.interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  job_role text NOT NULL,
  focus text NOT NULL DEFAULT 'mixed',
  level text NOT NULL DEFAULT 'mid',
  question_count integer NOT NULL DEFAULT 5,
  answer_mode text NOT NULL DEFAULT 'type',
  interviewer text NOT NULL DEFAULT 'female',
  transcript jsonb NOT NULL DEFAULT '[]'::jsonb,
  feedback jsonb,
  overall_score integer,
  verdict text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX interviews_user_created_idx ON public.interviews (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.interviews TO authenticated;
GRANT ALL ON public.interviews TO service_role;

ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "People read their own interviews" ON public.interviews
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "People save their own interviews" ON public.interviews
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "People update their own interviews" ON public.interviews
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "People delete their own interviews" ON public.interviews
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));