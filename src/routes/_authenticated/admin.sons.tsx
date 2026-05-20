import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uploadGlobalFile } from "@/lib/admin-upload";
import { extractStoragePath } from "@/lib/share";
import { formatDuration } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

const ACCEPTED = /\.(mp3|wav|ogg|m4a|aac|webm)$/i;
const MAX_SIZE = 10 * 1024 * 1024;

export const Route = createFileRoute("/_authenticated/admin/sons")({
  component: AdminSons,
});

type Som = {
  id: string;
  titulo: string;
  audio_url: string;
  duracao: number | null;
  ativo: boolean;
  personagem_id: string;
  play_count: number;
  tags: string[];
  personagens: { nome: string } | null;
};

function AdminSons() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Som | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const cats = useQuery({
    queryKey: ["admin", "categorias", "lite"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("personagens")
        .select("id, nome")
        .eq("is_global", true)
        .order("nome");
      if (error) throw error;
      return data;
    },
  });

  const list = useQuery({
    queryKey: ["admin", "sons", catFilter],
    queryFn: async () => {
      let qb = supabase
        .from("audios")
        .select(
          "id, titulo, audio_url, duracao, ativo, personagem_id, play_count, tags, personagens(nome)",
        )
        .eq("is_global", true)
        .order("created_at", { ascending: false });
      if (catFilter) qb = qb.eq("personagem_id", catFilter);
      const { data, error } = await qb;
      if (error) throw error;
      return data as Som[];
    },
  });

  const filtered = (list.data ?? []).filter((s) => {
    const t = q.toLowerCase();
    return (
      s.titulo.toLowerCase().includes(t) ||
      (s.personagens?.nome.toLowerCase().includes(t) ?? false) ||
      s.tags.some((tag) => tag.toLowerCase().includes(t))
    );
  });

  const togglePreview = (id: string, url: string) => {
    if (audioRef.current && previewing === id) {
      audioRef.current.pause();
      audioRef.current = null;
      setPreviewing(null);
      return;
    }
    audioRef.current?.pause();
    const a = new Audio(url);
    a.addEventListener("ended", () => setPreviewing(null));
    a.play();
    audioRef.current = a;
    setPreviewing(id);
  };

  const toggleAtivo = async (s: Som) => {
    const { error } = await supabase
      .from("audios")
      .update({ ativo: !s.ativo })
      .eq("id", s.id);
    if (error) toast.error("Erro");
    qc.invalidateQueries({ queryKey: ["admin", "sons"] });
  };

  const doDelete = async () => {
    if (!delId) return;
    const target = list.data?.find((s) => s.id === delId);
    if (target) {
      const p = extractStoragePath(target.audio_url, "audios");
      if (p) await supabase.storage.from("audios").remove([p]);
    }
    const { error } = await supabase.from("audios").delete().eq("id", delId);
    if (error) toast.error("Erro ao excluir");
    else toast.success("Som excluído");
    setDelId(null);
    qc.invalidateQueries({ queryKey: ["admin", "sons"] });
    qc.invalidateQueries({ queryKey: ["audios"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar som..."
          className="w-full rounded-2xl bg-card px-4 py-2.5 text-sm outline-none ring-1 ring-border focus:ring-2 focus:ring-primary sm:max-w-xs"
        />
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-2xl bg-card px-3 py-2.5 text-sm ring-1 ring-border"
        >
          <option value="">Todas categorias</option>
          {cats.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="press ml-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Novo som
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {list.isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Nenhum som encontrado.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((s) => (
              <li key={s.id} className="flex items-center gap-3 p-3">
                <button
                  onClick={() => togglePreview(s.id, s.audio_url)}
                  className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
                  aria-label="Ouvir"
                >
                  {previewing === s.id ? (
                    <Pause className="h-4 w-4" fill="currentColor" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5" fill="currentColor" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{s.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.personagens?.nome ?? "—"} · {formatDuration(s.duracao)} ·{" "}
                    {s.play_count} plays
                  </p>
                </div>
                <Switch
                  checked={s.ativo}
                  onCheckedChange={() => toggleAtivo(s)}
                  aria-label="Ativo"
                />
                <button
                  onClick={() => {
                    setEditing(s);
                    setOpen(true);
                  }}
                  className="press h-8 w-8 rounded-full hover:bg-secondary"
                  aria-label="Editar"
                >
                  <Pencil className="mx-auto h-4 w-4" />
                </button>
                <button
                  onClick={() => setDelId(s.id)}
                  className="press h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"
                  aria-label="Excluir"
                >
                  <Trash2 className="mx-auto h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <SomForm
        open={open}
        onOpenChange={setOpen}
        editing={editing}
        categorias={cats.data ?? []}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ["admin", "sons"] });
          qc.invalidateQueries({ queryKey: ["audios"] });
        }}
      />

      <AlertDialog open={!!delId} onOpenChange={(o) => !o && setDelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir som?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={doDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SomForm({
  open,
  onOpenChange,
  editing,
  categorias,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Som | null;
  categorias: { id: string; nome: string }[];
  onSaved: () => void;
}) {
  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tagsStr, setTagsStr] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitulo(editing.titulo);
      setCategoria(editing.personagem_id);
      setTagsStr(editing.tags.join(", "));
      setAtivo(editing.ativo);
      setFiles([]);
    } else {
      setTitulo("");
      setCategoria(categorias[0]?.id ?? "");
      setTagsStr("");
      setAtivo(true);
      setFiles([]);
    }
  }, [open, editing, categorias]);

  const onPick = (list: FileList | null) => {
    if (!list) return;
    const valid: File[] = [];
    for (const f of Array.from(list)) {
      if (!ACCEPTED.test(f.name) && !f.type.startsWith("audio/")) {
        toast.error(`${f.name}: formato inválido`);
        continue;
      }
      if (f.size > MAX_SIZE) {
        toast.error(`${f.name}: maior que 10MB`);
        continue;
      }
      valid.push(f);
    }
    setFiles((prev) => (editing ? valid.slice(0, 1) : [...prev, ...valid]));
  };

  const getDuration = (f: File) =>
    new Promise<number | null>((resolve) => {
      const a = new Audio(URL.createObjectURL(f));
      a.addEventListener("loadedmetadata", () =>
        resolve(isFinite(a.duration) ? a.duration : null),
      );
      a.addEventListener("error", () => resolve(null));
    });

  const save = async () => {
    if (!categoria) return toast.error("Selecione uma categoria");
    if (!editing && files.length === 0) return toast.error("Envie ao menos um áudio");
    if (editing && !titulo.trim()) return toast.error("Título obrigatório");

    setBusy(true);
    try {
      const tags = tagsStr
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const { data: u } = await supabase.auth.getUser();

      if (editing) {
        let audio_url = editing.audio_url;
        let duracao = editing.duracao;
        if (files[0]) {
          audio_url = await uploadGlobalFile("audios", files[0], categoria);
          duracao = await getDuration(files[0]);
          const old = extractStoragePath(editing.audio_url, "audios");
          if (old) await supabase.storage.from("audios").remove([old]);
        }
        const { error } = await supabase
          .from("audios")
          .update({
            titulo: titulo.trim(),
            personagem_id: categoria,
            tags,
            ativo,
            audio_url,
            duracao,
          })
          .eq("id", editing.id);
        if (error) throw error;
        toast.success("Som atualizado");
      } else {
        for (const f of files) {
          const url = await uploadGlobalFile("audios", f, categoria);
          const dur = await getDuration(f);
          const titleForFile =
            files.length === 1 && titulo.trim()
              ? titulo.trim()
              : f.name.replace(/\.[^.]+$/, "");
          const { error } = await supabase.from("audios").insert({
            titulo: titleForFile,
            personagem_id: categoria,
            audio_url: url,
            duracao: dur,
            tags,
            ativo,
            is_global: true,
            user_id: u.user?.id ?? null,
          });
          if (error) throw error;
        }
        toast.success(`${files.length} som(ns) enviados`);
      }
      onSaved();
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar som" : "Novo som"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onPick(e.dataTransfer.files);
            }}
            className={`press block cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
              dragging ? "border-primary bg-primary/5" : "border-border bg-secondary/30"
            }`}
          >
            <input
              type="file"
              accept="audio/*"
              multiple={!editing}
              className="hidden"
              onChange={(e) => onPick(e.target.files)}
            />
            <Music2 className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">
              {files.length > 0
                ? `${files.length} arquivo(s) selecionado(s)`
                : editing
                  ? "Trocar arquivo (opcional)"
                  : "Arraste ou clique para enviar"}
            </p>
            <p className="text-xs text-muted-foreground">
              MP3, WAV, M4A · até 10 MB · {editing ? "1 arquivo" : "múltiplos"}
            </p>
          </label>

          {!editing && files.length > 1 && (
            <p className="text-xs text-muted-foreground">
              Múltiplos arquivos: os nomes dos arquivos serão usados como título.
            </p>
          )}

          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={editing ? "Título" : "Título (opcional p/ múltiplos)"}
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />

          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-sm outline-none"
          >
            <option value="">Selecione uma categoria</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>

          <input
            value={tagsStr}
            onChange={(e) => setTagsStr(e.target.value)}
            placeholder="Tags separadas por vírgula"
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />

          <label className="flex items-center gap-2 text-sm">
            <Switch checked={ativo} onCheckedChange={setAtivo} /> Ativo
          </label>
        </div>
        <DialogFooter>
          <button
            onClick={() => onOpenChange(false)}
            className="press rounded-2xl bg-secondary px-4 py-2.5 text-sm"
          >
            Cancelar
          </button>
          <button
            onClick={save}
            disabled={busy}
            className="press inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}{" "}
            Salvar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
