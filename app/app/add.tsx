import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { newId } from '../src/api';
import { useStore } from '../src/store';
import { Button, Field, Row, Screen, T } from '../src/ui';
import { TalkButton } from '../src/voice';

const PROMPTS = ['What upsets {name}?', 'What helps {name} calm down?', 'What must never happen?', 'How does bedtime go?', 'What does {name} eat when upset?'];

export default function Add() {
  const { guide, token, change } = useStore();
  const params = useLocalSearchParams<{ id?: string; question?: string; questionId?: string }>();
  const existing = guide?.notes.find((n) => n.id === params.id);
  // Made once, so pressing save twice writes one note.
  const [id] = useState(() => existing?.id ?? newId('n'));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [audioId, setAudioId] = useState(existing?.audioId ?? null);
  const [isSituation, setSituation] = useState(existing?.isSituation ?? false);
  const [byChild, setByChild] = useState(existing?.author === 'child');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  if (!token) return <Redirect href={{ pathname: '/unlock', params: { next: 'add' } }} />;
  const name = guide?.child.name ?? 'your child';

  async function save() {
    setSaving(true);
    try {
      await change(`/notes/${id}`, 'PUT', { title, body, audioId, isSituation: isSituation && !byChild, author: byChild ? 'child' : 'mum' });
      if (params.questionId) await change(`/questions/${params.questionId}/resolve`, 'POST');
      router.back();
    } catch (e) {
      // The words stay on screen until they are saved.
      setMessage(`${(e as Error).message} Your words are still here.`);
      setSaving(false);
    }
  }

  return (
    <Screen
      footer={<Button kind="primary" label={saving ? 'Saving…' : 'This is right. Save'} disabled={saving || !body.trim()} onPress={save} />}
    >
      {params.question ? <T kind="heading">Someone asked: “{params.question}”</T> : (
        <>
          <T kind="soft">Not sure what to say? Pick a question and answer it.</T>
          <Row>
            {PROMPTS.map((p) => p.replaceAll('{name}', name)).map((p) => (
              <Button key={p} label={p} onPress={() => setMessage(p)} />
            ))}
          </Row>
        </>
      )}
      {message ? <T kind="heading" live>{message}</T> : null}
      <TalkButton
        label="Say it"
        maxSeconds={120}
        onHeard={(heard) => {
          setAudioId(heard.audioId);
          if (!heard.text) return setMessage('Your voice is saved. Voice to text is off in demo mode, so type the words.');
          setBody(heard.text);
          setMessage('Check the words below before saving.');
        }}
      />
      <Field label="What should the person looking after them do?" value={body} onChangeText={setBody} multiline maxLength={2000} />
      <Field label="Short title (optional)" value={title} onChangeText={setTitle} maxLength={80} />
      <Button label={`Show as a button on the home screen: ${isSituation ? 'Yes' : 'No'}`} onPress={() => setSituation(!isSituation)} />
      <Button label={`These are ${name}'s own words: ${byChild ? 'Yes' : 'No'}`} onPress={() => setByChild(!byChild)} />
    </Screen>
  );
}
