-- Run in the Supabase SQL Editor after setting the session variable.
-- Example: SET app.admin_bootstrap_email = 'the-owner-email@domain';
-- This does not create or change a password. Use Supabase Auth Admin API for passwords.

DO $bootstrap$
DECLARE
  owner_email text := lower(trim(current_setting('app.admin_bootstrap_email', true)));
  owner_id uuid;
BEGIN
  IF owner_email IS NULL OR owner_email = '' THEN
    RAISE EXCEPTION 'Set app.admin_bootstrap_email in this SQL session before running bootstrap.';
  END IF;

  SELECT id INTO owner_id
  FROM auth.users
  WHERE lower(email) = owner_email
    AND deleted_at IS NULL;

  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'The configured administrator email does not map to an active Auth user.';
  END IF;

  INSERT INTO private.admin_allowlist(user_id,email,enabled)
  VALUES(owner_id,owner_email,true)
  ON CONFLICT (user_id) DO UPDATE
    SET email=EXCLUDED.email,enabled=true,updated_at=now();

  INSERT INTO public.approval_logs(user_id,action,old_value,new_value,performed_by)
  SELECT p.id,'restrict_single_admin',
         jsonb_build_object('role',p.role,'is_approved',p.is_approved)::text,
         jsonb_build_object('role','pending','is_approved',false)::text,
         owner_id
  FROM public.profiles p
  WHERE p.id <> owner_id
    AND (p.role='admin' OR p.is_approved=true);

  UPDATE public.profiles
  SET role='pending',is_approved=false,approved_at=NULL,approved_by=NULL
  WHERE id <> owner_id
    AND (role='admin' OR is_approved=true);
END
$bootstrap$;
