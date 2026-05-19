
-- Drop old public policies
DROP POLICY IF EXISTS "Personagens são públicos" ON public.personagens;
DROP POLICY IF EXISTS "Qualquer um pode criar personagens" ON public.personagens;
DROP POLICY IF EXISTS "Audios são públicos" ON public.audios;
DROP POLICY IF EXISTS "Qualquer um pode criar audios" ON public.audios;

-- Remove old seed data without owner
DELETE FROM public.audios;
DELETE FROM public.personagens;

-- Add user_id columns
ALTER TABLE public.personagens
  ADD COLUMN user_id uuid NOT NULL;
ALTER TABLE public.audios
  ADD COLUMN user_id uuid NOT NULL;

CREATE INDEX idx_personagens_user_id ON public.personagens(user_id);
CREATE INDEX idx_audios_user_id ON public.audios(user_id);

-- Per-user RLS policies for personagens
CREATE POLICY "Users view own personagens" ON public.personagens
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own personagens" ON public.personagens
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own personagens" ON public.personagens
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own personagens" ON public.personagens
  FOR DELETE USING (auth.uid() = user_id);

-- Per-user RLS policies for audios
CREATE POLICY "Users view own audios" ON public.audios
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own audios" ON public.audios
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own audios" ON public.audios
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own audios" ON public.audios
  FOR DELETE USING (auth.uid() = user_id);

-- Storage policies: enforce {user_id}/... folder prefix
-- audios bucket
DROP POLICY IF EXISTS "audios_select_own" ON storage.objects;
DROP POLICY IF EXISTS "audios_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "audios_update_own" ON storage.objects;
DROP POLICY IF EXISTS "audios_delete_own" ON storage.objects;

CREATE POLICY "audios_select_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'audios'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "audios_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'audios'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "audios_update_own" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'audios'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "audios_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'audios'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- personagens bucket (images)
DROP POLICY IF EXISTS "personagens_select_own" ON storage.objects;
DROP POLICY IF EXISTS "personagens_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "personagens_update_own" ON storage.objects;
DROP POLICY IF EXISTS "personagens_delete_own" ON storage.objects;

CREATE POLICY "personagens_select_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'personagens'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "personagens_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'personagens'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "personagens_update_own" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'personagens'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "personagens_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'personagens'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Update increment function to only allow incrementing audios you can read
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
    AND user_id = auth.uid();
$$;
