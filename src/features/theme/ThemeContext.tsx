import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { fetchTheme, saveTheme } from './themeRepository';
import type { Theme } from './themeRepository';

const KEY = 'pos-theme';

interface ThemeState {
  theme: Theme;
  setTheme: (next: Theme) => Promise<void>;
}

const ThemeContext = createContext<ThemeState | undefined>(undefined);

function readStored(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    /* depolama erişilemez */
  }
  return 'system';
}

function store(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* depolama erişilemez */
  }
}

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [theme, setThemeState] = useState<Theme>(readStored);

  useEffect(() => {
    apply(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  // Giriş yapılınca kayıtlı tema tercihini veritabanından al.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchTheme(userId)
      .then((t) => {
        if (active && t) {
          setThemeState(t);
          store(t);
        }
      })
      .catch(() => {
        /* tercih alınamazsa yerel tema kullanılmaya devam eder */
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const setTheme = useCallback(
    async (next: Theme) => {
      const prev = theme;
      setThemeState(next);
      store(next);
      if (!userId) return;
      try {
        await saveTheme(userId, next);
      } catch (e) {
        setThemeState(prev);
        store(prev);
        throw e;
      }
    },
    [theme, userId],
  );

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme, ThemeProvider içinde kullanılmalı.');
  return ctx;
}
