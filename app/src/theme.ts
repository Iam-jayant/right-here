import { DarkTheme, DefaultTheme } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

/** Apple's own system colours. One accent, and red only for danger. */
const palettes = {
  light: { bg: '#F2F2F7', cell: '#FFFFFF', field: '#E9E9EF', text: '#000000', soft: '#636366', line: '#D8D8DC', edge: '#85858B', accent: '#0066D6', onAccent: '#FFFFFF', red: '#D70015', mark: '#CFE3FF' },
  dark: { bg: '#000000', cell: '#1C1C1E', field: '#2C2C2E', text: '#FFFFFF', soft: '#AEAEB2', line: '#38383A', edge: '#8E8E93', accent: '#409CFF', onAccent: '#00152B', red: '#FF6961', mark: '#1D4470' },
};

/** Deeper shades of Apple's colours: white on each is at least 4.5 to 1. */
export const hues = { orange: '#C25100', green: '#1E7F36', indigo: '#5856D6', blue: '#0066D6', teal: '#0A7489', pink: '#D30F45', red: '#D70015' };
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
