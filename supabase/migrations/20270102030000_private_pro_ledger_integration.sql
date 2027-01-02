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

DO $policy$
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
$policy$;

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
  -- Preserve leaderboard history if a profile is unavailable; never delete user data here.
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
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
       WHERE user_id = p_user_id
         AND estimated_value IS NOT NULL
         AND evidence ->> 'verification_status' = 'verified'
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
    p_user_id, COALESCE(v_prestige, 0), COALESCE(v_income_try, 0),
    COALESCE(v_income_by_currency, '{}'::jsonb), COALESCE(v_session_count, 0),
    COALESCE(v_last_active, now()), now()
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

COMMENT ON FUNCTION private.refresh_discovery_leaderboard(uuid)
  IS 'Trigger-only aggregation. Counts only admin-verified income signals; total_income_signal is TRY-only and other currencies remain separated. Does not delete leaderboard rows.';
