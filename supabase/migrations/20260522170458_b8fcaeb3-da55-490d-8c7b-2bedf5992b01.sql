
-- 1) Privilege escalation hardening on user_roles
-- Add an explicit restrictive INSERT policy: only admins may insert any user_role row.
DROP POLICY IF EXISTS "Only admins can insert roles" ON public.user_roles;
CREATE POLICY "Only admins can insert roles"
  ON public.user_roles
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Drop the bootstrap function that allowed any signed-in user to claim admin
-- if no admin existed yet. An admin already exists, so this is no longer needed.
DROP FUNCTION IF EXISTS public.claim_admin_if_none();

-- 2) Lock down SECURITY DEFINER function execution
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.increment_audio_play(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_audio_play(uuid) TO authenticated, service_role;

-- 3) Storage policies: require authentication and remove broad listing
-- audios bucket
DROP POLICY IF EXISTS "Audios storage público upload" ON storage.objects;
DROP POLICY IF EXISTS "Audios storage público leitura" ON storage.objects;

-- personagens bucket
DROP POLICY IF EXISTS "Qualquer um pode enviar foto de personagem" ON storage.objects;
DROP POLICY IF EXISTS "Personagens fotos públicas" ON storage.objects;

-- Replace the broad SELECT (which enabled anonymous LIST of every object)
-- with an authenticated-only SELECT scoped to the user's own folder or admins.
-- Public file URLs still work because the buckets are public — only LIST is restricted.
DROP POLICY IF EXISTS "audios_select_authenticated_scoped" ON storage.objects;
CREATE POLICY "audios_select_authenticated_scoped"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'audios'
    AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR (storage.foldername(name))[1] = 'global'
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "personagens_select_authenticated_scoped" ON storage.objects;
CREATE POLICY "personagens_select_authenticated_scoped"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'personagens'
    AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR (storage.foldername(name))[1] = 'global'
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

-- Drop the redundant per-user SELECT policies (covered by the scoped policies above)
DROP POLICY IF EXISTS "audios_select_own" ON storage.objects;
DROP POLICY IF EXISTS "personagens_select_own" ON storage.objects;
