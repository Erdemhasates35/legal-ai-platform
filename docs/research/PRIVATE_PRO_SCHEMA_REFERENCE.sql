-- REFERENCE SNAPSHOT ONLY; NOT AN EXECUTABLE SUPABASE MIGRATION.
-- The connected Legal AI project already records migration versions 20261227170936 (private_pro_discovery_prestige)
-- and 20261227170958 (private_pro_policy_index_hardening). This copy is retained for source-level contract tests and review.
-- Do not move this file into supabase/migrations or re-apply it.

-- Private Pro Discovery & Prestige
-- Additive integration with the existing proceedings/simulation core.
-- No existing tables, rows, auth records, or storage objects are replaced.
-- The R-GCN output persisted by this feature is a deterministic heuristic until a
-- separately trained and benchmarked model is deployed.

CREATE TABLE IF NOT EXISTS public.private_discovery_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  proceeding_id uuid NOT NULL REFERENCES public.proceedings(id) ON DELETE CASCADE,
  simulation_session_id uuid NOT NULL UNIQUE REFERENCES public.simulation_sessions(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 300),
  proceeding_type text NOT NULL,
  prestige_score numeric(5,2) NOT NULL DEFAULT 0 CHECK (prestige_score BETWEEN 0 AND 100),
  income_potential_score numeric(5,2) NOT NULL DEFAULT 0 CHECK (income_potential_score BETWEEN 0 AND 100),
  soft_verified boolean NOT NULL DEFAULT false,
  soft_continued boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created','completed','degraded','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.private_agent_opinions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('judge','prosecutor','defense','academic','verifier','rights_expert','evidence_analyst')),
  source_role_key text NOT NULL,
  opinion_tr text NOT NULL,
  opinion_en text,
  confidence numeric(4,3) CHECK (confidence BETWEEN 0 AND 1),
  confidence_basis text NOT NULL DEFAULT 'not_provided',
  cited_source_ids text[] NOT NULL DEFAULT '{}',
  soft_flags text[] NOT NULL DEFAULT '{}',
  soft_status text NOT NULL CHECK (soft_status IN ('verified','unverified_warning','partial')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, source_role_key)
);

CREATE TABLE IF NOT EXISTS public.private_rgcn_ablations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  ablation_name text NOT NULL,
  method_version text NOT NULL DEFAULT 'rgcn-heuristic-v1',
  baseline_score numeric(6,4) NOT NULL CHECK (baseline_score BETWEEN 0 AND 1),
  ablated_score numeric(6,4) NOT NULL CHECK (ablated_score BETWEEN 0 AND 1),
  delta numeric(6,4) NOT NULL,
  top_k_overlap numeric(5,4) NOT NULL CHECK (top_k_overlap BETWEEN 0 AND 1),
  retained boolean NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, ablation_name, method_version)
);

CREATE TABLE IF NOT EXISTS public.private_soft_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  claim text NOT NULL,
  source_ids text[] NOT NULL DEFAULT '{}',
  soft_status text NOT NULL CHECK (soft_status IN ('verified','unverified_warning','partial')),
  confidence numeric(4,3) CHECK (confidence BETWEEN 0 AND 1),
  user_continued boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, claim)
);

CREATE TABLE IF NOT EXISTS public.private_prestige_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  score_delta numeric(6,2) NOT NULL DEFAULT 0,
  description text,
  source_session uuid REFERENCES public.private_discovery_sessions(id) ON DELETE SET NULL,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.private_income_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  signal_type text NOT NULL,
  estimated_value numeric(12,2) CHECK (estimated_value IS NULL OR estimated_value >= 0),
  currency text NOT NULL DEFAULT 'TRY' CHECK (currency ~ '^[A-Z]{3}$'),
  source_session uuid REFERENCES public.private_discovery_sessions(id) ON DELETE SET NULL,
  evidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.private_citation_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  method_version text NOT NULL DEFAULT 'rgcn-heuristic-v1',
  path_nodes text[] NOT NULL DEFAULT '{}',
  path_edges text[] NOT NULL DEFAULT '{}',
  relevance_score numeric(6,4) CHECK (relevance_score BETWEEN 0 AND 1),
  explanation jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, method_version)
);

