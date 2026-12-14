import { findEmergency } from '@right-here/shared';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { useAnnounce } from '../src/a11y';
import { newId, request } from '../src/api';
import { useStore } from '../src/store';
import { Banner, Button, Field, Screen, T } from '../src/ui';
import { RecordButton } from '../src/voice';

/** Whoever looked after the child says what happened, in their own words. */
export default function ReportScreen() {
  const { guide, connection, opened, clearOpened } = useStore();
  // Made once, so a retry never sends the same report twice.
  const [id] = useState(() => newId('r'));
  const [text, setText] = useState('');
  const [audioId, setAudioId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'writing' | 'sending' | 'sent'>('writing');
  const mum = guide?.child.mumName ?? 'Mum';
  const urgent = !!findEmergency(text, guide?.protocols ?? []);
  useAnnounce(state === 'sent' ? `Saved for ${mum}` : '');

  async function send() {
    setState('sending');
    try {
      await request(connection, `/reports/${id}`, { method: 'POST', json: { text, audioId, opened: opened() }, timeoutMs: 25_000 });
      clearOpened();
      setState('sent');
    } catch (e) {
      setMessage(`${(e as Error).message} Your words are still here. Try again.`);
      setState('writing');
    }
  }

  if (state === 'sent') {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Saved' }} />
        <T kind="title">Saved for {mum}.</T>
        <T>{mum} will see it in the guide. It does not send a text or ring {mum}.</T>
        <Button kind="primary" label="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <T kind="soft">Say what happened, when, how long, and what you did. Say “about” if you are not sure.</T>
      {urgent ? (
        <>
          <Banner>If this is happening now, do not write. Open the emergency steps.</Banner>
          <Button kind="danger" label="Emergency steps" onPress={() => { router.back(); router.navigate('/emergency'); }} />
        </>
      ) : null}
      <RecordButton
        onHeard={(heard) => {
          setAudioId(heard.audioId);
          if (!heard.text) return setMessage('Your voice is saved. Voice to text is off in demo mode, so type the words.');
          setText(heard.text);
          setMessage('Check the words before sending.');
        }}
      />
      {message ? <T live center>{message}</T> : null}
      <Field label="What happened" value={text} onChangeText={setText} multiline maxLength={2000} />
      <Button kind="primary" label={state === 'sending' ? 'Saving' : `Save for ${mum}`} disabled={state === 'sending' || !text.trim()} onPress={send} />
    </Screen>
  );
}
