import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Mic, Music2, Pause, Play, Square, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CharacterAvatar } from "@/components/CharacterAvatar";
import { formatDuration } from "@/lib/format";
import { useRecorder } from "@/hooks/use-recorder";

const ACCEPTED = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4", "audio/x-m4a", "audio/aac"];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_IMG = 4 * 1024 * 1024;

export const Route = createFileRoute("/_authenticated/upload")({
  component: UploadPage,
});

function UploadPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [personagemId, setPersonagemId] = useState<string>("");
  const [novoNome, setNovoNome] = useState("");
  const [novaFoto, setNovaFoto] = useState<File | null>(null);
  const [novaFotoPreview, setNovaFotoPreview] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorder = useRecorder();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const personagens = useQuery({
    queryKey: ["personagens"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("personagens")
        .select("id, nome, imagem_url")
        .order("nome");
      if (error) throw error;
      return data;
    },
  });

  const applyFile = (f: File) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
    const url = URL.createObjectURL(f);
    setFile(f);
    setPreviewUrl(url);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
    const a = new Audio(url);
    a.addEventListener("loadedmetadata", () => setDuration(a.duration));
  };

  const onPick = (f: File | null) => {
    if (!f) return;
    if (!ACCEPTED.includes(f.type) && !f.name.match(/\.(mp3|wav|ogg|m4a|aac|webm)$/i)) {
      toast.error("Formato não suportado");
      return;
    }
    if (f.size > MAX_SIZE) {
      toast.error("Arquivo maior que 10MB");
      return;
    }
    applyFile(f);
  };

  const togglePreview = () => {
    if (!previewUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(previewUrl);
      audioRef.current.addEventListener("ended", () => setPlaying(false));
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  };

  const startRec = async () => {
    if (file) {
      setFile(null);
      setPreviewUrl(null);
      setDuration(null);
    }
    await recorder.start();
  };

  const stopRec = async () => {
    const f = await recorder.stop();
    if (f) {
      if (f.size > MAX_SIZE) {
        toast.error("Gravação maior que 10MB");
        return;
      }
      applyFile(f);
      toast.success("Gravação pronta!");
    }
  };

  const onPickFoto = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Envie uma imagem");
      return;
    }
    if (f.size > MAX_IMG) {
      toast.error("Imagem maior que 4MB");
      return;
    }
    setNovaFoto(f);
    setNovaFotoPreview(URL.createObjectURL(f));
  };

  const criarPersonagem = async () => {
    if (!novoNome.trim() || !userId) return;
    setCriando(true);
    try {
      let imagem_url: string | null = null;
      if (novaFoto) {
        const ext = novaFoto.name.split(".").pop() || "jpg";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("personagens")
          .upload(path, novaFoto, { contentType: novaFoto.type, upsert: false });
        if (upErr) throw upErr;
        imagem_url = supabase.storage.from("personagens").getPublicUrl(path).data.publicUrl;
      }
      const { data, error } = await supabase
        .from("personagens")
        .insert({ nome: novoNome.trim(), imagem_url, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      toast.success("Personagem criado");
      setPersonagemId(data.id);
      setNovoNome("");
      setNovaFoto(null);
      setNovaFotoPreview(null);
      personagens.refetch();
    } catch (e) {
      console.error(e);
      toast.error("Erro ao criar personagem");
    } finally {
      setCriando(false);
    }
  };

  const submit = async () => {
    if (!file || !title.trim() || !personagemId || !userId) {
      toast.error("Preencha todos os campos");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "mp3";
      const path = `${userId}/${personagemId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("audios")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("audios").getPublicUrl(path);

      const { error: dbErr } = await supabase.from("audios").insert({
        titulo: title.trim(),
        personagem_id: personagemId,
        audio_url: pub.publicUrl,
        duracao: duration,
        user_id: userId,
      });
      if (dbErr) throw dbErr;

      toast.success("Áudio enviado!");
      navigate({ to: "/personagem/$id", params: { id: personagemId } });
    } catch (e) {
      console.error(e);
      toast.error("Falha no envio");
    } finally {
      setUploading(false);
    }
  };

  const recording = recorder.state === "recording";

  return (
    <AppShell>
      <PageHeader title="Enviar áudio" subtitle="Grave ou envie um som novo" />

      <div className="space-y-4 px-5">
        {/* Recorder */}
        <div className="rounded-3xl border border-border bg-card p-4">
          {recording ? (
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                <span className="h-3 w-3 animate-pulse rounded-full bg-destructive" />
              </span>
              <div className="flex-1">
                <p className="font-semibold">Gravando...</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatDuration(recorder.elapsed)}
                </p>
              </div>
              <button
                type="button"
                onClick={recorder.cancel}
                className="press flex h-10 w-10 items-center justify-center rounded-full bg-secondary"
                aria-label="Cancelar"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={stopRec}
                className="press flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive text-destructive-foreground"
                aria-label="Parar"
              >
                <Square className="h-5 w-5" fill="currentColor" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startRec}
              className="press flex w-full items-center gap-3 text-left"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Mic className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="font-semibold">Gravar agora</p>
                <p className="text-sm text-muted-foreground">
                  Use o microfone para criar o áudio
                </p>
              </div>
            </button>
          )}
          {recorder.error && (
            <p className="mt-2 text-xs text-destructive">{recorder.error}</p>
          )}
        </div>

        {/* Upload area */}
        <label className="press block cursor-pointer rounded-3xl border-2 border-dashed border-border bg-card p-6 text-center">
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => onPick(e.target.files?.[0] ?? null)}
          />
          {file ? (
            <div className="flex items-center gap-3 text-left">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  togglePreview();
                }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
              >
                {playing ? (
                  <Pause className="h-5 w-5" fill="currentColor" />
                ) : (
                  <Play className="h-5 w-5 translate-x-0.5" fill="currentColor" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDuration(duration)} · {(file.size / 1024).toFixed(0)} KB
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
                <Music2 className="h-6 w-6" />
              </span>
              <p className="text-sm font-medium">Ou escolha um arquivo</p>
              <p className="text-xs">MP3, WAV, M4A · até 10 MB</p>
            </div>
          )}
        </label>

        {/* Title */}
        <div>
          <label className="mb-1.5 block px-1 text-xs font-medium text-muted-foreground">
            NOME DO ÁUDIO
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Eita, lasqueira!"
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Character picker */}
        <div>
          <label className="mb-1.5 block px-1 text-xs font-medium text-muted-foreground">
            PERSONAGEM
          </label>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar">
            {personagens.data?.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPersonagemId(p.id)}
                className={`press shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                  personagemId === p.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground"
                }`}
              >
                {p.nome}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-3xl border border-border bg-card p-3">
            <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">
              CRIAR NOVO PERSONAGEM
            </p>
            <div className="flex items-center gap-3">
              <label className="press relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-secondary">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onPickFoto(e.target.files?.[0] ?? null)}
                />
                {novaFotoPreview ? (
                  <img
                    src={novaFotoPreview}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : novoNome ? (
                  <CharacterAvatar name={novoNome} size={56} />
                ) : (
                  <Camera className="h-5 w-5 text-muted-foreground" />
                )}
              </label>
              <input
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome do personagem"
                className="flex-1 rounded-2xl bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={criarPersonagem}
                disabled={!novoNome.trim() || criando}
                className="press rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                {criando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Criar"}
              </button>
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          type="button"
          onClick={submit}
          disabled={uploading || !file || !title.trim() || !personagemId}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-semibold text-primary-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> Enviando...
            </>
          ) : (
            <>
              <Upload className="h-5 w-5" /> Salvar áudio
            </>
          )}
        </button>
      </div>
    </AppShell>
  );
}
