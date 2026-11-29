"use client";

import { Moon, Sun } from "lucide-react";
import { toggleTheme, useTheme } from "@/shared/hooks/useTheme";

export function ThemeToggle() {
  const dark = useTheme() === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Modo oscuro"
      aria-pressed={dark}
      title={dark ? "Activar modo claro" : "Activar modo oscuro"}
      className="chrome-control inline-grid size-11 shrink-0 place-items-center rounded-full border border-chrome-outline"
    >
      <Moon aria-hidden="true" className="theme-moon size-5" />
      <Sun aria-hidden="true" className="theme-sun size-5" />
    </button>
  );
}
