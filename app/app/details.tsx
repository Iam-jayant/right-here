import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { PinPrompt } from '../src/pin';
import { useStore } from '../src/store';
import { Field, HeaderButton, Screen, T } from '../src/ui';

export default function Details() {
  const { guide, token, change } = useStore();
  const [child, setChild] = useState(guide?.child);
  const [message, setMessage] = useState('');
  if (!token) return <PinPrompt title="Names and numbers" message="The guide locked. Enter your PIN to carry on. Your changes are kept." />;
  if (!child) return null;
  const set = (key: keyof typeof child) => (value: string) => setChild({ ...child, [key]: value });

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => <HeaderButton label="Save" onPress={() => change('/child', 'PUT', child).then(() => router.back(), (e) => setMessage(e.message))} />,
        }}
      />
      {message ? <T live>{message}</T> : null}
      <Field label="Child's name" value={child.name} onChangeText={set('name')} />
      <Field label="Your name" value={child.mumName} onChangeText={set('mumName')} />
      <Field label="Your phone number" value={child.mumPhone} onChangeText={set('mumPhone')} keyboardType="phone-pad" />
      <Field label="Emergency number" value={child.emergencyNumber} onChangeText={set('emergencyNumber')} keyboardType="phone-pad" />
    </Screen>
  );
}
