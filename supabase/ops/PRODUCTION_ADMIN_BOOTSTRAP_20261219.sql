-- =====================================================================
-- Legal AI Platform — Production Single-Owner Admin Bootstrap
-- Date: 2026-12-19
-- Run in: Supabase Dashboard → SQL Editor (project connected to Vercel)
-- Effect: Grants admin + approved to the allowlisted owner email only.
-- Does NOT create or change any password. Auth is Supabase Auth only.
-- =====================================================================

-- 1) Promote the existing Auth user and map the owner to the existing
--    private.admin_allowlist table. The legacy
--    private.admin_bootstrap_allowlist table is not part of this schema.

DO $promote$
DECLARE
  owner_email text := 'sema.erdem35@gmail.com';
  owner_id uuid;
BEGIN
  SELECT id INTO owner_id
  FROM auth.users
  WHERE lower(email) = lower(owner_email)
    AND deleted_at IS NULL
  LIMIT 1;

  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'OWNER_AUTH_USER_NOT_FOUND: sign in once with % via Supabase Auth, then rerun this script.', owner_email;
  END IF;

  INSERT INTO private.admin_allowlist (user_id, email, enabled)
  VALUES (owner_id, lower(owner_email), true)
  ON CONFLICT (user_id) DO UPDATE
    SET email = EXCLUDED.email,
        enabled = true,
        updated_at = now();

  UPDATE public.profiles
  SET role = 'admin',
      is_approved = true,
      approved_at = coalesce(approved_at, now()),
      approved_by = owner_id
  WHERE id = owner_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'OWNER_PROFILE_NOT_FOUND: Auth user exists but public.profiles row is missing.';
  END IF;

  UPDATE public.profiles
  SET role = 'pending',
      is_approved = false,
      approved_at = NULL,
      approved_by = NULL
  WHERE id <> owner_id
    AND (role = 'admin' OR is_approved = true);

  INSERT INTO public.approval_logs (user_id, action, old_value, new_value, performed_by, note)
  VALUES (
    owner_id,
    'production_owner_bootstrap',
    'pending',
    'admin',
    owner_id,
    '2026-12-19 production single-owner activation for income/prestige pipeline'
  );

  RAISE NOTICE 'Owner % elevated to sole admin (user_id=%).', owner_email, owner_id;
END
$promote$;

-- 2) Verification queries (read-only)
SELECT email, role, is_approved, approved_at
FROM public.profiles
WHERE lower(email) = 'sema.erdem35@gmail.com';

SELECT user_id, email, enabled
FROM private.admin_allowlist
WHERE lower(email) = 'sema.erdem35@gmail.com';
