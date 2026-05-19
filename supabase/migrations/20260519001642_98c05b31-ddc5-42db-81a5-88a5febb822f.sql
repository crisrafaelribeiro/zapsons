
REVOKE EXECUTE ON FUNCTION public.increment_audio_play(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.increment_audio_play(uuid) TO authenticated;
