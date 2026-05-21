import { LogOut } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { characterColor, characterInitials } from "@/lib/format";

function getDisplayName(user: ReturnType<typeof useAuth>["user"]) {
  if (!user) return "";
  const m = user.user_metadata ?? {};
  return (
    (m.full_name as string) ||
    (m.name as string) ||
    (m.user_name as string) ||
    user.email ||
    ""
  );
}

function getAvatarUrl(user: ReturnType<typeof useAuth>["user"]) {
  if (!user) return null;
  const m = user.user_metadata ?? {};
  return (m.avatar_url as string) || (m.picture as string) || null;
}

export function UserBadge() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const name = getDisplayName(user);
  const avatar = getAvatarUrl(user);
  const initials = characterInitials(name || "?");
  const bg = characterColor(name || "user");

  const logout = async () => {
    setOpen(false);
    await supabase.auth.signOut();
    qc.clear();
    navigate({ to: "/login" });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          aria-label="Conta do usuário"
          className="press flex h-10 w-10 items-center justify-center overflow-hidden rounded-full shadow-[var(--shadow-soft)]"
          style={
            avatar && !imgError
              ? undefined
              : {
                  background: `linear-gradient(135deg, ${bg}, color-mix(in oklab, ${bg} 60%, black))`,
                }
          }
        >
          {avatar && !imgError ? (
            <img
              src={avatar}
              alt={name}
              onError={() => setImgError(true)}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-sm font-semibold text-white">{initials}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full"
            style={
              avatar && !imgError
                ? undefined
                : {
                    background: `linear-gradient(135deg, ${bg}, color-mix(in oklab, ${bg} 60%, black))`,
                  }
            }
          >
            {avatar && !imgError ? (
              <img
                src={avatar}
                alt={name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm font-semibold text-white">{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name || "Usuário"}</p>
            {user?.email && name !== user.email && (
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            )}
          </div>
        </div>
        <button
          onClick={logout}
          className="press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-2.5 text-sm font-medium"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </PopoverContent>
    </Popover>
  );
}
