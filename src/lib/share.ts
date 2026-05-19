import { toast } from "sonner";

function pickExt(url: string, mime: string): string {
  const m = url.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  if (m) return m[1].toLowerCase();
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) return "m4a";
  return "mp3";
}

function safeName(title: string, ext: string) {
  const base = title.replace(/[^a-zA-Z0-9-_]+/g, "_").slice(0, 60) || "audio";
  return `${base}.${ext}`;
}

export async function shareAudioFile(url: string, title: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("fetch failed");
    const blob = await res.blob();
    const mime = blob.type || "audio/mpeg";
    const ext = pickExt(url, mime);
    const filename = safeName(title, ext);
    const file = new File([blob], filename, { type: mime });

    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };

    if (nav.canShare && nav.canShare({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title });
      toast.success("Compartilhado!");
      return;
    }

    // Fallback: download the file so the user can send it via WhatsApp
    const dl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = dl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(dl), 5000);
    toast.success("Áudio baixado — envie no WhatsApp");
  } catch (e) {
    if ((e as DOMException)?.name === "AbortError") return;
    console.error(e);
    toast.error("Não foi possível compartilhar");
  }
}

export function extractStoragePath(publicUrl: string, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = publicUrl.indexOf(marker);
  if (i === -1) return null;
  return decodeURIComponent(publicUrl.slice(i + marker.length).split("?")[0]);
}
