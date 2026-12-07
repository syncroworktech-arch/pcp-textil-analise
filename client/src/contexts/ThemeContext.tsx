import React, { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "wouter";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme?: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

/** Páginas públicas (site, login, cadastro) são sempre escuras: foram desenhadas sobre vídeo e fundo escuro. */
const SEMPRE_ESCURAS = ["/", "/login", "/register"];

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  switchable = false,
}: ThemeProviderProps) {
  const [location] = useLocation();
  const [theme, setTheme] = useState<Theme>(() => {
    if (switchable) {
      try {
        const stored = localStorage.getItem("theme");
        if (stored === "light" || stored === "dark") return stored;
      } catch { /* sem acesso ao armazenamento: usa o padrão */ }
    }
    return defaultTheme;
  });

  useEffect(() => {
    const root = document.documentElement;
    const claro = theme === "light" && !SEMPRE_ESCURAS.includes(location);
    // "dark" liga as variantes dark: do Tailwind; "tema-claro" liga a paleta clara (index.css)
    root.classList.toggle("dark", !claro);
    root.classList.toggle("tema-claro", claro);
    root.style.colorScheme = claro ? "light" : "dark";

    if (switchable) {
      try { localStorage.setItem("theme", theme); } catch { /* ignora */ }
    }
  }, [theme, switchable, location]);

  const toggleTheme = switchable
    ? () => {
        setTheme(prev => (prev === "light" ? "dark" : "light"));
      }
    : undefined;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
