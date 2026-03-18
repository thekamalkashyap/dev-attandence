"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "github-dashboard-theme";

type Theme = "dark" | "light";

const getStoredTheme = (): Theme | null => {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : null;
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = getStoredTheme();
    const nextTheme = stored ?? "dark";
    document.documentElement.setAttribute("data-theme", nextTheme);
    setTheme(nextTheme);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    window.localStorage.setItem(THEME_KEY, nextTheme);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[color:var(--text)] shadow-[var(--shadow)] transition hover:-translate-y-0.5"
      aria-label="Toggle dark mode"
    >
      <span className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
        Theme
      </span>
      <span className="font-semibold" suppressHydrationWarning>
        {mounted ? (theme === "dark" ? "Dark" : "Light") : "Dark"}
      </span>
    </button>
  );
}
