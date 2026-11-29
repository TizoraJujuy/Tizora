"use client";

import { useSyncExternalStore } from "react";

const storageKey = "tizora-theme";
const themeChangeEvent = "tizora-theme-change";

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  function syncTheme(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      document.documentElement.dataset.theme = event.newValue === "dark" ? "dark" : "light";
      onChange();
    }
  }

  window.addEventListener("storage", syncTheme);
  window.addEventListener(themeChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", syncTheme);
    window.removeEventListener(themeChangeEvent, onChange);
  };
}

export function useTheme() {
  return useSyncExternalStore(subscribe, currentTheme, () => "light" as const);
}

export function toggleTheme() {
  const theme = currentTheme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // The current page can still use the chosen theme when storage is unavailable.
  }
  window.dispatchEvent(new Event(themeChangeEvent));
}
