-- Private Pro ledger integration: owner-submitted income signals and server-derived leaderboard.
-- Existing discovery tables and rows are preserved. This migration only adds a bounded
-- insert policy and a SECURITY DEFINER aggregation function.

-- Replace the earlier tautological proceeding comparison with a real ownership join.
DROP POLICY IF EXISTS private_discovery_insert_own ON public.private_discovery_sessions;
CREATE POLICY private_discovery_insert_own
  ON public.private_discovery_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    private.is_admin()
    OR (
      private.is_approved_user()
      AND user_id = (SELECT auth.uid())
      AND private.can_access_session(simulation_session_id)
      AND EXISTS (
        SELECT 1
          FROM public.simulation_sessions ss
         WHERE ss.id = private_discovery_sessions.simulation_session_id
           AND ss.proceeding_id = private_discovery_sessions.proceeding_id
           AND ss.created_by = (SELECT auth.uid())
      )
      AND EXISTS (
        SELECT 1
          FROM public.proceedings p
         WHERE p.id = private_discovery_sessions.proceeding_id
           AND p.created_by = (SELECT auth.uid())
      )
    )
  );

DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'private_income_signals'
      AND policyname = 'private_income_insert_own'
  ) THEN
    CREATE POLICY private_income_insert_own
      ON public.private_income_signals
      FOR INSERT
      TO authenticated
      WITH CHECK (
        private.is_approved_user()
        AND (user_id = (SELECT auth.uid()) OR private.is_admin())
        AND EXISTS (
          SELECT 1
          FROM public.private_discovery_sessions s
          WHERE s.id = private_income_signals.source_session
            AND (s.user_id = (SELECT auth.uid()) OR private.is_admin())
        )
      );
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.refresh_private_pro_leaderboard(p_user_id uuid DEFAULT auth.uid())
RETURNS public.private_discovery_leaderboard
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_target uuid := p_user_id;
  v_total_prestige numeric := 0;
  v_total_income_try numeric := 0;
  v_income_by_currency jsonb := '{}'::jsonb;
  v_session_count integer := 0;
  v_result public.private_discovery_leaderboard;
BEGIN
  IF v_actor IS NULL OR NOT private.is_approved_user() THEN
    RAISE EXCEPTION 'approved_user_required' USING ERRCODE = '42501';
  END IF;

  IF v_target IS NULL THEN
    RAISE EXCEPTION 'leaderboard_owner_required' USING ERRCODE = '22023';
  END IF;

  IF v_target <> v_actor AND NOT private.is_admin() THEN
    RAISE EXCEPTION 'leaderboard_owner_access_denied' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(SUM(score_delta), 0)
    INTO v_total_prestige
    FROM public.private_prestige_events
   WHERE user_id = v_target;

  -- The scalar total is TRY-denominated only. Other currencies remain separated below.
  SELECT COALESCE(SUM(estimated_value), 0)
    INTO v_total_income_try
    FROM public.private_income_signals
   WHERE user_id = v_target
     AND currency = 'TRY'
     AND evidence ->> 'verification_status' = 'verified';

  SELECT COALESCE(jsonb_object_agg(currency, currency_total), '{}'::jsonb)
    INTO v_income_by_currency
    FROM (
      SELECT currency, SUM(estimated_value) AS currency_total
        FROM public.private_income_signals
       WHERE user_id = v_target
         AND evidence ->> 'verification_status' = 'verified'
       GROUP BY currency
    ) verified_income;

  SELECT COUNT(*)::integer
    INTO v_session_count
    FROM public.private_discovery_sessions
   WHERE user_id = v_target;

  IF v_session_count = 0
     AND v_total_prestige = 0
     AND v_total_income_try = 0
     AND v_income_by_currency = '{}'::jsonb THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.private_discovery_leaderboard (
    user_id,
    total_prestige,
    total_income_signal,
    income_by_currency,
    session_count,
    last_active,
    updated_at
  )
  VALUES (
    v_target,
    v_total_prestige,
    v_total_income_try,
    v_income_by_currency,
    v_session_count,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_prestige = EXCLUDED.total_prestige,
    total_income_signal = EXCLUDED.total_income_signal,
    income_by_currency = EXCLUDED.income_by_currency,
    session_count = EXCLUDED.session_count,
    last_active = EXCLUDED.last_active,
    updated_at = EXCLUDED.updated_at
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_private_pro_leaderboard(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_private_pro_leaderboard(uuid) TO authenticated;

COMMENT ON FUNCTION public.refresh_private_pro_leaderboard(uuid)
  IS 'Recomputes the caller-owned Private Pro leaderboard from persisted prestige events, verified income signals, and discovery sessions. total_income_signal is TRY-only; income_by_currency preserves other currencies.';
