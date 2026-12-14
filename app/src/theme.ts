import { DarkTheme, DefaultTheme } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

/** Apple's own system colours. One accent, and red only for danger. */
const palettes = {
  light: { bg: '#F2F2F7', cell: '#FFFFFF', field: '#E9E9EF', text: '#000000', soft: '#636366', line: '#D8D8DC', accent: '#0066D6', onAccent: '#FFFFFF', red: '#D70015', mark: '#CFE3FF' },
  dark: { bg: '#000000', cell: '#1C1C1E', field: '#2C2C2E', text: '#FFFFFF', soft: '#AEAEB2', line: '#38383A', accent: '#409CFF', onAccent: '#00152B', red: '#FF6961', mark: '#1D4470' },
};

/** Apple's system colours, used only for the round icons on tiles and cards. */
export const hues = { orange: '#FF9500', green: '#34C759', indigo: '#5856D6', blue: '#007AFF', teal: '#30B0C7', pink: '#FF2D55', red: '#FF3B30' };
export type Hue = keyof typeof hues;

export const useColors = () => palettes[useColorScheme() === 'dark' ? 'dark' : 'light'];

export function useNavigationTheme() {
  const dark = useColorScheme() === 'dark';
  const c = palettes[dark ? 'dark' : 'light'];
  const base = dark ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.bg, text: c.text, border: c.line } };
}

/** iPhone large titles that collapse as the page scrolls. */
export const headerOptions = {
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
  ...(Platform.OS === 'ios' ? { headerTransparent: true } : {}),
};
