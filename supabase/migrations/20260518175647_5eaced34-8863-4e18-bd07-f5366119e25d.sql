
-- Add play tracking for ranking/trending
ALTER TABLE public.audios ADD COLUMN IF NOT EXISTS play_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.audios ADD COLUMN IF NOT EXISTS last_played_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_audios_play_count ON public.audios (play_count DESC);
CREATE INDEX IF NOT EXISTS idx_audios_last_played ON public.audios (last_played_at DESC);

-- Atomic increment via security definer function so we don't need broad UPDATE RLS
CREATE OR REPLACE FUNCTION public.increment_audio_play(audio_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.audios
  SET play_count = play_count + 1,
      last_played_at = now()
  WHERE id = audio_id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_audio_play(uuid) TO anon, authenticated;

-- Public bucket for character photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('personagens', 'personagens', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Personagens fotos públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'personagens');

CREATE POLICY "Qualquer um pode enviar foto de personagem"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'personagens');
