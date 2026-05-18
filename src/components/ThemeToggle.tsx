import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { getActiveTheme, setTheme, type Theme } from "@/lib/theme";

export function ThemeToggle() {
  const [theme, setLocal] = useState<Theme>("light");

  useEffect(() => {
    setLocal(getActiveTheme());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<Theme>).detail;
      if (detail) setLocal(detail);
    };
    window.addEventListener("theme:changed", onChange);
    return () => window.removeEventListener("theme:changed", onChange);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setLocal(next);
  };

  return (
    <button
      onClick={toggle}
      aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      className="press flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-foreground"
    >
      {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
