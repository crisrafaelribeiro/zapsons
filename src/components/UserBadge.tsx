import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function UserBadge({ compact = false }: { compact?: boolean }) {
  const { user, loading } = useAuth();
  if (loading || !user) return null;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (meta.full_name as string) ||
    (meta.name as string) ||
    (meta.user_name as string) ||
    user.email?.split("@")[0] ||
    "Usuário";
  const photo =
    (meta.avatar_url as string) ||
    (meta.picture as string) ||
    undefined;
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-2" aria-label={`Logado como ${name}`}>
      <Avatar className="h-9 w-9 ring-2 ring-background shadow-[var(--shadow-soft)]">
        {photo && <AvatarImage src={photo} alt={name} referrerPolicy="no-referrer" />}
        <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
          {initials || "U"}
        </AvatarFallback>
      </Avatar>
      {!compact && (
        <div className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span className="truncate text-sm font-semibold text-foreground">{name}</span>
          {user.email && (
            <span className="truncate text-[11px] text-muted-foreground">{user.email}</span>
          )}
        </div>
      )}
    </div>
  );
}
