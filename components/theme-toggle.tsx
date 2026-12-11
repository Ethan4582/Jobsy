"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { cn } from "cn";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    // Storage can be unavailable (private mode); the class still applies for this visit.
  }
}

/** Both icons render; CSS shows the one matching the active theme, so SSR and hydration agree. */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={cn("theme-toggle", className)}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      onClick={() => applyTheme(!document.documentElement.classList.contains("dark"))}
    >
      <MoonIcon className="theme-toggle-moon" aria-hidden="true" />
      <SunIcon className="theme-toggle-sun" aria-hidden="true" />
    </button>
  );
}
