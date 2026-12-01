"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemeChoice = "light" | "dark" | "system";

const STORAGE_KEY = "substrate-theme";

/**
 * Runs before first paint (injected into <head>). Reads the stored choice and
 * stamps `.light` / `.dark` on <html> so there is no flash of the wrong theme.
 * "system" (the default) stamps nothing — CSS handles it via prefers-color-scheme.
 */
export const themeInitScript = `(function(){try{var c=localStorage.getItem("${STORAGE_KEY}");var r=document.documentElement;r.classList.remove("light","dark");if(c==="light"||c==="dark"){r.classList.add(c);}}catch(e){}})();`;

interface ThemeContextValue {
  /** The user's stored choice. */
  choice: ThemeChoice;
  /** What is actually showing right now (system resolved to light|dark). */
  resolved: "light" | "dark";
  setChoice: (c: ThemeChoice) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  if (choice === "light" || choice === "dark") root.classList.add(choice);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>("system");
  const [systemDark, setSystemDark] = useState(false);

  // Hydrate from storage once mounted.
  useEffect(() => {
    let stored: ThemeChoice = "system";
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === "light" || raw === "dark" || raw === "system") stored = raw;
    } catch {
      /* private mode / disabled storage — fall back to system */
    }
    // Hydration from a client-only source (localStorage). This has to run
    // after mount — it cannot be a render-time initializer on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoiceState(stored);
    setSystemDark(systemPrefersDark());
    apply(stored);
  }, []);

  // Track OS changes while on "system".
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setChoice = useCallback((c: ThemeChoice) => {
    setChoiceState(c);
    try {
      localStorage.setItem(STORAGE_KEY, c);
    } catch {
      /* ignore */
    }
    apply(c);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      choice,
      resolved:
        choice === "system" ? (systemDark ? "dark" : "light") : choice,
      setChoice,
    }),
    [choice, systemDark, setChoice],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within <ThemeProvider>");
  return ctx;
}
