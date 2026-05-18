import { Link } from "@tanstack/react-router";
import { Heart, Home, Plus, Search } from "lucide-react";

type NavItem = {
  to: "/" | "/buscar" | "/upload" | "/favoritos";
  label: string;
  icon: typeof Home;
  primary?: boolean;
};

const items: NavItem[] = [
  { to: "/", label: "Início", icon: Home },
  { to: "/buscar", label: "Buscar", icon: Search },
  { to: "/upload", label: "Enviar", icon: Plus, primary: true },
  { to: "/favoritos", label: "Favoritos", icon: Heart },
];

export function BottomNav() {
  return (
    <nav className="ios-blur fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/75 safe-pb">
      <ul className="mx-auto flex max-w-md items-center justify-around px-2 pt-2">
        {items.map(({ to, label, icon: Icon, primary }) => (
          <li key={to}>
            <Link
              to={to}
              className="press flex flex-col items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-muted-foreground"
              activeProps={{ className: "text-primary" }}
              activeOptions={{ exact: true }}
            >
              {primary ? (
                <span className="-mt-5 mb-0.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-glow)]">
                  <Icon className="h-6 w-6" strokeWidth={2.5} />
                </span>
              ) : (
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              )}
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
