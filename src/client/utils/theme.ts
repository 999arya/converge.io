import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'converge-theme';
const listeners = new Set<() => void>();

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

const readStoredTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light';

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Storage can be unavailable inside an embedded webview.
  }

  return 'light';
};

let currentTheme: Theme = readStoredTheme();

export const applyTheme = (theme: Theme): void => {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.style.colorScheme = theme;
  root.dataset.theme = theme;
  root.style.backgroundColor = theme === 'dark' ? '#0b1220' : '#faf8f5';
  root.style.color = theme === 'dark' ? '#e2e8f0' : '#090d16';

  if (document.body) {
    document.body.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('light', theme === 'light');
    document.body.style.backgroundColor = theme === 'dark' ? '#0b1220' : '#faf8f5';
    document.body.style.color = theme === 'dark' ? '#e2e8f0' : '#090d16';
  }
};

applyTheme(currentTheme);

export const getTheme = (): Theme => currentTheme;

const subscribeTheme = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getServerTheme = (): Theme => 'light';

export const setTheme = (theme: Theme): void => {
  currentTheme = theme;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still applies for this session if storage is blocked.
    }
  }

  applyTheme(theme);
  listeners.forEach((listener) => listener());
};

export const useTheme = (): Theme =>
  useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
