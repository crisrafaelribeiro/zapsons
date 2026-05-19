import { LogOut } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function LogoutButton() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const logout = async () => {
    await supabase.auth.signOut();
    qc.clear();
    navigate({ to: "/login" });
  };

  return (
    <button
      onClick={logout}
      aria-label="Sair"
      className="press flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-foreground"
    >
      <LogOut className="h-5 w-5" />
    </button>
  );
}
