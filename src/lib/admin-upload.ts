import { supabase } from "@/integrations/supabase/client";

export async function uploadGlobalFile(
  bucket: "audios" | "personagens",
  file: File,
  subfolder?: string,
): Promise<string> {
  const ext = file.name.split(".").pop() || "bin";
  const parts = ["global"];
  if (subfolder) parts.push(subfolder);
  parts.push(`${crypto.randomUUID()}.${ext}`);
  const path = parts.join("/");
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
