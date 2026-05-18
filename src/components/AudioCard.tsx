import { Heart, Pause, Play, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { formatDuration } from "@/lib/format";
import { isFavorite, toggleFavorite } from "@/lib/favorites";
import { supabase } from "@/integrations/supabase/client";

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
  const countedRef = useRef(false);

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

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          text: `🔊 ${title}`,
          url,
        });
      } else {
        const wa = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
        window.open(wa, "_blank");
      }
      toast.success("Compartilhado!");
    } catch {
      // user canceled
    }
  };

  const handleFav = () => {
    toggleFavorite(id);
    toast(fav ? "Removido dos favoritos" : "Adicionado aos favoritos");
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
          className="press flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          aria-label="Favoritar"
        >
          <Heart className={`h-5 w-5 ${fav ? "fill-destructive text-destructive" : ""}`} />
        </button>

        <button
          onClick={share}
          className="press flex h-10 w-10 items-center justify-center rounded-full bg-success/15 text-success"
          aria-label="Compartilhar no WhatsApp"
        >
          <Share2 className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
