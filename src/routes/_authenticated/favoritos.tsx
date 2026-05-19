import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/AppShell";
import { AudioCard } from "@/components/AudioCard";
import { getFavorites } from "@/lib/favorites";

export const Route = createFileRoute("/_authenticated/favoritos")({
  component: FavoritesPage,
});

function FavoritesPage() {
  const [favs, setFavs] = useState<string[]>([]);

  useEffect(() => {
    setFavs(getFavorites());
    const onChange = () => setFavs(getFavorites());
    window.addEventListener("favorites:changed", onChange);
    return () => window.removeEventListener("favorites:changed", onChange);
  }, []);

  const audios = useQuery({
    queryKey: ["audios", "favs", favs],
    enabled: favs.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao, personagens(nome)")
        .in("id", favs);
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader title="Favoritos" subtitle="Seus áudios salvos" />
      <section className="space-y-3 px-5">
        {favs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border p-10 text-center">
            <Heart className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Toque no coração de um áudio para salvá-lo aqui.
            </p>
          </div>
        ) : (
          (audios.data ?? []).map((a) => (
            <AudioCard
              key={a.id}
              id={a.id}
              title={a.titulo}
              url={a.audio_url}
              duration={a.duracao}
              subtitle={(a.personagens as { nome: string } | null)?.nome}
            />
          ))
        )}
      </section>
    </AppShell>
  );
}
