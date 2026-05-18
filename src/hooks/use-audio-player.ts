import { useEffect, useRef, useState } from "react";

// Global singleton so only one audio plays at a time
let currentAudio: HTMLAudioElement | null = null;
let currentId: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function useAudioPlayer(id: string, url: string) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const update = () => {
      const isActive = currentId === id && currentAudio && !currentAudio.paused;
      setPlaying(!!isActive);
      if (!isActive) setProgress(0);
    };
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, [id]);

  const toggle = () => {
    if (currentId === id && currentAudio && !currentAudio.paused) {
      currentAudio.pause();
      notify();
      return;
    }
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    const a = new Audio(url);
    audioRef.current = a;
    currentAudio = a;
    currentId = id;

    a.addEventListener("timeupdate", () => {
      if (a.duration) setProgress(a.currentTime / a.duration);
    });
    a.addEventListener("ended", () => {
      setProgress(0);
      notify();
    });
    a.play().catch(() => {});
    notify();
  };

  return { playing, progress, toggle };
}
