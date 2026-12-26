import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getSavedPrivacy,
  getSavedTheme,
  setSavedPrivacy,
  setSavedTheme,
} from '../lib/storage';
import { fmt } from '../lib/format';
import type { Currency, ResolvedTheme, ThemePreference } from '../types/finance';

interface AppPreferencesValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  toggleDarkMode: () => void;
  privacyMode: boolean;
  setPrivacyMode: (enabled: boolean) => void;
  togglePrivacyMode: () => void;
  maskAmount: (formatted: string, currency?: Currency) => string;
  fmtCurrency: (value: number, currency?: Currency) => string;
}

const AppPreferencesContext = createContext<AppPreferencesValue | null>(null);

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(() => getSavedTheme());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(getSavedTheme()));
  const [privacyMode, setPrivacyState] = useState<boolean>(() => getSavedPrivacy());

  useEffect(() => {
    const apply = (pref: ThemePreference) => {
      const nextResolved = resolveTheme(pref);
      setResolvedTheme(nextResolved);
      document.documentElement.dataset.theme = nextResolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', nextResolved === 'dark' ? '#0C100E' : '#F4F5F2');
      }
    };

    apply(theme);

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    setSavedTheme(next);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setThemeState((curr) => {
      const currResolved = resolveTheme(curr);
      const next: ThemePreference = currResolved === 'dark' ? 'light' : 'dark';
      setSavedTheme(next);
      return next;
    });
  }, []);

  const setPrivacyMode = useCallback((enabled: boolean) => {
    setPrivacyState(enabled);
    setSavedPrivacy(enabled);
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setPrivacyState((curr) => {
      const next = !curr;
      setSavedPrivacy(next);
      return next;
    });
  }, []);

  const maskAmount = useCallback(
    (formatted: string, currency: Currency = 'PEN') => {
      if (!privacyMode) return formatted;
      return `${currency === 'USD' ? '$' : 'S/'} ••••`;
    },
    [privacyMode]
  );

  const fmtCurrency = useCallback(
    (value: number, currency: Currency = 'PEN') => {
      const sym = currency === 'USD' ? '$' : 'S/';
      if (privacyMode) return `${sym} ••••`;
      return `${sym} ${fmt(value)}`;
    },
    [privacyMode]
  );

  const value = useMemo<AppPreferencesValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleDarkMode,
      privacyMode,
      setPrivacyMode,
      togglePrivacyMode,
      maskAmount,
      fmtCurrency,
    }),
    [theme, resolvedTheme, setTheme, toggleDarkMode, privacyMode, setPrivacyMode, togglePrivacyMode, maskAmount, fmtCurrency]
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error('useAppPreferences debe usarse dentro de AppPreferencesProvider');
  }
  return ctx;
}
