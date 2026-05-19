import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/AppShell";
import { AudioCard } from "@/components/AudioCard";

export const Route = createFileRoute("/_authenticated/buscar")({
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");

  const all = useQuery({
    queryKey: ["audios", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao, personagens(nome)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all.data ?? [];
    return (all.data ?? []).filter((a) => {
      const nome = (a.personagens as { nome: string } | null)?.nome ?? "";
      return (
        a.titulo.toLowerCase().includes(t) || nome.toLowerCase().includes(t)
      );
    });
  }, [all.data, q]);

  return (
    <AppShell>
      <PageHeader title="Buscar" subtitle="Encontre áudios e personagens" />
      <div className="px-5">
        <div className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar..."
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <section className="mt-4 space-y-3 px-5">
        {filtered.length === 0 && q && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nada encontrado para "{q}"
          </p>
        )}
        {filtered.map((a) => (
          <AudioCard
            key={a.id}
            id={a.id}
            title={a.titulo}
            url={a.audio_url}
            duration={a.duracao}
            subtitle={(a.personagens as { nome: string } | null)?.nome}
          />
        ))}
      </section>
    </AppShell>
  );
}
