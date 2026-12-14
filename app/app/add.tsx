import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { newId } from '../src/api';
import { PinPrompt } from '../src/pin';
import { useStore } from '../src/store';
import { Field, HeaderButton, Item, Screen, Section, T, Toggle, confirm } from '../src/ui';
import { RecordButton } from '../src/voice';

const PROMPTS = ['What upsets {name}?', 'What helps {name} calm down?', 'What must never happen?', 'How does bedtime go?'];

export default function Add() {
  const { guide, token, change } = useStore();
  const params = useLocalSearchParams<{ id?: string; question?: string; questionId?: string; prompt?: string }>();
  const existing = guide?.notes.find((n) => n.id === params.id);
  // Made once, so pressing save twice writes one note.
  const [id] = useState(() => existing?.id ?? newId('n'));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [audioId, setAudioId] = useState(existing?.audioId ?? null);
  const [isSituation, setSituation] = useState(existing?.isSituation ?? false);
  const [byChild, setByChild] = useState(existing?.author === 'child');
  const [prompt, setPrompt] = useState(params.prompt ?? '');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  if (!token) return <PinPrompt title="New note" message="The guide locked. Enter your PIN to carry on. Your words are kept." />;
  const name = guide?.child.name ?? 'your child';
  const heading = params.question ? `Someone asked: “${params.question}”` : prompt;

  async function run(work: () => Promise<unknown>) {
    setSaving(true);
    try {
      await work();
      router.back();
    } catch (e) {
      // The words stay on screen until they are saved.
      setMessage(`${(e as Error).message} Your words are still here.`);
      setSaving(false);
    }
  }
  const save = () => run(async () => {
    await change(`/notes/${id}`, 'PUT', { title, body, audioId, isSituation: isSituation && !byChild, author: byChild ? 'child' : 'mum' });
    if (params.questionId) await change(`/questions/${params.questionId}/resolve`, 'POST');
  });

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: existing ? 'Edit note' : 'New note',
          headerRight: () => <HeaderButton label={saving ? 'Saving' : 'Save'} disabled={saving || !body.trim()} onPress={save} />,
        }}
      />
      {heading ? <T kind="title">{heading}</T> : null}
      <RecordButton
        onHeard={(heard) => {
          setAudioId(heard.audioId);
          if (!heard.text) return setMessage('Your voice is saved. Voice to text is off in demo mode, so type the words.');
          setBody(heard.text);
          setMessage('Check the words before saving.');
        }}
      />
      {message ? <T live center>{message}</T> : null}
      {!body.trim() ? <T kind="soft">Record or type something to save.</T> : null}
      <Field label="What should they do?" placeholder="Say it, or type it here" value={body} onChangeText={setBody} multiline maxLength={2000} />
      <Field label="Short title (optional)" value={title} onChangeText={setTitle} maxLength={80} />
      <Section>
        <Toggle label="Show on the first screen" value={isSituation} onChange={setSituation} />
        <Toggle label={`These are ${name}'s own words`} value={byChild} onChange={setByChild} />
      </Section>
      {!existing && !params.question && !body ? (
        <Section title="Not sure what to say?">
          {PROMPTS.map((p) => p.replaceAll('{name}', name)).map((p) => <Item key={p} label={p} onPress={() => setPrompt(p)} />)}
        </Section>
      ) : null}
      {existing ? (
        <Section>
          <Item
            tone="danger"
            label="Delete note"
            onPress={() => confirm('Delete this note?', 'The words and the recording will be removed.', 'Delete', () => run(() => change(`/notes/${id}`, 'DELETE')))}
          />
        </Section>
      ) : null}
    </Screen>
  );
}
