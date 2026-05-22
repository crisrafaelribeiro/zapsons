import { Link } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { useIsAdmin } from "@/hooks/use-is-admin";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useIsAdmin();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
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
        <Link
          to="/"
          className="press rounded-2xl bg-secondary px-5 py-3 text-sm font-medium"
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
