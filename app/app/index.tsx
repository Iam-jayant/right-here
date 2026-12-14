import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useStore } from '../src/store';
import { Button, CallButton, Card, Field, Row, Screen, T } from '../src/ui';
import { TalkButton } from '../src/voice';

export default function Help() {
  const { ready, connection, guide, offline, problem, ask, refresh } = useStore();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  if (ready && !connection.code) return <Redirect href="/setup" />;
  if (!guide) {
    return (
      <Screen>
        <T kind="heading">{ready && problem ? problem : 'Loading…'}</T>
        <Button label="Try again" onPress={refresh} />
        <Button label="Set up this phone" onPress={() => router.push('/setup')} />
      </Screen>
    );
  }

  const { child } = guide;
  const situations = guide.notes.filter((n) => n.author === 'mum' && n.isSituation);
  const own = guide.notes.filter((n) => n.author === 'child');

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    const result = await ask(text.trim());
    setBusy(false);
    setQuestion('');
    setNote('');
    router.push(result.status === 'emergency' ? { pathname: '/emergency', params: { id: result.protocolId ?? '' } } : '/answer');
  }

  return (
    <Screen
      footer={
        <>
          <TalkButton
            label="Talk"
            maxSeconds={30}
            onHeard={(heard) => {
              if (!heard.text) return setNote('Voice to text is off in demo mode. Type your question.');
              setQuestion(heard.text);
              // Unsure hearing is shown for checking instead of being sent.
              if (heard.confidence < 0.7) return setNote('Check the words, then press Ask.');
              send(heard.text);
            }}
          />
          <Row>
            <Button grow kind="danger" label="Emergency" onPress={() => router.push('/emergency')} />
            <CallButton grow name={child.mumName} number={child.mumPhone} />
          </Row>
        </>
      }
    >
      {offline ? <Card><T live>No connection. Emergency steps, situation notes and calling still work.</T></Card> : null}
      {guide.demo ? <T kind="soft">Demo mode: made-up data, simple matching.</T> : null}
      <T kind="title">What is happening with {child.name}?</T>
      {situations.map((n) => (
        <Button
          key={n.id}
          label={n.title}
          onPress={() => router.push({ pathname: '/answer', params: { note: n.id } })}
        />
      ))}
      {situations.length === 0 ? <T kind="soft">{child.mumName} has not added any situations yet.</T> : null}
      <Field label="Or type what is happening" value={question} onChangeText={setQuestion} maxLength={500} returnKeyType="send" onSubmitEditing={() => send(question)} />
      {note ? <T kind="soft" live>{note}</T> : null}
      <Button label={busy ? 'Looking…' : 'Ask'} disabled={busy || !question.trim()} onPress={() => send(question)} />
      {own.length ? (
        <Card>
          <T kind="heading">In {child.name}'s own words</T>
          {own.map((n) => <T key={n.id}>{n.body}</T>)}
        </Card>
      ) : null}
      <Button label={`I am ${child.mumName}`} onPress={() => router.push('/guide')} />
    </Screen>
  );
}
