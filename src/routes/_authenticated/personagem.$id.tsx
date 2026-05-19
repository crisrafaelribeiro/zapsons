import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { AudioCard } from "@/components/AudioCard";
import { CharacterAvatar } from "@/components/CharacterAvatar";

export const Route = createFileRoute("/_authenticated/personagem/$id")({
  component: CharacterPage,
});

function CharacterPage() {
  const { id } = Route.useParams();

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

  return (
    <AppShell>
      <div className="px-5 pt-4">
        <Link
          to="/"
          className="press inline-flex items-center gap-1 text-sm font-medium text-primary"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar
        </Link>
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
    </AppShell>
  );
}
