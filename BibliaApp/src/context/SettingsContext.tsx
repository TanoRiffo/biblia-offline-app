import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeId =
  | 'light_bw'
  | 'dark_wb'
  | 'blue_classic'
  | 'dark_red'
  | 'sepia'
  | 'dark_emerald'
  | 'dark_gold';

export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  primaryLight: string;
  border: string;
  sidebar: string;
  card: string;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  colors: ThemeColors;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'light_bw',
    name: 'Blanco y Negro',
    subtitle: 'Claro predeterminado',
    isDark: false,
    colors: {
      background: '#FFFFFF',
      surface: '#F9FAFB',
      text: '#09090B',
      textSecondary: '#52525B',
      primary: '#18181B',
      onPrimary: '#FFFFFF',
      primaryLight: '#F4F4F5',
      border: '#E4E4E7',
      sidebar: '#F4F4F5',
      card: '#FFFFFF',
    },
  },
  {
    id: 'dark_wb',
    name: 'Negro y Blanco',
    subtitle: 'Oscuro predeterminado',
    isDark: true,
    colors: {
      background: '#09090B',
      surface: '#141417',
      text: '#FAFAFA',
      textSecondary: '#A1A1AA',
      primary: '#FAFAFA',
      onPrimary: '#09090B',
      primaryLight: '#27272A',
      border: '#27272A',
      sidebar: '#121215',
      card: '#18181B',
    },
  },
  {
    id: 'blue_classic',
    name: 'Azul Clásico',
    subtitle: 'Papel cálido y azul',
    isDark: false,
    colors: {
      background: '#FAF9F6',
      surface: '#FFFFFF',
      text: '#1F2937',
      textSecondary: '#6B7280',
      primary: '#2563EB',
      onPrimary: '#FFFFFF',
      primaryLight: '#EFF6FF',
      border: '#E5E7EB',
      sidebar: '#F3F4F6',
      card: '#F9FAFB',
    },
  },
  {
    id: 'dark_red',
    name: 'Negro y Rojo',
    subtitle: 'Oscuro con acentos carmesí',
    isDark: true,
    colors: {
      background: '#0B0B0D',
      surface: '#151519',
      text: '#F4F4F5',
      textSecondary: '#9CA3AF',
      primary: '#EF4444',
      onPrimary: '#FFFFFF',
      primaryLight: '#2A1215',
      border: '#27272F',
      sidebar: '#111114',
      card: '#1A1A20',
    },
  },
  {
    id: 'sepia',
    name: 'Pergamino',
    subtitle: 'Lectura suave estilo libro',
    isDark: false,
    colors: {
      background: '#F5EFE6',
      surface: '#FAF6F0',
      text: '#3B2D22',
      textSecondary: '#786352',
      primary: '#9A5B25',
      onPrimary: '#FFFFFF',
      primaryLight: '#EBE0D0',
      border: '#DFD3C3',
      sidebar: '#EDE4D7',
      card: '#FAF6F0',
    },
  },
  {
    id: 'dark_emerald',
    name: 'Noche Esmeralda',
    subtitle: 'Oscuro con detalles verdes',
    isDark: true,
    colors: {
      background: '#08100D',
      surface: '#101C17',
      text: '#ECFDF5',
      textSecondary: '#86A899',
      primary: '#10B981',
      onPrimary: '#FFFFFF',
      primaryLight: '#063325',
      border: '#1D332A',
      sidebar: '#0C1612',
      card: '#13221C',
    },
  },
  {
    id: 'dark_gold',
    name: 'Negro y Dorado',
    subtitle: 'Oscuro con acentos ámbar',
    isDark: true,
    colors: {
      background: '#0C0B09',
      surface: '#161411',
      text: '#FAF8F5',
      textSecondary: '#A8A29E',
      primary: '#D97706',
      onPrimary: '#FFFFFF',
      primaryLight: '#291D0B',
      border: '#292520',
      sidebar: '#12100D',
      card: '#1C1915',
    },
  },
];

export interface FavoriteColorOption {
  name: string;
  value: string;
}

export const FAVORITE_COLOR_OPTIONS: FavoriteColorOption[] = [
  { name: 'Azul', value: '#2563EB' },
  { name: 'Rojo', value: '#EF4444' },
  { name: 'Verde', value: '#10B981' },
  { name: 'Dorado', value: '#D97706' },
  { name: 'Violeta', value: '#8B5CF6' },
  { name: 'Celeste', value: '#06B6D4' },
  { name: 'Rosa', value: '#EC4899' },
];

interface SettingsContextType {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  isDark: boolean;
  toggleTheme: () => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  favoriteColor: string;
  setFavoriteColor: (color: string) => void;
  colors: ThemeColors;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

const STORAGE_KEY = '@biblia_settings_v2';
const DEFAULT_FAV_COLOR = '#2563EB';

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>('light_bw');
  const [fontSize, setFontSizeState] = useState<number>(17);
  const [favoriteColor, setFavoriteColorState] =
    useState<string>(DEFAULT_FAV_COLOR);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.themeId && THEME_PRESETS.some((t) => t.id === parsed.themeId)) {
          setThemeIdState(parsed.themeId);
        }
        if (typeof parsed.fontSize === 'number') {
          setFontSizeState(parsed.fontSize);
        }
        if (typeof parsed.favoriteColor === 'string') {
          setFavoriteColorState(parsed.favoriteColor);
        }
      }
    });
  }, []);

  const persist = (nextTheme: ThemeId, nextSize: number, nextFav: string) => {
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        themeId: nextTheme,
        fontSize: nextSize,
        favoriteColor: nextFav,
      })
    );
  };

  const setThemeId = (id: ThemeId) => {
    setThemeIdState(id);
    persist(id, fontSize, favoriteColor);
  };

  const activePreset =
    THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];

  const toggleTheme = () => {
    const next: ThemeId = activePreset.isDark ? 'light_bw' : 'dark_wb';
    setThemeId(next);
  };

  const setFontSize = (size: number) => {
    const clamped = Math.max(13, Math.min(28, size));
    setFontSizeState(clamped);
    persist(themeId, clamped, favoriteColor);
  };

  const setFavoriteColor = (color: string) => {
    setFavoriteColorState(color);
    persist(themeId, fontSize, color);
  };

  return (
    <SettingsContext.Provider
      value={{
        themeId,
        setThemeId,
        isDark: activePreset.isDark,
        toggleTheme,
        fontSize,
        setFontSize,
        favoriteColor,
        setFavoriteColor,
        colors: activePreset.colors,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings debe usarse dentro de SettingsProvider');
  return ctx;
}