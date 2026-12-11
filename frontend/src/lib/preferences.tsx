'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type ThemeMode = 'dark' | 'light';
export type LanguageMode = 'en' | 'bn';

interface PreferencesContextType {
  theme: ThemeMode;
  lang: LanguageMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
  toggleLang: () => void;
  setLang: (l: LanguageMode) => void;
  t: (enText: string, bnText: string) => string;
}

const THEME_KEY = 'garagehub_theme_mode';
const LANG_KEY = 'garagehub_lang_mode';

const PreferencesContext = createContext<PreferencesContextType>({
  theme: 'light',
  lang: 'en',
  toggleTheme: () => {},
  setTheme: () => {},
  toggleLang: () => {},
  setLang: () => {},
  t: (enText) => enText,
});

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [lang, setLangState] = useState<LanguageMode>('en');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    const savedLang = localStorage.getItem(LANG_KEY) as LanguageMode | null;

    const initialTheme: ThemeMode =
      savedTheme === 'dark' || savedTheme === 'light'
        ? savedTheme
        : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';

    setThemeState(initialTheme);
    document.documentElement.setAttribute('data-theme', initialTheme);

    if (savedLang === 'en' || savedLang === 'bn') {
      setLangState(savedLang);
      document.documentElement.lang = savedLang;
    }
  }, []);

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_KEY, newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const setLang = (newLang: LanguageMode) => {
    setLangState(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANG_KEY, newLang);
      document.documentElement.lang = newLang;
    }
  };

  const toggleLang = () => {
    setLang(lang === 'en' ? 'bn' : 'en');
  };

  const t = (enText: string, bnText: string) => (lang === 'bn' ? bnText : enText);

  return (
    <PreferencesContext.Provider
      value={{ theme, lang, toggleTheme, setTheme, toggleLang, setLang, t }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
