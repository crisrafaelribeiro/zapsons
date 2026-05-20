
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Extend personagens
ALTER TABLE public.personagens
  ADD COLUMN descricao text,
  ADD COLUMN ordem integer NOT NULL DEFAULT 0,
  ADD COLUMN ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN is_global boolean NOT NULL DEFAULT false,
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.personagens ALTER COLUMN user_id DROP NOT NULL;

-- Extend audios
ALTER TABLE public.audios
  ADD COLUMN ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN is_global boolean NOT NULL DEFAULT false,
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN imagem_url text;

ALTER TABLE public.audios ALTER COLUMN user_id DROP NOT NULL;

-- Drop old policies on personagens
DROP POLICY IF EXISTS "Users create own personagens" ON public.personagens;
DROP POLICY IF EXISTS "Users delete own personagens" ON public.personagens;
DROP POLICY IF EXISTS "Users update own personagens" ON public.personagens;
DROP POLICY IF EXISTS "Users view own personagens" ON public.personagens;

CREATE POLICY "View own or active global personagens" ON public.personagens
  FOR SELECT USING (
    (auth.uid() = user_id)
    OR (is_global = true AND ativo = true)
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Insert own personagens" ON public.personagens
  FOR INSERT WITH CHECK (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );
CREATE POLICY "Update own or global as admin" ON public.personagens
  FOR UPDATE USING (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );
CREATE POLICY "Delete own or global as admin" ON public.personagens
  FOR DELETE USING (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );

-- Drop old policies on audios
DROP POLICY IF EXISTS "Users create own audios" ON public.audios;
DROP POLICY IF EXISTS "Users delete own audios" ON public.audios;
DROP POLICY IF EXISTS "Users update own audios" ON public.audios;
DROP POLICY IF EXISTS "Users view own audios" ON public.audios;

CREATE POLICY "View own or active global audios" ON public.audios
  FOR SELECT USING (
    (auth.uid() = user_id)
    OR (is_global = true AND ativo = true)
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Insert own audios" ON public.audios
  FOR INSERT WITH CHECK (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );
CREATE POLICY "Update own or global as admin" ON public.audios
  FOR UPDATE USING (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );
CREATE POLICY "Delete own or global as admin" ON public.audios
  FOR DELETE USING (
    (auth.uid() = user_id AND is_global = false)
    OR (public.has_role(auth.uid(), 'admin') AND is_global = true)
  );

-- Update increment_audio_play to allow any signed-in user to count plays for visible audios
CREATE OR REPLACE FUNCTION public.increment_audio_play(audio_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.audios
  SET play_count = play_count + 1,
      last_played_at = now()
  WHERE id = audio_id
    AND (
      user_id = auth.uid()
      OR (is_global = true AND ativo = true)
    );
$$;

-- Storage policies: allow admins to write under 'global/' prefix in both buckets
CREATE POLICY "Admins upload global audios" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'audios'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Admins update global audios" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'audios'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Admins delete global audios" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'audios'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins upload global personagens" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'personagens'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Admins update global personagens" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'personagens'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Admins delete global personagens" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'personagens'
    AND (storage.foldername(name))[1] = 'global'
    AND public.has_role(auth.uid(), 'admin')
  );

CREATE INDEX idx_personagens_global ON public.personagens (is_global, ativo, ordem);
CREATE INDEX idx_audios_global ON public.audios (is_global, ativo);
