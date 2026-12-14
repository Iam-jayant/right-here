import { Stack } from 'expo-router';
import { useState } from 'react';
import { useStore } from './store';
import { Button, Field, Screen, T } from './ui';

/**
 * Shown when the guide is locked. A form returns this in place of itself, so what was
 * typed is still there after unlocking again.
 */
export function PinPrompt({ title, message }: { title: string; message: string }) {
  const { unlock } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    try {
      await unlock(pin);
    } catch (e) {
      setError((e as Error).message);
    }
    setPin('');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title, headerRight: undefined }} />
      <T kind="soft">{message}</T>
      <Field label="Enter your PIN" value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad" maxLength={12} onSubmitEditing={submit} />
      {error ? <T live>{error}</T> : null}
      <Button kind="primary" label="Unlock" disabled={!pin} onPress={submit} />
    </Screen>
  );
}