CREATE TABLE IF NOT EXISTS public.private_temporal_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  source_kind text NOT NULL,
  source_id uuid NOT NULL,
  as_of_date date NOT NULL,
  valid_from date,
  valid_to date,
  is_applicable boolean,
  warning text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from),
  UNIQUE(session_id, source_kind, source_id, as_of_date)
);

CREATE TABLE IF NOT EXISTS public.private_simulation_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.private_discovery_sessions(id) ON DELETE CASCADE,
  source_turn_id uuid NOT NULL REFERENCES public.simulation_turns(id) ON DELETE CASCADE,
  turn_number integer NOT NULL CHECK (turn_number >= 0),
  agent_role text NOT NULL,
  content_tr text,
  content_en text,
  conflict_flags jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, turn_number),
  UNIQUE(source_turn_id)
);

CREATE TABLE IF NOT EXISTS public.private_discovery_leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_prestige numeric(10,2) NOT NULL DEFAULT 0,
  total_income_signal numeric(12,2) NOT NULL DEFAULT 0,
  income_by_currency jsonb NOT NULL DEFAULT '{}'::jsonb,
  session_count integer NOT NULL DEFAULT 0 CHECK (session_count >= 0),
  last_active timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_private_discovery_user_created
  ON public.private_discovery_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_discovery_proceeding
  ON public.private_discovery_sessions(proceeding_id);
CREATE INDEX IF NOT EXISTS idx_private_agent_session
  ON public.private_agent_opinions(session_id);
CREATE INDEX IF NOT EXISTS idx_private_ablation_session
  ON public.private_rgcn_ablations(session_id);
CREATE INDEX IF NOT EXISTS idx_private_soft_session
  ON public.private_soft_verifications(session_id);
CREATE INDEX IF NOT EXISTS idx_private_prestige_user_created
  ON public.private_prestige_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_income_user_created
  ON public.private_income_signals(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_path_session
  ON public.private_citation_paths(session_id);
CREATE INDEX IF NOT EXISTS idx_private_temporal_session
  ON public.private_temporal_snapshots(session_id, as_of_date DESC);
CREATE INDEX IF NOT EXISTS idx_private_turn_session
  ON public.private_simulation_turns(session_id, turn_number);
CREATE INDEX IF NOT EXISTS idx_private_leaderboard_prestige
  ON public.private_discovery_leaderboard(total_prestige DESC, last_active DESC);

COMMENT ON TABLE public.private_discovery_sessions IS
  'Private Pro extension of existing proceedings and simulation_sessions. Scores default to zero and are not self-awarded.';
COMMENT ON COLUMN public.private_discovery_sessions.prestige_score IS
  'Audited prestige score only; remains zero until a separately versioned scoring policy is approved.';
COMMENT ON COLUMN public.private_discovery_sessions.income_potential_score IS
  'Potential indicator, not revenue or a forecast; remains zero until a validated methodology exists.';
COMMENT ON TABLE public.private_rgcn_ablations IS
  'Deterministic heuristic sensitivity tests. These are not trained R-GCN benchmark results.';
COMMENT ON COLUMN public.private_discovery_leaderboard.total_income_signal IS
  'TRY-only sum. Other currencies are retained separately in income_by_currency; no cross-currency addition is performed.';

ALTER TABLE public.private_discovery_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_agent_opinions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_rgcn_ablations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_soft_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_prestige_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_income_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_citation_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_temporal_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_simulation_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_discovery_leaderboard ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS private_discovery_select_own ON public.private_discovery_sessions;
CREATE POLICY private_discovery_select_own ON public.private_discovery_sessions
  FOR SELECT TO authenticated
  USING (private.is_approved_user() AND (user_id = (SELECT auth.uid()) OR private.is_admin()));
DROP POLICY IF EXISTS private_discovery_insert_own ON public.private_discovery_sessions;
CREATE POLICY private_discovery_insert_own ON public.private_discovery_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    private.is_admin()
    OR (
      private.is_approved_user()
      AND user_id = (SELECT auth.uid())
      AND private.can_access_session(simulation_session_id)
      AND EXISTS (
        SELECT 1 FROM public.simulation_sessions ss
        WHERE ss.id = simulation_session_id
          AND ss.proceeding_id = proceeding_id
      )
    )
  );
DROP POLICY IF EXISTS private_discovery_admin_update ON public.private_discovery_sessions;
CREATE POLICY private_discovery_admin_update ON public.private_discovery_sessions
  FOR UPDATE TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());
