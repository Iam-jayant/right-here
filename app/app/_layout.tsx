import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../src/store';
import { headerOptions, useNavigationTheme } from '../src/theme';

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={useNavigationTheme()}>
        <StoreProvider>
          <StatusBar style="auto" />
          <Stack screenOptions={headerOptions}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
            <Stack.Screen name="answer" options={{ title: '' }} />
            <Stack.Screen name="add" options={{ title: 'New note' }} />
            <Stack.Screen name="protocol" options={{ title: 'Emergency steps' }} />
            <Stack.Screen name="details" options={{ title: 'Names and numbers' }} />
            <Stack.Screen name="report" options={{ title: 'What happened' }} />
            <Stack.Screen name="report-view" options={{ title: 'Report' }} />
            <Stack.Screen name="setup" options={{ title: 'Right Here', headerLargeTitle: true }} />
          </Stack>
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
