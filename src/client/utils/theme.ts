import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'converge-theme';
const listeners = new Set<() => void>();

const SURFACE_SELECTOR = [
  '.mc-card',
  '.mc-badge',
  '.mc-banner',
  '.mc-slot',
  '.mc-xp-container',
].join(', ');

const UTILITY_BG_SELECTOR = [
  '[class*="bg-white"]',
  '[class*="bg-zinc-100"]',
  '[class*="bg-zinc-200"]',
  '[class*="bg-zinc-800"]',
  '[class*="bg-emerald-50"]',
  '[class*="bg-emerald-100"]',
  '[class*="bg-amber-100"]',
  '[class*="bg-amber-300"]',
  '[class*="bg-amber-400"]',
  '[class*="bg-[#faf8f5]"]',
].join(', ');

const UTILITY_TEXT_SELECTOR = [
  '[class*="text-zinc-700"]',
  '[class*="text-zinc-800"]',
  '[class*="text-zinc-900"]',
  '[class*="text-zinc-950"]',
  '[class*="text-amber-700"]',
  '[class*="text-amber-800"]',
  '[class*="text-amber-900"]',
  '[class*="text-emerald-700"]',
  '[class*="text-emerald-800"]',
  '[class*="text-purple-700"]',
  '[class*="text-red-600"]',
].join(', ');

const UTILITY_BORDER_SELECTOR = [
  '[class*="border-zinc-200"]',
  '[class*="border-emerald-600"]',
  '[class*="border-amber-600"]',
].join(', ');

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

/**
 * Applies the palette with inline styles too. Reddit's iframe sometimes
 * ignores the generated dark CSS, so relying only on classes is not enough.
 */
const applyInlinePalette = (theme: Theme): void => {
  const dark = theme === 'dark';
  const pageBg = dark ? '#0b1220' : '';
  const panelBg = dark ? '#16233a' : '';
  const text = dark ? '#e2e8f0' : '';
  const border = dark ? '#020617' : '';
  const softBorder = dark ? '#334155' : '';

  document.querySelectorAll(UTILITY_BG_SELECTOR).forEach((node) => {
    if (node instanceof HTMLElement) node.style.backgroundColor = panelBg;
  });
  document.querySelectorAll(UTILITY_TEXT_SELECTOR).forEach((node) => {
    if (node instanceof HTMLElement) node.style.color = text;
  });
  document.querySelectorAll(UTILITY_BORDER_SELECTOR).forEach((node) => {
    if (node instanceof HTMLElement) node.style.borderColor = softBorder;
  });

  document.querySelectorAll(SURFACE_SELECTOR).forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.style.backgroundColor = panelBg;
    node.style.color = text;
    node.style.borderColor = border;
  });

  document.querySelectorAll('.mc-btn').forEach((node) => {
    if (node instanceof HTMLElement) node.style.borderColor = border;
  });
  document.querySelectorAll('.mc-btn-slate').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.style.backgroundColor = panelBg;
    node.style.color = text;
  });

  const pageNodes = [document.body, ...document.querySelectorAll('#root, #root > div')];
  pageNodes.forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.style.backgroundColor = pageBg;
    node.style.color = text;
  });
};

export const applyTheme = (theme: Theme): void => {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.style.colorScheme = theme;
  root.dataset.theme = theme;
  root.style.backgroundColor = theme === 'dark' ? '#0b1220' : '';
  root.style.color = theme === 'dark' ? '#e2e8f0' : '';

  if (document.body) {
    document.body.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('light', theme === 'light');
  }

  applyInlinePalette(theme);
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