DROP POLICY IF EXISTS private_discovery_admin_delete ON public.private_discovery_sessions;
CREATE POLICY private_discovery_admin_delete ON public.private_discovery_sessions
  FOR DELETE TO authenticated USING (private.is_admin());

DO $policies$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'private_agent_opinions',
    'private_rgcn_ablations',
    'private_soft_verifications',
    'private_citation_paths',
    'private_temporal_snapshots',
    'private_simulation_turns'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_select_own', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (
        private.is_approved_user() AND EXISTS (
          SELECT 1 FROM public.private_discovery_sessions s
          WHERE s.id = session_id AND (s.user_id = (SELECT auth.uid()) OR private.is_admin())
        )
      )',
      table_name || '_select_own', table_name
    );
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_insert_own', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (
        private.is_approved_user() AND EXISTS (
          SELECT 1 FROM public.private_discovery_sessions s
          WHERE s.id = session_id
            AND (s.user_id = (SELECT auth.uid()) OR private.is_admin())
            AND private.can_access_session(s.simulation_session_id)
        )
      )',
      table_name || '_insert_own', table_name
    );
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_admin_update', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin())',
      table_name || '_admin_update', table_name
    );
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_admin_delete', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (private.is_admin())',
      table_name || '_admin_delete', table_name
    );
  END LOOP;
END
$policies$;

DROP POLICY IF EXISTS private_prestige_select_own ON public.private_prestige_events;
CREATE POLICY private_prestige_select_own ON public.private_prestige_events
  FOR SELECT TO authenticated
  USING (private.is_approved_user() AND (user_id = (SELECT auth.uid()) OR private.is_admin()));
DROP POLICY IF EXISTS private_prestige_insert_zero_own ON public.private_prestige_events;
CREATE POLICY private_prestige_insert_zero_own ON public.private_prestige_events
  FOR INSERT TO authenticated
  WITH CHECK (
    private.is_admin()
    OR (
      private.is_approved_user()
      AND user_id = (SELECT auth.uid())
      AND score_delta = 0
      AND (source_session IS NULL OR EXISTS (
        SELECT 1 FROM public.private_discovery_sessions s
        WHERE s.id = source_session AND s.user_id = (SELECT auth.uid())
      ))
    )
  );
DROP POLICY IF EXISTS private_prestige_admin_update ON public.private_prestige_events;
CREATE POLICY private_prestige_admin_update ON public.private_prestige_events
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
DROP POLICY IF EXISTS private_prestige_admin_delete ON public.private_prestige_events;
CREATE POLICY private_prestige_admin_delete ON public.private_prestige_events
  FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS private_income_select_own ON public.private_income_signals;
CREATE POLICY private_income_select_own ON public.private_income_signals
  FOR SELECT TO authenticated
  USING (private.is_approved_user() AND (user_id = (SELECT auth.uid()) OR private.is_admin()));
DROP POLICY IF EXISTS private_income_admin_insert ON public.private_income_signals;
CREATE POLICY private_income_admin_insert ON public.private_income_signals
  FOR INSERT TO authenticated WITH CHECK (private.is_admin());
DROP POLICY IF EXISTS private_income_admin_update ON public.private_income_signals;
CREATE POLICY private_income_admin_update ON public.private_income_signals
  FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
DROP POLICY IF EXISTS private_income_admin_delete ON public.private_income_signals;
CREATE POLICY private_income_admin_delete ON public.private_income_signals
  FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS private_leaderboard_select_own ON public.private_discovery_leaderboard;
CREATE POLICY private_leaderboard_select_own ON public.private_discovery_leaderboard
  FOR SELECT TO authenticated
  USING (private.is_approved_user() AND (user_id = (SELECT auth.uid()) OR private.is_admin()));
DROP POLICY IF EXISTS private_leaderboard_admin_write ON public.private_discovery_leaderboard;
CREATE POLICY private_leaderboard_admin_write ON public.private_discovery_leaderboard
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.private_discovery_sessions,
  public.private_agent_opinions,
  public.private_rgcn_ablations,
  public.private_soft_verifications,
  public.private_prestige_events,
  public.private_income_signals,
  public.private_citation_paths,
  public.private_temporal_snapshots,
  public.private_simulation_turns,
  public.private_discovery_leaderboard
