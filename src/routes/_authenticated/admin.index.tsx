import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen, Music2, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [{ count: cats }, { count: sons }, top] = await Promise.all([
        supabase
          .from("personagens")
          .select("*", { count: "exact", head: true })
          .eq("is_global", true),
        supabase
          .from("audios")
          .select("*", { count: "exact", head: true })
          .eq("is_global", true),
        supabase
          .from("audios")
          .select("id, titulo, play_count, personagens(nome)")
          .eq("is_global", true)
          .order("play_count", { ascending: false })
          .limit(5),
      ]);
      return { cats: cats ?? 0, sons: sons ?? 0, top: top.data ?? [] };
    },
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/admin/categorias"
          className="press rounded-2xl border border-border bg-card p-4 transition hover:shadow-[var(--shadow-card)]"
        >
          <FolderOpen className="h-5 w-5 text-primary" />
          <p className="mt-3 text-2xl font-bold">{stats.data?.cats ?? 0}</p>
          <p className="text-xs text-muted-foreground">Categorias globais</p>
        </Link>
        <Link
          to="/admin/sons"
          className="press rounded-2xl border border-border bg-card p-4 transition hover:shadow-[var(--shadow-card)]"
        >
          <Music2 className="h-5 w-5 text-primary" />
          <p className="mt-3 text-2xl font-bold">{stats.data?.sons ?? 0}</p>
          <p className="text-xs text-muted-foreground">Sons globais</p>
        </Link>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold">Top 5 sons globais</h2>
        {stats.data?.top.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum som global ainda. Crie um na aba Sons.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {stats.data?.top.map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-bold">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{a.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {(a.personagens as { nome: string } | null)?.nome}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Play className="h-3 w-3" />
                  {a.play_count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
