import { Redirect, Stack, router } from 'expo-router';
import { useState } from 'react';
import { useSend } from '../../../src/send';
import { useStore } from '../../../src/store';
import type { Hue } from '../../../src/theme';
import { Banner, Button, Card, Grid, HeaderButton, Screen, T, Tile, dial, type IconName } from '../../../src/ui';
import { AskBar } from '../../../src/voice';

/** A picture and colour for a situation, so it can be found without reading closely. */
function look(title: string): { icon: IconName; hue: Hue } {
  const t = title.toLowerCase();
  if (/loud|noise|ear/.test(t)) return { icon: { ios: 'ear.fill', other: 'hearing' }, hue: 'orange' };
  if (/eat|food|drink|meal/.test(t)) return { icon: { ios: 'fork.knife', other: 'restaurant' }, hue: 'green' };
  if (/bed|sleep|night/.test(t)) return { icon: { ios: 'moon.fill', other: 'bedtime' }, hue: 'indigo' };
  if (/bath|wash|swim|water/.test(t)) return { icon: { ios: 'drop.fill', other: 'water_drop' }, hue: 'teal' };
  if (/leav|out|car|school|shop/.test(t)) return { icon: { ios: 'figure.walk', other: 'directions_walk' }, hue: 'blue' };
  return { icon: { ios: 'heart.fill', other: 'favorite' }, hue: 'pink' };
}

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
      <Grid>
        {situations.map((n) => (
          <Tile key={n.id} label={n.title} {...look(n.title)} onPress={() => router.push({ pathname: '/answer', params: { note: n.id } })} />
        ))}
      </Grid>
      {situations.length === 0 ? <T kind="soft">{child.mumName} has not added any situations yet.</T> : null}
      {own.length ? (
        <Card title={`${child.name}’s own words`} icon={{ ios: 'person.fill', other: 'person' }} hue="blue">
          {own.map((n) => <T key={n.id}>{n.body}</T>)}
        </Card>
      ) : null}
      <Button
        icon={{ ios: 'square.and.pencil', other: 'edit_note' }}
        label={`Tell ${child.mumName} what happened`}
        onPress={() => router.push('/report')}
      />
      {guide.demo ? <T kind="soft" center>Demo mode: made-up data, simple matching.</T> : null}
    </Screen>
  );
}
