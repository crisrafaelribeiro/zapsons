import { Link } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useIsAdmin();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    const claim = async () => {
      setBusy(true);
      const { data, error } = await supabase.rpc("claim_admin_if_none");
      setBusy(false);
      if (error) return toast.error("Erro ao reivindicar admin");
      if (data) {
        toast.success("Você agora é administrador");
        qc.invalidateQueries({ queryKey: ["is-admin"] });
      } else {
        toast.error("Já existe um administrador no sistema");
      }
    };
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
          <ShieldCheck className="h-7 w-7 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Área administrativa</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Apenas administradores podem acessar.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={claim}
            disabled={busy}
            className="press rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy ? "..." : "Reivindicar admin (1º acesso)"}
          </button>
          <Link
            to="/"
            className="press rounded-2xl bg-secondary px-5 py-3 text-sm font-medium"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
