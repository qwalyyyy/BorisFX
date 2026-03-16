import { useState, useEffect } from "react";

const STORAGE_KEY = "quiz-theme";
const DEFAULT_THEME = "dark";

/**
 * Хук для управления темой приложения
 * @returns {{theme: string, setTheme: Function}}
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    try {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  return { theme, setTheme };
}
