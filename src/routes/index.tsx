import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CharacterAvatar } from "@/components/CharacterAvatar";
import { AudioCard } from "@/components/AudioCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zapsons — áudios divertidos para WhatsApp" },
      {
        name: "description",
        content:
          "Catálogo de áudios curtos e divertidos por personagem. Toque, favorite e envie no WhatsApp em segundos.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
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

  const recentes = useQuery({
    queryKey: ["audios", "recentes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao, personagem_id, personagens(nome)")
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader
        title="Zapsons"
        subtitle="Áudios divertidos para mandar no Zap"
        right={
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Sparkles className="h-5 w-5" />
          </span>
        }
      />

      {/* Personagens */}
      <section className="px-5">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Personagens</h2>
          <span className="text-xs text-muted-foreground">
            {personagens.data?.length ?? 0} no catálogo
          </span>
        </div>

        {personagens.isLoading ? (
          <div className="flex gap-3 overflow-x-auto no-scrollbar">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 w-24 shrink-0 animate-pulse rounded-3xl bg-muted"
              />
            ))}
          </div>
        ) : (
          <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 no-scrollbar">
            {personagens.data?.map((p) => (
              <Link
                key={p.id}
                to="/personagem/$id"
                params={{ id: p.id }}
                className="press flex w-24 shrink-0 flex-col items-center gap-2 rounded-3xl bg-card p-3 shadow-[var(--shadow-soft)]"
              >
                <CharacterAvatar name={p.nome} imageUrl={p.imagem_url} size={64} />
                <span className="line-clamp-2 text-center text-xs font-medium leading-tight">
                  {p.nome}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recentes */}
      <section className="mt-6 px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Adicionados recentemente</h2>
        </div>

        {recentes.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : recentes.data && recentes.data.length > 0 ? (
          <div className="space-y-3">
            {recentes.data.map((a) => (
              <AudioCard
                key={a.id}
                id={a.id}
                title={a.titulo}
                url={a.audio_url}
                duration={a.duracao}
                subtitle={(a.personagens as { nome: string } | null)?.nome}
              />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </section>
    </AppShell>
  );
}

function EmptyState() {
  return (
    <Link
      to="/upload"
      className="press flex items-center justify-between rounded-3xl border border-dashed border-border bg-card p-5"
    >
      <div>
        <p className="font-semibold">Nenhum áudio ainda</p>
        <p className="text-sm text-muted-foreground">
          Envie o primeiro áudio do seu catálogo
        </p>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  );
}
