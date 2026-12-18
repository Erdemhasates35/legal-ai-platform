-- Legal AI Platform runtime schema.
-- Applied to Supabase project qxfvpcjvoiantjrkorsa as migration 20261217062204.
-- Additive only: existing profiles, files, and backup rows are preserved.

CREATE TABLE IF NOT EXISTS public.approval_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  old_value text,
  new_value text,
  performed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_type text NOT NULL DEFAULT 'other',
  decision_number text NOT NULL,
  decision_date date,
  full_text text,
  source_file_path text,
  source_id uuid REFERENCES public.user_files(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.precedents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  citation_type text NOT NULL DEFAULT 'atif',
  weight numeric(8,4) NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT precedents_no_self_edge CHECK (source_id <> target_id),
  CONSTRAINT precedents_unique_edge UNIQUE (source_id,target_id,citation_type)
);

CREATE TABLE IF NOT EXISTS public.deontic_rules (
  id text PRIMARY KEY,
  statute_code text NOT NULL,
  formal_expression text NOT NULL,
  natural_language_tr text NOT NULL,
  natural_language_en text NOT NULL,
  source_article text,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.proceedings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  proceeding_type text NOT NULL DEFAULT 'other',
  description text NOT NULL DEFAULT '',
  legal_question text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.proceeding_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'other',
  represented_party text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.case_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  fact_status text NOT NULL DEFAULT 'ASSERTED',
  source_kind text NOT NULL DEFAULT 'user_narrative',
  source_id uuid REFERENCES public.user_files(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  question text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  speaker_name text NOT NULL DEFAULT '',
  statement_text text NOT NULL,
  fact_status text NOT NULL DEFAULT 'ASSERTED',
  source_kind text NOT NULL DEFAULT 'user_narrative',
  source_id uuid REFERENCES public.user_files(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  side text NOT NULL DEFAULT 'other',
  claim_text text NOT NULL,
  fact_status text NOT NULL DEFAULT 'ASSERTED',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.defences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  side text NOT NULL DEFAULT 'other',
  defence_text text NOT NULL,
  fact_status text NOT NULL DEFAULT 'ASSERTED',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  requested_by text NOT NULL DEFAULT '',
  request_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.evidence_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  title text NOT NULL,
  evidence_type text NOT NULL DEFAULT 'user_declared',
  fact_status text NOT NULL DEFAULT 'UNKNOWN',
  source_kind text NOT NULL DEFAULT 'user_input',
  source_id uuid REFERENCES public.user_files(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  rule_key text,
  rule_text text NOT NULL,
  source_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.precedent_refs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.cases(id) ON DELETE SET NULL,
  source_id text,
  reference_text text NOT NULL DEFAULT '',
  citation_type text NOT NULL DEFAULT 'atif',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.simulation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  mode text NOT NULL DEFAULT 'adversarial',
  status text NOT NULL DEFAULT 'draft',
  scenario_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.simulation_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.simulation_sessions(id) ON DELETE CASCADE,
  role_key text NOT NULL,
  display_name text NOT NULL,
  mandate text NOT NULL DEFAULT '',
  methodology text NOT NULL DEFAULT '',
  source_scope text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT simulation_agents_unique_role UNIQUE(session_id,role_key)
);

CREATE TABLE IF NOT EXISTS public.simulation_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.simulation_sessions(id) ON DELETE CASCADE,
  agent_id uuid NOT NULL REFERENCES public.simulation_agents(id) ON DELETE CASCADE,
  turn_index integer NOT NULL,
  stage text NOT NULL,
  position text NOT NULL,
  cited_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  fact_assessment jsonb NOT NULL DEFAULT '[]'::jsonb,
  contradiction_flags jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT simulation_turns_unique_index UNIQUE(session_id,turn_index)
);

CREATE TABLE IF NOT EXISTS public.simulation_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.simulation_sessions(id) ON DELETE CASCADE,
  decision_type text NOT NULL,
  outcome text NOT NULL,
  reasoning text NOT NULL DEFAULT '',
  unresolved_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_final boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE IF NOT EXISTS private.admin_allowlist (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.admin_allowlist ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.admin_allowlist FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM private.admin_allowlist a
    JOIN public.profiles p ON p.id = a.user_id
    WHERE a.user_id = auth.uid() AND a.enabled = true
      AND lower(a.email) = lower(p.email)
      AND p.role = 'admin' AND p.is_approved = true
  )
$function$;

CREATE OR REPLACE FUNCTION private.is_approved_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT private.is_admin()
$function$;

CREATE OR REPLACE FUNCTION private.can_access_proceeding(p_proceeding_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT private.is_approved_user() AND EXISTS (
    SELECT 1 FROM public.proceedings p
    WHERE p.id = p_proceeding_id
      AND (p.created_by = auth.uid() OR private.is_admin())
  )
$function$;

CREATE OR REPLACE FUNCTION private.can_access_session(p_session_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT private.is_approved_user() AND EXISTS (
    SELECT 1 FROM public.simulation_sessions s
    WHERE s.id = p_session_id
      AND (s.created_by = auth.uid() OR private.is_admin())
  )
$function$;

GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE USAGE ON SCHEMA private FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_approved_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_access_proceeding(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_access_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_approved_user() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_access_proceeding(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_access_session(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
BEGIN
  INSERT INTO public.profiles(id,email,full_name,avatar_url)
  VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO postgres;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.precedents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deontic_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proceedings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proceeding_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.defences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.precedent_refs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_decisions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.cases, public.precedents, public.deontic_rules, public.proceedings,
  public.proceeding_participants, public.case_events, public.legal_questions,
  public.statements, public.claims, public.defences, public.requests,
  public.evidence_items, public.legal_rules, public.precedent_refs,
  public.simulation_sessions, public.simulation_agents, public.simulation_turns,
  public.simulation_decisions
TO authenticated;

REVOKE ALL ON TABLE public.approval_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles_legacy_backup FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM anon, authenticated;
REVOKE UPDATE (id,email,full_name,avatar_url,role,tier,is_approved,approved_at,approved_by,monthly_fee,created_at)
  ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name,avatar_url) ON TABLE public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = id AND (SELECT private.is_approved_user()))
WITH CHECK ((SELECT auth.uid()) = id AND (SELECT private.is_approved_user()));

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = id AND (SELECT private.is_approved_user()));

DROP POLICY IF EXISTS "Users manage own files" ON public.user_files;
CREATE POLICY "Users manage own files" ON public.user_files FOR ALL TO authenticated
USING (((SELECT auth.uid()) = user_id) OR (SELECT private.is_admin()))
WITH CHECK (((SELECT auth.uid()) = user_id) OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Approved users read cases" ON public.cases;
CREATE POLICY "Approved users read cases" ON public.cases FOR SELECT TO authenticated
USING ((SELECT private.is_approved_user()));
DROP POLICY IF EXISTS "Admins manage cases" ON public.cases;
CREATE POLICY "Admins manage cases" ON public.cases FOR ALL TO authenticated
USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Approved users read precedents" ON public.precedents;
CREATE POLICY "Approved users read precedents" ON public.precedents FOR SELECT TO authenticated
USING ((SELECT private.is_approved_user()));
DROP POLICY IF EXISTS "Admins manage precedents" ON public.precedents;
CREATE POLICY "Admins manage precedents" ON public.precedents FOR ALL TO authenticated
USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Approved users read deontic rules" ON public.deontic_rules;
CREATE POLICY "Approved users read deontic rules" ON public.deontic_rules FOR SELECT TO authenticated
USING ((SELECT private.is_approved_user()));
DROP POLICY IF EXISTS "Admins manage deontic rules" ON public.deontic_rules;
CREATE POLICY "Admins manage deontic rules" ON public.deontic_rules FOR ALL TO authenticated
USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Owners manage proceedings" ON public.proceedings;
CREATE POLICY "Owners manage proceedings" ON public.proceedings FOR ALL TO authenticated
USING ((SELECT private.is_admin()) OR (created_by = (SELECT auth.uid()) AND (SELECT private.is_approved_user())))
WITH CHECK ((SELECT private.is_admin()) OR (created_by = (SELECT auth.uid()) AND (SELECT private.is_approved_user())));

DO $policies$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'proceeding_participants','case_events','legal_questions','statements',
    'claims','defences','requests','evidence_items','legal_rules','precedent_refs'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Owners manage '||t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING ((SELECT private.can_access_proceeding(proceeding_id))) WITH CHECK ((SELECT private.can_access_proceeding(proceeding_id)))',
      'Owners manage '||t, t
    );
  END LOOP;
END
$policies$;

DROP POLICY IF EXISTS "Owners manage simulation sessions" ON public.simulation_sessions;
CREATE POLICY "Owners manage simulation sessions" ON public.simulation_sessions FOR ALL TO authenticated
USING ((SELECT private.is_admin()) OR (created_by = (SELECT auth.uid()) AND (SELECT private.is_approved_user())))
WITH CHECK ((SELECT private.is_admin()) OR (created_by = (SELECT auth.uid()) AND (SELECT private.is_approved_user())));

DO $policies$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['simulation_agents','simulation_turns'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Owners manage '||t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING ((SELECT private.can_access_session(session_id))) WITH CHECK ((SELECT private.can_access_session(session_id)))',
      'Owners manage '||t, t
    );
  END LOOP;
END
$policies$;

DROP POLICY IF EXISTS "Owners manage simulation decisions" ON public.simulation_decisions;
CREATE POLICY "Owners manage simulation decisions" ON public.simulation_decisions FOR ALL TO authenticated
USING ((SELECT private.can_access_session(session_id)))
WITH CHECK ((SELECT private.can_access_session(session_id)));

CREATE INDEX IF NOT EXISTS cases_court_decision_idx ON public.cases(court_type,decision_number);
CREATE INDEX IF NOT EXISTS precedents_source_idx ON public.precedents(source_id);
CREATE INDEX IF NOT EXISTS precedents_target_idx ON public.precedents(target_id);
CREATE INDEX IF NOT EXISTS proceedings_created_by_idx ON public.proceedings(created_by,created_at DESC);
CREATE INDEX IF NOT EXISTS proceeding_participants_proceeding_idx ON public.proceeding_participants(proceeding_id);
CREATE INDEX IF NOT EXISTS case_events_proceeding_idx ON public.case_events(proceeding_id);
CREATE INDEX IF NOT EXISTS legal_questions_proceeding_idx ON public.legal_questions(proceeding_id);
CREATE INDEX IF NOT EXISTS statements_proceeding_idx ON public.statements(proceeding_id);
CREATE INDEX IF NOT EXISTS claims_proceeding_idx ON public.claims(proceeding_id);
CREATE INDEX IF NOT EXISTS defences_proceeding_idx ON public.defences(proceeding_id);
CREATE INDEX IF NOT EXISTS requests_proceeding_idx ON public.requests(proceeding_id);
CREATE INDEX IF NOT EXISTS evidence_items_proceeding_idx ON public.evidence_items(proceeding_id);
CREATE INDEX IF NOT EXISTS legal_rules_proceeding_idx ON public.legal_rules(proceeding_id);
CREATE INDEX IF NOT EXISTS precedent_refs_proceeding_idx ON public.precedent_refs(proceeding_id);
CREATE INDEX IF NOT EXISTS simulation_sessions_proceeding_idx ON public.simulation_sessions(proceeding_id);
CREATE INDEX IF NOT EXISTS simulation_sessions_created_by_idx ON public.simulation_sessions(created_by);
CREATE INDEX IF NOT EXISTS simulation_agents_session_idx ON public.simulation_agents(session_id,order_index);
CREATE INDEX IF NOT EXISTS simulation_turns_session_idx ON public.simulation_turns(session_id,turn_index);
CREATE INDEX IF NOT EXISTS simulation_decisions_session_idx ON public.simulation_decisions(session_id);
CREATE INDEX IF NOT EXISTS approval_logs_created_at_idx ON public.approval_logs(created_at DESC);

CREATE OR REPLACE FUNCTION public.admin_list_profiles()
RETURNS TABLE (
  id uuid, email text, full_name text, role text, tier text,
  is_approved boolean, approved_at timestamptz, created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'ADMIN_REQUIRED' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT p.id,p.email,p.full_name,p.role,p.tier,p.is_approved,p.approved_at,p.created_at
  FROM public.profiles p ORDER BY p.created_at DESC;
END
$function$;

CREATE OR REPLACE FUNCTION public.admin_update_profile(p_user_id uuid,p_action text,p_tier text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
DECLARE old_role text; old_tier text; old_approved boolean; new_role text; new_tier text; new_approved boolean;
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'ADMIN_REQUIRED' USING ERRCODE='42501'; END IF;
  SELECT role,tier,is_approved INTO old_role,old_tier,old_approved FROM public.profiles WHERE id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'USER_NOT_FOUND' USING ERRCODE='P0002'; END IF;
  IF p_action='reject' AND p_user_id=auth.uid() THEN RAISE EXCEPTION 'SELF_REJECTION_FORBIDDEN' USING ERRCODE='42501';
  ELSIF p_action='approve' THEN
    UPDATE public.profiles SET is_approved=true,role=CASE WHEN role='pending' THEN 'user' ELSE role END,approved_at=now(),approved_by=auth.uid() WHERE id=p_user_id;
  ELSIF p_action='reject' THEN
    UPDATE public.profiles SET is_approved=false,role='pending' WHERE id=p_user_id;
  ELSIF p_action='tier_change' AND p_tier IN ('free','private') THEN
    UPDATE public.profiles SET tier=p_tier WHERE id=p_user_id;
  ELSE RAISE EXCEPTION 'INVALID_ADMIN_OPERATION' USING ERRCODE='22023';
  END IF;
  SELECT role,tier,is_approved INTO new_role,new_tier,new_approved FROM public.profiles WHERE id=p_user_id;
  INSERT INTO public.approval_logs(user_id,action,old_value,new_value,performed_by)
  VALUES(p_user_id,p_action,jsonb_build_object('role',old_role,'tier',old_tier,'is_approved',old_approved)::text,
         jsonb_build_object('role',new_role,'tier',new_tier,'is_approved',new_approved)::text,auth.uid());
  RETURN jsonb_build_object('success',true,'user_id',p_user_id,'action',p_action);
END
$function$;

CREATE OR REPLACE FUNCTION public.admin_system_inventory()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
DECLARE table_name text; row_count bigint; exists_now boolean; table_items jsonb := '[]'::jsonb; bucket_exists boolean := false;
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'ADMIN_REQUIRED' USING ERRCODE='42501'; END IF;
  FOREACH table_name IN ARRAY ARRAY[
    'profiles','user_files','approval_logs','cases','precedents','deontic_rules',
    'proceedings','proceeding_participants','case_events','legal_questions','statements',
    'claims','defences','requests','evidence_items','legal_rules','precedent_refs',
    'simulation_sessions','simulation_agents','simulation_turns','simulation_decisions'
  ] LOOP
    exists_now := to_regclass('public.' || quote_ident(table_name)) IS NOT NULL;
    row_count := NULL;
    IF exists_now THEN EXECUTE format('SELECT count(*) FROM public.%I',table_name) INTO row_count; END IF;
    table_items := table_items || jsonb_build_array(jsonb_build_object('name',table_name,'exists',exists_now,'row_count',row_count));
  END LOOP;
  SELECT EXISTS(SELECT 1 FROM storage.buckets WHERE id='legal-files') INTO bucket_exists;
  RETURN jsonb_build_object('generated_at',clock_timestamp(),'database_version',current_setting('server_version'),
    'tables',table_items,'storage',jsonb_build_object('legal_files_bucket',bucket_exists));
END
$function$;

REVOKE ALL ON FUNCTION public.admin_list_profiles() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_update_profile(uuid,text,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_system_inventory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_profile(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_system_inventory() TO authenticated;
