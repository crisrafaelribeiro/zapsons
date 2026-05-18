import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "stopped";

function pickMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const t of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) return t;
  }
  return "audio/webm";
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const resolveRef = useRef<((file: File | null) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    mediaRef.current = null;
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
        const file = new File([blob], `gravacao-${Date.now()}.${ext}`, { type: mimeType });
        cleanup();
        setState("stopped");
        resolveRef.current?.(file);
        resolveRef.current = null;
      };
      mr.start();
      startedAtRef.current = Date.now();
      setElapsed(0);
      timerRef.current = window.setInterval(() => {
        setElapsed((Date.now() - startedAtRef.current) / 1000);
      }, 100);
      setState("recording");
    } catch (e) {
      console.error(e);
      setError("Permissão de microfone negada");
      setState("idle");
    }
  }, [cleanup]);

  const stop = useCallback((): Promise<File | null> => {
    return new Promise((resolve) => {
      if (!mediaRef.current || mediaRef.current.state === "inactive") {
        resolve(null);
        return;
      }
      resolveRef.current = resolve;
      mediaRef.current.stop();
    });
  }, []);

  const cancel = useCallback(() => {
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      resolveRef.current?.(null);
      resolveRef.current = null;
      try {
        mediaRef.current.stop();
      } catch {
        // noop
      }
    }
    cleanup();
    setState("idle");
    setElapsed(0);
  }, [cleanup]);

  return { state, elapsed, error, start, stop, cancel };
}
