import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { updateSettings } from '../firebase/db.js';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'mizan-theme';

function readStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/**
 * Dark by default. The choice is saved per user in Firestore (so it follows you across
 * devices) and mirrored to localStorage (so the very first paint uses the right theme).
 */
export function ThemeProvider({ children }) {
  const { user, profile } = useAuth();
  const [theme, setThemeState] = useState(readStoredTheme);

  // Adopt the theme saved on the user's profile once it loads.
  useEffect(() => {
    const saved = profile?.settings?.theme;
    if (saved === 'dark' || saved === 'light') setThemeState(saved);
  }, [profile?.settings?.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0B1B2B' : '#F8F4E8');
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage may be unavailable — fine */
    }
  }, [theme]);

  const setTheme = useCallback(
    (next) => {
      setThemeState(next);
      if (user) updateSettings(user.uid, { theme: next }).catch((err) => console.error('[Mizan] theme save failed', err));
    },
    [user],
  );

  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
