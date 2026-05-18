
-- Personagens
CREATE TABLE public.personagens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  imagem_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Áudios
CREATE TABLE public.audios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  personagem_id UUID NOT NULL REFERENCES public.personagens(id) ON DELETE CASCADE,
  audio_url TEXT NOT NULL,
  duracao NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audios_personagem ON public.audios(personagem_id);
CREATE INDEX idx_audios_created ON public.audios(created_at DESC);

-- RLS
ALTER TABLE public.personagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audios ENABLE ROW LEVEL SECURITY;

-- Catálogo público (etapa 1: sem autenticação de usuário)
CREATE POLICY "Personagens são públicos" ON public.personagens FOR SELECT USING (true);
CREATE POLICY "Qualquer um pode criar personagens" ON public.personagens FOR INSERT WITH CHECK (true);

CREATE POLICY "Audios são públicos" ON public.audios FOR SELECT USING (true);
CREATE POLICY "Qualquer um pode criar audios" ON public.audios FOR INSERT WITH CHECK (true);

-- Storage bucket público para áudios
INSERT INTO storage.buckets (id, name, public) VALUES ('audios', 'audios', true);

CREATE POLICY "Audios storage público leitura"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'audios');

CREATE POLICY "Audios storage público upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'audios');

-- Seed personagens iniciais
INSERT INTO public.personagens (nome) VALUES
  ('Memes Clássicos'),
  ('Reações'),
  ('Risadas'),
  ('Frases Icônicas');
