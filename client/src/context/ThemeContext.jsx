import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../lib/storage';

export const THEMES = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'forest', label: 'Forest' },
  { id: 'midnight', label: 'Midnight' },
];

const ThemeContext = createContext(null);

const isTheme = (t) => THEMES.some((x) => x.id === t);

/**
 * Themes are only CSS variables: switching sets data-theme on <html>, and the
 * browser repaints with the new colours. No component needs to re-render.
 */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => (isTheme(storage.getTheme()) ? storage.getTheme() : 'aurora'));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.setTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next) => {
    if (isTheme(next)) setThemeState(next);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
