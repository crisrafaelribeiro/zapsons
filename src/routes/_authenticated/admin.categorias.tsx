import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CharacterAvatar } from "@/components/CharacterAvatar";
import { uploadGlobalFile } from "@/lib/admin-upload";
import { extractStoragePath } from "@/lib/share";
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

const MAX_IMG = 4 * 1024 * 1024;

export const Route = createFileRoute("/_authenticated/admin/categorias")({
  component: AdminCategorias,
});

type Categoria = {
  id: string;
  nome: string;
  descricao: string | null;
  imagem_url: string | null;
  ativo: boolean;
  ordem: number;
};

function AdminCategorias() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Categoria | null>(null);
  const [open, setOpen] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ["admin", "categorias"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("personagens")
        .select("id, nome, descricao, imagem_url, ativo, ordem")
        .eq("is_global", true)
        .order("ordem", { ascending: true })
        .order("nome", { ascending: true });
      if (error) throw error;
      return data as Categoria[];
    },
  });

  const filtered = (list.data ?? []).filter((c) =>
    c.nome.toLowerCase().includes(q.toLowerCase()),
  );

  const toggleAtivo = async (c: Categoria) => {
    const { error } = await supabase
      .from("personagens")
      .update({ ativo: !c.ativo })
      .eq("id", c.id);
    if (error) return toast.error("Erro ao atualizar");
    qc.invalidateQueries({ queryKey: ["admin", "categorias"] });
  };

  const move = async (c: Categoria, dir: -1 | 1) => {
    const newOrdem = Math.max(0, c.ordem + dir);
    const { error } = await supabase
      .from("personagens")
      .update({ ordem: newOrdem })
      .eq("id", c.id);
    if (error) return toast.error("Erro ao reordenar");
    qc.invalidateQueries({ queryKey: ["admin", "categorias"] });
  };

  const doDelete = async () => {
    if (!delId) return;
    const target = list.data?.find((c) => c.id === delId);
    // delete audios + storage
    const { data: aud } = await supabase
      .from("audios")
      .select("id, audio_url")
      .eq("personagem_id", delId)
      .eq("is_global", true);
    if (aud?.length) {
      const paths = aud
        .map((a) => extractStoragePath(a.audio_url, "audios"))
        .filter((p): p is string => !!p);
      if (paths.length) await supabase.storage.from("audios").remove(paths);
      await supabase.from("audios").delete().eq("personagem_id", delId);
    }
    if (target?.imagem_url) {
      const p = extractStoragePath(target.imagem_url, "personagens");
      if (p) await supabase.storage.from("personagens").remove([p]);
    }
    const { error } = await supabase.from("personagens").delete().eq("id", delId);
    if (error) toast.error("Erro ao excluir");
    else toast.success("Categoria excluída");
    setDelId(null);
    qc.invalidateQueries({ queryKey: ["admin", "categorias"] });
    qc.invalidateQueries({ queryKey: ["personagens"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar categoria..."
          className="w-full rounded-2xl bg-card px-4 py-2.5 text-sm outline-none ring-1 ring-border focus:ring-2 focus:ring-primary sm:max-w-xs"
        />
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="press inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Nova categoria
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {list.isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Nenhuma categoria.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 p-3"
              >
                <CharacterAvatar name={c.nome} imageUrl={c.imagem_url} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.nome}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.descricao || "—"} · ordem {c.ordem}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => move(c, -1)}
                    className="press h-8 w-8 rounded-full hover:bg-secondary"
                    aria-label="Subir"
                  >
                    <ArrowUp className="mx-auto h-4 w-4" />
                  </button>
                  <button
                    onClick={() => move(c, 1)}
                    className="press h-8 w-8 rounded-full hover:bg-secondary"
                    aria-label="Descer"
                  >
                    <ArrowDown className="mx-auto h-4 w-4" />
                  </button>
                  <Switch
                    checked={c.ativo}
                    onCheckedChange={() => toggleAtivo(c)}
                    aria-label="Ativo"
                  />
                  <button
                    onClick={() => {
                      setEditing(c);
                      setOpen(true);
                    }}
                    className="press h-8 w-8 rounded-full hover:bg-secondary"
                    aria-label="Editar"
                  >
                    <Pencil className="mx-auto h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDelId(c.id)}
                    className="press h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"
                    aria-label="Excluir"
                  >
                    <Trash2 className="mx-auto h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CategoriaForm
        open={open}
        onOpenChange={setOpen}
        editing={editing}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ["admin", "categorias"] });
          qc.invalidateQueries({ queryKey: ["personagens"] });
        }}
      />

      <AlertDialog open={!!delId} onOpenChange={(o) => !o && setDelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
            <AlertDialogDescription>
              Todos os áudios globais desta categoria também serão removidos.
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

function CategoriaForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Categoria | null;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [ordem, setOrdem] = useState(0);
  const [ativo, setAtivo] = useState(true);
  const [foto, setFoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // reset when opening
  useState(() => undefined);
  if (open && nome === "" && editing) {
    setNome(editing.nome);
    setDescricao(editing.descricao ?? "");
    setOrdem(editing.ordem);
    setAtivo(editing.ativo);
    setPreview(editing.imagem_url);
  }

  const reset = () => {
    setNome("");
    setDescricao("");
    setOrdem(0);
    setAtivo(true);
    setFoto(null);
    setPreview(null);
  };

  const onPick = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Envie uma imagem");
    if (f.size > MAX_IMG) return toast.error("Imagem maior que 4MB");
    setFoto(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    if (!nome.trim()) return toast.error("Nome obrigatório");
    setBusy(true);
    try {
      let imagem_url = editing?.imagem_url ?? null;
      if (foto) {
        imagem_url = await uploadGlobalFile("personagens", foto);
        if (editing?.imagem_url) {
          const p = extractStoragePath(editing.imagem_url, "personagens");
          if (p) await supabase.storage.from("personagens").remove([p]);
        }
      }
      const { data: u } = await supabase.auth.getUser();
      const payload = {
        nome: nome.trim(),
        descricao: descricao.trim() || null,
        ordem,
        ativo,
        imagem_url,
      };
      if (editing) {
        const { error } = await supabase
          .from("personagens")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("personagens").insert({
          ...payload,
          is_global: true,
          user_id: u.user?.id ?? null,
        });
        if (error) throw error;
      }
      toast.success(editing ? "Categoria atualizada" : "Categoria criada");
      onSaved();
      reset();
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      toast.error("Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <label className="press relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-secondary">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPick(e.target.files?.[0] ?? null)}
              />
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <Camera className="h-5 w-5 text-muted-foreground" />
              )}
            </label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome"
              className="flex-1 rounded-2xl bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full resize-none rounded-2xl bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex items-center gap-3">
            <label className="flex-1 text-xs font-medium text-muted-foreground">
              Ordem
              <input
                type="number"
                value={ordem}
                onChange={(e) => setOrdem(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-2xl bg-secondary px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={ativo} onCheckedChange={setAtivo} /> Ativo
            </label>
          </div>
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
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
