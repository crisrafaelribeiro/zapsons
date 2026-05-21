import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Flame, ShieldCheck, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, PageHeader } from "@/components/AppShell";
import { CharacterAvatar } from "@/components/CharacterAvatar";
import { AudioCard } from "@/components/AudioCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/LogoutButton";
import { UserBadge } from "@/components/UserBadge";
import { useIsAdmin } from "@/hooks/use-is-admin";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "ZapSons — áudios dos brusques para WhatsApp" },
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
  const { isAdmin } = useIsAdmin();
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

  const ranking = useQuery({
    queryKey: ["audios", "ranking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao, play_count, personagens(nome)")
        .order("play_count", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  const trending = useQuery({
    queryKey: ["audios", "trending"],
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("audios")
        .select("id, titulo, audio_url, duracao, personagem_id, last_played_at, personagens(nome)")
        .gte("last_played_at", since)
        .order("last_played_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <PageHeader
        title="ZapSons"
        subtitle="Áudios dos brusques pra mandar no Zap"
        right={
          <div className="flex items-center gap-2">
            <UserBadge />
            {isAdmin && (
              <Link
                to="/admin"
                className="press flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-foreground"
                aria-label="Admin"
              >
                <ShieldCheck className="h-4 w-4" />
              </Link>
            )}
            <ThemeToggle />
            <LogoutButton />
          </div>
        }
      />

      {/* Brusques */}
      <section className="px-5">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Brusques 🤪</h2>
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

      {/* Ranking */}
      {ranking.data && ranking.data.length > 0 && (
        <section className="mt-6 px-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Trophy className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-semibold">Top 5 mais tocados</h2>
          </div>
          <div className="space-y-3">
            {ranking.data.map((a, i) => (
              <div key={a.id} className="relative">
                <span className="absolute -left-1 -top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-[var(--shadow-soft)]">
                  {i + 1}
                </span>
                <AudioCard
                  id={a.id}
                  title={a.titulo}
                  url={a.audio_url}
                  duration={a.duracao}
                  subtitle={`${(a.personagens as { nome: string } | null)?.nome ?? ""} · ${a.play_count} plays`}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trending */}
      {trending.data && trending.data.length > 0 && (
        <section className="mt-6 px-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
              <Flame className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-semibold">Em alta esta semana</h2>
          </div>
          <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 no-scrollbar">
            {trending.data.map((a) => (
              <Link
                key={a.id}
                to="/personagem/$id"
                params={{ id: a.personagem_id }}
                className="press flex w-44 shrink-0 flex-col gap-2 rounded-3xl bg-card p-3 shadow-[var(--shadow-soft)]"
              >
                <div className="flex h-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-accent/40">
                  <Flame className="h-8 w-8 text-primary" />
                </div>
                <p className="line-clamp-1 text-sm font-semibold">{a.titulo}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {(a.personagens as { nome: string } | null)?.nome}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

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