TO authenticated;

CREATE OR REPLACE FUNCTION private.refresh_discovery_leaderboard(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_prestige numeric(10,2);
  v_income_try numeric(12,2);
  v_income_by_currency jsonb;
  v_session_count integer;
  v_last_active timestamptz;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    DELETE FROM public.private_discovery_leaderboard WHERE user_id = p_user_id;
    RETURN;
  END IF;

  SELECT COALESCE(SUM(score_delta), 0)
    INTO v_prestige
    FROM public.private_prestige_events
   WHERE user_id = p_user_id;

  SELECT
    COALESCE(SUM(currency_total) FILTER (WHERE currency = 'TRY'), 0),
    COALESCE(jsonb_object_agg(currency, currency_total), '{}'::jsonb)
    INTO v_income_try, v_income_by_currency
    FROM (
      SELECT currency, SUM(estimated_value) AS currency_total
        FROM public.private_income_signals
       WHERE user_id = p_user_id AND estimated_value IS NOT NULL
       GROUP BY currency
    ) totals;

  SELECT COUNT(*)::integer, MAX(created_at)
    INTO v_session_count, v_last_active
    FROM public.private_discovery_sessions
   WHERE user_id = p_user_id;

  INSERT INTO public.private_discovery_leaderboard (
    user_id, total_prestige, total_income_signal, income_by_currency,
    session_count, last_active, updated_at
  ) VALUES (
    p_user_id, v_prestige, v_income_try, v_income_by_currency,
    v_session_count, COALESCE(v_last_active, now()), now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_prestige = EXCLUDED.total_prestige,
    total_income_signal = EXCLUDED.total_income_signal,
    income_by_currency = EXCLUDED.income_by_currency,
    session_count = EXCLUDED.session_count,
    last_active = EXCLUDED.last_active,
    updated_at = now();
END
$function$;

REVOKE ALL ON FUNCTION private.refresh_discovery_leaderboard(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.sync_discovery_leaderboard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_user_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
  ELSE
    v_user_id := NEW.user_id;
  END IF;
  PERFORM private.refresh_discovery_leaderboard(v_user_id);
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION private.sync_discovery_leaderboard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS private_discovery_leaderboard_sessions ON public.private_discovery_sessions;
CREATE TRIGGER private_discovery_leaderboard_sessions
  AFTER INSERT OR UPDATE OR DELETE ON public.private_discovery_sessions
  FOR EACH ROW EXECUTE FUNCTION private.sync_discovery_leaderboard();

DROP TRIGGER IF EXISTS private_discovery_leaderboard_prestige ON public.private_prestige_events;
CREATE TRIGGER private_discovery_leaderboard_prestige
  AFTER INSERT OR UPDATE OR DELETE ON public.private_prestige_events
  FOR EACH ROW EXECUTE FUNCTION private.sync_discovery_leaderboard();

DROP TRIGGER IF EXISTS private_discovery_leaderboard_income ON public.private_income_signals;
CREATE TRIGGER private_discovery_leaderboard_income
  AFTER INSERT OR UPDATE OR DELETE ON public.private_income_signals
  FOR EACH ROW EXECUTE FUNCTION private.sync_discovery_leaderboard();

CREATE OR REPLACE FUNCTION private.set_discovery_soft_continued(p_discovery_session_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_approved_user() THEN
    RAISE EXCEPTION 'APPROVAL_REQUIRED' USING ERRCODE = '42501';
  END IF;

  UPDATE public.private_discovery_sessions
     SET soft_continued = true, updated_at = now()
   WHERE id = p_discovery_session_id
     AND (user_id = auth.uid() OR private.is_admin());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DISCOVERY_SESSION_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.private_soft_verifications
     SET user_continued = true
   WHERE session_id = p_discovery_session_id;

  RETURN true;
END
$function$;

REVOKE ALL ON FUNCTION private.set_discovery_soft_continued(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.set_discovery_soft_continued(uuid) TO authenticated;

 
CREATE OR REPLACE FUNCTION public.set_discovery_soft_continued(p_discovery_session_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
  SELECT private.set_discovery_soft_continued(p_discovery_session_id)
$function$;

REVOKE ALL ON FUNCTION public.set_discovery_soft_continued(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_discovery_soft_continued(uuid) TO authenticated;
