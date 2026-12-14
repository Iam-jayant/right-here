import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../src/store';
import { useColors } from '../src/ui';

export default function Layout() {
  const c = useColors();
  const ios = Platform.OS === 'ios';
  const large = { headerLargeTitle: true };
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerTintColor: c.accent,
            headerTitleStyle: { color: c.text as string },
            headerLargeTitleStyle: { color: c.text as string },
            headerShadowVisible: false,
            // iPhone blurs its own header; elsewhere it is painted to match the page.
            ...(ios ? { headerTransparent: true, headerBlurEffect: 'systemChromeMaterial' } : { headerStyle: { backgroundColor: c.bg as string } }),
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: c.bg },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Right Here', ...large }} />
          <Stack.Screen name="answer" options={{ title: '' }} />
          <Stack.Screen name="emergency" options={{ title: 'Emergency', ...large }} />
          <Stack.Screen name="ask" options={{ title: 'Type instead', presentation: 'formSheet', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, headerTransparent: false }} />
          <Stack.Screen name="about" options={{ title: '' }} />
          <Stack.Screen name="unlock" options={{ title: '' }} />
          <Stack.Screen name="guide" options={{ title: 'Guide', ...large }} />
          <Stack.Screen name="add" options={{ title: 'Note' }} />
          <Stack.Screen name="protocol" options={{ title: 'Emergency steps' }} />
          <Stack.Screen name="details" options={{ title: 'Names and numbers' }} />
          <Stack.Screen name="setup" options={{ title: 'Right Here', ...large }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
