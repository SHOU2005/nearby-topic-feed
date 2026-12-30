"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const CHANGED = "themechange";

export function useTheme(): [Theme, (next: Theme) => void] {
  const theme = useSyncExternalStore<Theme>(
    (onChange) => {
      window.addEventListener(CHANGED, onChange);
      return () => window.removeEventListener(CHANGED, onChange);
    },
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
  return [theme, setTheme];
}

function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private windows can refuse storage. The choice then lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGED));
}
