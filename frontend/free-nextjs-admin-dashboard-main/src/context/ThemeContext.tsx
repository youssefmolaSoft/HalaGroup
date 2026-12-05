"use client";

import type React from "react";
import { createContext, useState, useContext, useEffect } from "react";

type Theme = "light" | "dark";
export type ThemePreference = "light" | "dark" | "system";

type ThemeContextType = {
  theme: Theme;
  themePreference: ThemePreference;
  toggleTheme: () => void;
  setThemePreference: (pref: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const resolveTheme = (pref: ThemePreference): Theme => {
  if (pref === "system") {
    return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return pref;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>("system");
  const [theme, setTheme] = useState<Theme>("light");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedPref = (localStorage.getItem("themePreference") || localStorage.getItem("theme")) as ThemePreference | null;
    const initialPref: ThemePreference =
      savedPref === "light" || savedPref === "dark" || savedPref === "system" ? savedPref : "system";
    setThemePreferenceState(initialPref);
    setTheme(resolveTheme(initialPref));
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const pref = (e as CustomEvent<string>).detail as ThemePreference | undefined;
      if (pref === "light" || pref === "dark" || pref === "system") {
        setThemePreferenceState(pref);
      }
    };
    window.addEventListener("booths:theme-sync", handleSync);
    return () => window.removeEventListener("booths:theme-sync", handleSync);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    const apply = () => {
      const resolved = resolveTheme(themePreference);
      setTheme(resolved);
      localStorage.setItem("themePreference", themePreference);
      localStorage.setItem("theme", resolved);
      if (resolved === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    apply();

    if (themePreference === "system") {
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      mql.addEventListener("change", apply);
      return () => mql.removeEventListener("change", apply);
    }
  }, [themePreference, isInitialized]);

  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
  };

  const toggleTheme = () => {
    setThemePreferenceState((prev) => {
      const currentResolved = resolveTheme(prev);
      return currentResolved === "light" ? "dark" : "light";
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, themePreference, toggleTheme, setThemePreference }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
