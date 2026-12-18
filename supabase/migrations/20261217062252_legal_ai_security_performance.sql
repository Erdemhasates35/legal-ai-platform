-- Security hardening and query-plan improvements.
-- Applied to Supabase project qxfvpcjvoiantjrkorsa as migration 20261217062252.

CREATE OR REPLACE FUNCTION private.admin_list_profiles()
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

CREATE OR REPLACE FUNCTION private.admin_update_profile(p_user_id uuid,p_action text,p_tier text DEFAULT NULL)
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

CREATE OR REPLACE FUNCTION private.admin_system_inventory()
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

REVOKE ALL ON FUNCTION public.admin_list_profiles() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_update_profile(uuid,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_system_inventory() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.admin_list_profiles() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.admin_update_profile(uuid,text,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.admin_system_inventory() FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.admin_list_profiles()
RETURNS TABLE (
  id uuid, email text, full_name text, role text, tier text,
  is_approved boolean, approved_at timestamptz, created_at timestamptz
)
LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog
AS $function$ SELECT * FROM private.admin_list_profiles() $function$;

CREATE OR REPLACE FUNCTION public.admin_update_profile(p_user_id uuid,p_action text,p_tier text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog
AS $function$ SELECT private.admin_update_profile(p_user_id,p_action,p_tier) $function$;

CREATE OR REPLACE FUNCTION public.admin_system_inventory()
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog
AS $function$ SELECT private.admin_system_inventory() $function$;

GRANT EXECUTE ON FUNCTION private.admin_list_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION private.admin_update_profile(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.admin_system_inventory() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_profile(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_system_inventory() TO authenticated;

DROP POLICY IF EXISTS "Admins manage cases" ON public.cases;
CREATE POLICY "Admins insert cases" ON public.cases FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins update cases" ON public.cases FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins delete cases" ON public.cases FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins manage precedents" ON public.precedents;
CREATE POLICY "Admins insert precedents" ON public.precedents FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins update precedents" ON public.precedents FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins delete precedents" ON public.precedents FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins manage deontic rules" ON public.deontic_rules;
CREATE POLICY "Admins insert deontic rules" ON public.deontic_rules FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins update deontic rules" ON public.deontic_rules FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "Admins delete deontic rules" ON public.deontic_rules FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "No direct access to approval logs" ON public.approval_logs;
CREATE POLICY "No direct access to approval logs" ON public.approval_logs FOR ALL TO anon,authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "No direct access to legacy profile backup" ON public.profiles_legacy_backup;
CREATE POLICY "No direct access to legacy profile backup" ON public.profiles_legacy_backup FOR ALL TO anon,authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "No direct access to admin allowlist" ON private.admin_allowlist;
CREATE POLICY "No direct access to admin allowlist" ON private.admin_allowlist FOR ALL TO anon,authenticated USING (false) WITH CHECK (false);

CREATE INDEX IF NOT EXISTS approval_logs_user_id_idx ON public.approval_logs(user_id);
CREATE INDEX IF NOT EXISTS approval_logs_performed_by_idx ON public.approval_logs(performed_by);
CREATE INDEX IF NOT EXISTS cases_created_by_idx ON public.cases(created_by);
CREATE INDEX IF NOT EXISTS cases_source_id_idx ON public.cases(source_id);
CREATE INDEX IF NOT EXISTS deontic_rules_created_by_idx ON public.deontic_rules(created_by);
CREATE INDEX IF NOT EXISTS case_events_source_id_idx ON public.case_events(source_id);
CREATE INDEX IF NOT EXISTS statements_source_id_idx ON public.statements(source_id);
CREATE INDEX IF NOT EXISTS evidence_items_source_id_idx ON public.evidence_items(source_id);
CREATE INDEX IF NOT EXISTS precedent_refs_case_id_idx ON public.precedent_refs(case_id);
CREATE INDEX IF NOT EXISTS simulation_decisions_created_by_idx ON public.simulation_decisions(created_by);
CREATE INDEX IF NOT EXISTS simulation_decisions_proceeding_id_idx ON public.simulation_decisions(proceeding_id);
CREATE INDEX IF NOT EXISTS simulation_turns_agent_id_idx ON public.simulation_turns(agent_id);
