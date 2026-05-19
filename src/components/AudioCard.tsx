import { Heart, MoreVertical, Pause, Pencil, Play, Share2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { formatDuration } from "@/lib/format";
import { isFavorite, toggleFavorite } from "@/lib/favorites";
import { supabase } from "@/integrations/supabase/client";
import { extractStoragePath, shareAudioFile } from "@/lib/share";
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

interface Props {
  id: string;
  title: string;
  url: string;
  duration?: number | null;
  subtitle?: string;
}

export function AudioCard({ id, title, url, duration, subtitle }: Props) {
  const { playing, progress, toggle: toggleInternal } = useAudioPlayer(id, url);
  const [fav, setFav] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [newTitle, setNewTitle] = useState(title);
  const [busy, setBusy] = useState(false);
  const countedRef = useRef(false);
  const qc = useQueryClient();

  useEffect(() => {
    setFav(isFavorite(id));
    const onChange = () => setFav(isFavorite(id));
    window.addEventListener("favorites:changed", onChange);
    return () => window.removeEventListener("favorites:changed", onChange);
  }, [id]);

  const toggle = () => {
    const wasPlaying = playing;
    toggleInternal();
    if (!wasPlaying && !countedRef.current) {
      countedRef.current = true;
      supabase.rpc("increment_audio_play", { audio_id: id }).then(({ error }) => {
        if (error) countedRef.current = false;
      });
    }
  };

  const share = () => shareAudioFile(url, title);

  const handleFav = () => {
    toggleFavorite(id);
    toast(fav ? "Removido dos favoritos" : "Adicionado aos favoritos");
  };

  const saveTitle = async () => {
    if (!newTitle.trim() || newTitle === title) {
      setEditOpen(false);
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("audios")
      .update({ titulo: newTitle.trim() })
      .eq("id", id);
    setBusy(false);
    if (error) return toast.error("Erro ao salvar");
    toast.success("Áudio atualizado");
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["audios"] });
    qc.invalidateQueries({ queryKey: ["personagem"] });
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      const path = extractStoragePath(url, "audios");
      if (path) {
        await supabase.storage.from("audios").remove([path]);
      }
      const { error } = await supabase.from("audios").delete().eq("id", id);
      if (error) throw error;
      toast.success("Áudio excluído");
      qc.invalidateQueries({ queryKey: ["audios"] });
      qc.invalidateQueries({ queryKey: ["personagem"] });
    } catch (e) {
      console.error(e);
      toast.error("Erro ao excluir");
    } finally {
      setBusy(false);
      setConfirmDel(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <div
        className="absolute inset-y-0 left-0 bg-primary/10 transition-[width] duration-150"
        style={{ width: `${progress * 100}%` }}
        aria-hidden
      />
      <div className="relative flex items-center gap-3">
        <button
          onClick={toggle}
          className="press flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
          aria-label={playing ? "Pausar" : "Tocar"}
        >
          {playing ? (
            <Pause className="h-6 w-6" fill="currentColor" />
          ) : (
            <Play className="h-6 w-6 translate-x-0.5" fill="currentColor" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{title}</p>
          <p className="truncate text-sm text-muted-foreground">
            {subtitle ? `${subtitle} · ` : ""}
            {formatDuration(duration)}
          </p>
        </div>

        <button
          onClick={handleFav}
          className="press flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          aria-label="Favoritar"
        >
          <Heart className={`h-5 w-5 ${fav ? "fill-destructive text-destructive" : ""}`} />
        </button>

        <button
          onClick={share}
          className="press flex h-9 w-9 items-center justify-center rounded-full bg-success/15 text-success"
          aria-label="Compartilhar"
        >
          <Share2 className="h-4 w-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="press flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
              aria-label="Opções"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => { setNewTitle(title); setEditOpen(true); }}>
              <Pencil className="mr-2 h-4 w-4" /> Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setConfirmDel(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar áudio</DialogTitle>
          </DialogHeader>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-primary"
            placeholder="Nome do áudio"
          />
          <DialogFooter>
            <button
              onClick={() => setEditOpen(false)}
              className="press rounded-2xl bg-secondary px-4 py-2.5 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={saveTitle}
              disabled={busy}
              className="press rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              Salvar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir áudio?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O arquivo será removido para sempre.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={doDelete}
              disabled={busy}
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
