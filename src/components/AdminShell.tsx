import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, FolderOpen, Music2, ShieldCheck } from "lucide-react";

type AdminLink = {
  to: "/admin" | "/admin/categorias" | "/admin/sons";
  label: string;
  icon: typeof ShieldCheck;
  exact?: boolean;
};
const links: AdminLink[] = [
  { to: "/admin", label: "Visão geral", icon: ShieldCheck, exact: true },
  { to: "/admin/categorias", label: "Categorias", icon: FolderOpen },
  { to: "/admin/sons", label: "Sons", icon: Music2 },
];

export function AdminShell() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 ios-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="press flex h-9 w-9 items-center justify-center rounded-full bg-secondary"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Administração
              </p>
              <h1 className="text-base font-bold leading-none">Zapsons Admin</h1>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6 md:flex-row md:items-start">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="sticky top-20 space-y-1 rounded-2xl border border-border bg-card p-2">
            {links.map(({ to, label, icon: Icon, exact }) => {
              const active = exact ? path === to : path.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`press flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile tabs */}
          <nav className="mb-4 flex gap-2 overflow-x-auto pb-1 md:hidden no-scrollbar">
            {links.map(({ to, label, icon: Icon, exact }) => {
              const active = exact ? path === to : path.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`press inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
