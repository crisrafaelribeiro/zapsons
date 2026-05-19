import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ChevronLeft, Loader2, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { AudioCard } from "@/components/AudioCard";
import { CharacterAvatar } from "@/components/CharacterAvatar";
import { extractStoragePath } from "@/lib/share";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MAX_IMG = 4 * 1024 * 1024;

export const Route = createFileRoute("/_authenticated/personagem/$id")({
  component: CharacterPage,
});

function CharacterPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const personagem = useQuery({
    queryKey: ["personagem", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("personagens")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const audios = useQuery({
    queryKey: ["audios", "por-personagem", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao")
        .eq("personagem_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const openEdit = () => {
    setNome(personagem.data?.nome ?? "");
    setFoto(null);
    setFotoPreview(null);
    setEditOpen(true);
  };

  const onPickFoto = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Envie uma imagem");
    if (f.size > MAX_IMG) return toast.error("Imagem maior que 4MB");
    setFoto(f);
    setFotoPreview(URL.createObjectURL(f));
  };

  const saveEdit = async () => {
    if (!nome.trim()) return;
    setBusy(true);
    try {
      let imagem_url = personagem.data?.imagem_url ?? null;
      if (foto) {
        const { data: u } = await supabase.auth.getUser();
        const userId = u.user?.id;
        if (!userId) throw new Error("not logged in");
        const ext = foto.name.split(".").pop() || "jpg";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("personagens")
          .upload(path, foto, { contentType: foto.type, upsert: false });
        if (upErr) throw upErr;
        // remove old image
        const oldPath = personagem.data?.imagem_url
          ? extractStoragePath(personagem.data.imagem_url, "personagens")
          : null;
        if (oldPath) await supabase.storage.from("personagens").remove([oldPath]);
        imagem_url = supabase.storage.from("personagens").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase
        .from("personagens")
        .update({ nome: nome.trim(), imagem_url })
        .eq("id", id);
      if (error) throw error;
      toast.success("Personagem atualizado");
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["personagem", id] });
      qc.invalidateQueries({ queryKey: ["personagens"] });
    } catch (e) {
      console.error(e);
      toast.error("Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      // Delete all audio files + records
      const { data: list } = await supabase
        .from("audios")
        .select("id, audio_url")
        .eq("personagem_id", id);
      if (list && list.length) {
        const paths = list
          .map((a) => extractStoragePath(a.audio_url, "audios"))
          .filter((p): p is string => !!p);
        if (paths.length) await supabase.storage.from("audios").remove(paths);
        await supabase.from("audios").delete().eq("personagem_id", id);
      }
      // Delete avatar
      const imgPath = personagem.data?.imagem_url
        ? extractStoragePath(personagem.data.imagem_url, "personagens")
        : null;
      if (imgPath) await supabase.storage.from("personagens").remove([imgPath]);

      const { error } = await supabase.from("personagens").delete().eq("id", id);
      if (error) throw error;
      toast.success("Personagem excluído");
      qc.invalidateQueries({ queryKey: ["personagens"] });
      qc.invalidateQueries({ queryKey: ["audios"] });
      navigate({ to: "/" });
    } catch (e) {
      console.error(e);
      toast.error("Erro ao excluir");
    } finally {
      setBusy(false);
      setDelOpen(false);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between px-5 pt-4">
        <Link
          to="/"
          className="press inline-flex items-center gap-1 text-sm font-medium text-primary"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="press flex h-9 w-9 items-center justify-center rounded-full bg-secondary"
              aria-label="Opções do personagem"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={openEdit}>
              <Pencil className="mr-2 h-4 w-4" /> Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setDelOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <header className="flex flex-col items-center gap-3 px-5 pb-4 pt-6 text-center">
        <CharacterAvatar
          name={personagem.data?.nome ?? "?"}
          imageUrl={personagem.data?.imagem_url}
          size={88}
        />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {personagem.data?.nome ?? "..."}
          </h1>
          <p className="text-sm text-muted-foreground">
            {audios.data?.length ?? 0} áudios
          </p>
        </div>
      </header>

      <section className="px-5">
        {audios.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : audios.data && audios.data.length > 0 ? (
          <div className="space-y-3">
            {audios.data.map((a) => (
              <AudioCard
                key={a.id}
                id={a.id}
                title={a.titulo}
                url={a.audio_url}
                duration={a.duracao}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhum áudio neste personagem ainda.
          </div>
        )}
      </section>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar personagem</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-3">
            <label className="press relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-secondary">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickFoto(e.target.files?.[0] ?? null)}
              />
              {fotoPreview ? (
                <img src={fotoPreview} alt="" className="h-full w-full object-cover" />
              ) : personagem.data?.imagem_url ? (
                <img
                  src={personagem.data.imagem_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <Camera className="h-5 w-5 text-muted-foreground" />
              )}
            </label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome"
              className="flex-1 rounded-2xl bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <DialogFooter>
            <button
              onClick={() => setEditOpen(false)}
              className="press rounded-2xl bg-secondary px-4 py-2.5 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={saveEdit}
              disabled={busy || !nome.trim()}
              className="press flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={delOpen} onOpenChange={setDelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir personagem?</AlertDialogTitle>
            <AlertDialogDescription>
              Todos os áudios deste personagem também serão removidos. Esta ação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={doDelete}
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
