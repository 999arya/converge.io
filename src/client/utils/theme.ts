import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'converge-theme';
const THEME_EVENT = 'converge-theme-change';

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

export const getTheme = (): Theme => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Storage can be unavailable inside an embedded webview.
  }
  return 'light';
};

export const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
};

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures; the theme still applies for this session.
  }
  applyTheme(theme);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
};

export const useTheme = (): Theme => {
  const [theme, setCurrentTheme] = useState<Theme>(() => {
    const initial = getTheme();
    applyTheme(initial);
    return initial;
  });

  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail: unknown = event.detail;
      if (isTheme(detail)) setCurrentTheme(detail);
    };
    window.addEventListener(THEME_EVENT, handleThemeChange);
    return () => window.removeEventListener(THEME_EVENT, handleThemeChange);
  }, []);

  return theme;
};
