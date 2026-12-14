import { Redirect, Stack, router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useSend } from '../src/send';
import { useStore } from '../src/store';
import { Banner, Button, CallButton, Icon, Item, Row, Screen, Section, T, useColors, type IconName } from '../src/ui';
import { TalkButton } from '../src/voice';
import { useState } from 'react';

/** A picture for a situation, so it can be found without reading closely. */
function iconFor(text: string): IconName {
  const t = text.toLowerCase();
  if (/loud|noise|ear/.test(t)) return { ios: 'ear', other: 'hearing' };
  if (/eat|food|drink|meal/.test(t)) return { ios: 'fork.knife', other: 'restaurant' };
  if (/bed|sleep|night/.test(t)) return { ios: 'moon.fill', other: 'bedtime' };
  if (/leav|out|car|school|shop/.test(t)) return { ios: 'figure.walk', other: 'directions_walk' };
  if (/bath|wash|swim|water/.test(t)) return { ios: 'drop.fill', other: 'water_drop' };
  return { ios: 'heart.fill', other: 'favorite' };
}

export default function Help() {
  const c = useColors();
  const { ready, connection, guide, offline, problem, refresh } = useStore();
  const { send, busy } = useSend();
  const [note, setNote] = useState('');

  if (ready && !connection.code) return <Redirect href="/setup" />;
  if (!guide) {
    return (
      <Screen>
        <T kind="headline">{ready && problem ? problem : 'Loading'}</T>
        <Button label="Try again" kind="primary" onPress={refresh} />
        <Button label="Set up this phone" onPress={() => router.push('/setup')} />
      </Screen>
    );
  }

  const { child } = guide;
  const situations = guide.notes.filter((n) => n.author === 'mum' && n.isSituation);
  const hasOwn = guide.notes.some((n) => n.author === 'child');

  return (
    <Screen
      footer={
        <>
          <TalkButton
            label="Hold or tap to ask"
            maxSeconds={30}
            onHeard={(heard) => {
              if (!heard.text) return setNote('Voice to text is off in demo mode. Use Type instead.');
              // Unsure hearing is shown for checking instead of being sent.
              if (heard.confidence < 0.7) return router.push({ pathname: '/ask', params: { text: heard.text } });
              setNote('');
              send(heard.text);
            }}
          />
          <Button kind="plain" label={busy ? 'Looking' : 'Type instead'} disabled={busy} onPress={() => router.push('/ask')} />
          <Row>
            <Button grow kind="dangerTint" icon={{ ios: 'cross.case.fill', other: 'medical_services' }} label="Emergency" onPress={() => router.push('/emergency')} />
            <CallButton grow name={child.mumName} number={child.mumPhone} />
          </Row>
        </>
      }
    >
      <Stack.Screen
        options={{
          title: child.name,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`I am ${child.mumName}. Change the guide`}
              onPress={() => router.push('/guide')}
              hitSlop={12}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, minHeight: 44 }}
            >
              <Icon name={{ ios: 'lock.fill', other: 'lock' }} size={16} color={c.accent} />
              <Text style={{ color: c.accent, fontSize: 17 }}>{child.mumName}</Text>
            </Pressable>
          ),
        }}
      />
      {offline ? <Banner icon={{ ios: 'wifi.slash', other: 'wifi_off' }}>No connection. These notes, emergency steps and calling still work.</Banner> : null}
      <T kind="title">What is happening?</T>
      {note ? <T kind="soft" live>{note}</T> : null}
      <Section>
        {situations.map((n) => (
          <Item key={n.id} large label={n.title} icon={iconFor(n.title)} onPress={() => router.push({ pathname: '/answer', params: { note: n.id } })} />
        ))}
      </Section>
      {situations.length === 0 ? <T kind="soft">{child.mumName} has not added any situations yet.</T> : null}
      {hasOwn ? (
        <Section>
          <Item label={`${child.name}’s own words`} icon={{ ios: 'person.fill', other: 'person' }} onPress={() => router.push('/about')} />
        </Section>
      ) : null}
      {guide.demo ? <T kind="soft" center>Demo mode: made-up data, simple matching.</T> : null}
    </Screen>
  );
}
