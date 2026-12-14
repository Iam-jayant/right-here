import { Redirect, Stack, router } from 'expo-router';
import { useState } from 'react';
import { useSend } from '../../../src/send';
import { useStore } from '../../../src/store';
import { Banner, Button, HeaderButton, Item, Screen, Section, T, dial } from '../../../src/ui';
import { AskBar } from '../../../src/voice';

export default function Home() {
  const { ready, connection, guide, offline, problem, refresh } = useStore();
  const { send, busy } = useSend();
  const [note, setNote] = useState('');

  if (ready && !connection.code) return <Redirect href="/setup" />;
  if (!guide) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Right Here' }} />
        <T kind="headline">{ready && problem ? problem : 'Loading'}</T>
        <Button label="Try again" kind="primary" onPress={refresh} />
        <Button label="Set up this phone" onPress={() => router.push('/setup')} />
      </Screen>
    );
  }

  const { child } = guide;
  const situations = guide.notes.filter((n) => n.author === 'mum' && n.isSituation);
  const own = guide.notes.filter((n) => n.author === 'child');

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: child.name,
          headerRight: child.mumPhone
            ? () => <HeaderButton icon={{ ios: 'phone.fill', other: 'call' }} label={`Call ${child.mumName}`} onPress={() => dial(child.mumPhone)} />
            : undefined,
        }}
      />
      <AskBar busy={busy} onSend={send} onNote={setNote} />
      {note ? <T kind="soft" live>{note}</T> : null}
      {offline ? <Banner>No connection. These notes, emergency steps and calling still work.</Banner> : null}
      <Section title="Quick help">
        {situations.map((n) => (
          <Item key={n.id} large label={n.title} onPress={() => router.push({ pathname: '/answer', params: { note: n.id } })} />
        ))}
      </Section>
      {situations.length === 0 ? <T kind="soft">{child.mumName} has not added any situations yet.</T> : null}
      <Section title={`${child.name}’s own words`}>
        {own.map((n) => <Item key={n.id} label={n.body} />)}
      </Section>
      {guide.demo ? <T kind="soft" center>Demo mode: made-up data, simple matching.</T> : null}
    </Screen>
  );
}
