import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useStore } from '../src/store';
import { Button, Field, Screen, T } from '../src/ui';

export default function Unlock() {
  const { unlock, guide } = useStore();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    try {
      await unlock(pin);
      router.replace(next === 'add' ? '/add' : '/guide');
    } catch (e) {
      setError((e as Error).message);
      setPin('');
    }
  }

  return (
    <Screen>
      <T kind="title">Hello, {guide?.child.mumName ?? 'Mum'}</T>
      <T kind="soft">Only you can change the guide.</T>
      <Field label="PIN" value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad" textContentType="oneTimeCode" maxLength={12} onSubmitEditing={submit} autoFocus />
      {error ? <T live>{error}</T> : null}
      <Button kind="primary" label="Open" disabled={!pin} onPress={submit} />
    </Screen>
  );
}
