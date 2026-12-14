import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../src/store';
import { useColors } from '../src/ui';

export default function Layout() {
  const c = useColors();
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="index" options={{ title: 'Right Here' }} />
          <Stack.Screen name="answer" options={{ title: 'Answer' }} />
          <Stack.Screen name="emergency" options={{ title: 'Emergency' }} />
          <Stack.Screen name="unlock" options={{ title: 'Mum mode' }} />
          <Stack.Screen name="add" options={{ title: 'Add a note' }} />
          <Stack.Screen name="guide" options={{ title: 'Guide' }} />
          <Stack.Screen name="setup" options={{ title: 'Set up this phone' }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
