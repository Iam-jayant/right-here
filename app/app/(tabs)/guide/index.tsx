import type { Question } from '@right-here/shared';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { request } from '../../../src/api';
import { useStore } from '../../../src/store';
import { Button, Field, HeaderButton, Item, Screen, Section, T, confirm } from '../../../src/ui';

function Locked() {
  const { unlock, guide } = useStore();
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
      <Stack.Screen options={{ title: 'Guide', headerRight: undefined }} />
      <T kind="soft">Only {guide?.child.mumName ?? 'Mum'} can change the guide.</T>
      <Field label="Enter your PIN" value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad" maxLength={12} onSubmitEditing={submit} />
      {error ? <T live>{error}</T> : null}
      <Button kind="primary" label="Unlock" disabled={!pin} onPress={submit} />
    </Screen>
  );
}

export default function GuideScreen() {
  const { guide, token, connection, change, lock } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [message, setMessage] = useState('');

  const loadQuestions = useCallback(() => {
    if (token) request<Question[]>(connection, '/questions', { token }).then(setQuestions, (e) => setMessage(e.message));
  }, [connection, token]);
  useFocusEffect(loadQuestions);

  if (!token || !guide) return <Locked />;
  const run = (p: Promise<unknown>) => p.then(() => { setMessage(''); loadQuestions(); }, (e) => setMessage(e.message));

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Guide',
          headerRight: () => <HeaderButton icon={{ ios: 'plus', other: 'add' }} label="Add" spoken="Add a note" onPress={() => router.push('/add')} />,
        }}
      />
      {message ? <T live>{message}</T> : null}

      <Section title="To answer" note="Someone asked these and your notes did not cover them.">
        {questions.map((q) => (
          <Item
            key={q.id}
            label={q.text}
            onPress={() => router.push({ pathname: '/add', params: { question: q.text, questionId: q.id } })}
            trailing={{ label: 'Dismiss', onPress: () => run(change(`/questions/${q.id}/resolve`, 'POST')) }}
          />
        ))}
      </Section>

      <Section title="Notes">
        {guide.notes.map((n) => (
          <Item
            key={n.id}
            label={n.title}
            detail={n.author === 'child' ? `${guide.child.name}’s own words. ${n.body}` : n.body}
            onPress={() => router.push({ pathname: '/add', params: { id: n.id } })}
          />
        ))}
      </Section>

      <Section title="Emergency steps">
        {guide.protocols.map((p) => (
          <Item key={p.id} label={p.title} onPress={() => router.push({ pathname: '/protocol', params: { id: p.id } })} />
        ))}
        <Item tone="accent" label="Add emergency steps" onPress={() => router.push('/protocol')} />
      </Section>

      <Section title="Settings">
        <Item label="Names and numbers" onPress={() => router.push('/details')} />
        <Item tone="accent" label="Lock the guide" onPress={lock} />
        <Item
          tone="danger"
          label="Delete everything"
          onPress={() => confirm('Delete everything?', 'All notes, recordings, emergency steps and questions will be removed. This cannot be undone.', 'Delete', () => run(change('/data', 'DELETE')))}
        />
      </Section>
    </Screen>
  );
}
