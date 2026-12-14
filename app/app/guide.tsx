import type { Question } from '@right-here/shared';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { request } from '../src/api';
import { useStore } from '../src/store';
import { Button, Item, Screen, Section, T, confirm } from '../src/ui';

export default function GuideScreen() {
  const { guide, token, connection, change, lock } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [message, setMessage] = useState('');

  const loadQuestions = useCallback(() => {
    if (token) request<Question[]>(connection, '/questions', { token }).then(setQuestions, (e) => setMessage(e.message));
  }, [connection, token]);
  useFocusEffect(loadQuestions);

  if (!token) return <Redirect href="/unlock" />;
  if (!guide) return null;
  const run = (p: Promise<unknown>) => p.then(() => { setMessage(''); loadQuestions(); }, (e) => setMessage(e.message));

  return (
    <Screen footer={<Button kind="primary" icon={{ ios: 'plus', other: 'add' }} label="Add a note" onPress={() => router.push('/add')} />}>
      {message ? <T live>{message}</T> : null}

      <Section title="Asked, but not in your notes" note="Tap a question to answer it.">
        {questions.map((q) => (
          <Item
            key={q.id}
            label={q.text}
            onPress={() => router.push({ pathname: '/add', params: { question: q.text, questionId: q.id } })}
            trailing={{ label: 'Dismiss', onPress: () => run(change(`/questions/${q.id}/resolve`, 'POST')) }}
          />
        ))}
      </Section>

      <Section title={`Notes (${guide.notes.length})`}>
        {guide.notes.map((n) => (
          <Item
            key={n.id}
            label={n.title}
            detail={n.author === 'child' ? `${guide.child.name}'s own words. ${n.body}` : n.body}
            onPress={() => router.push({ pathname: '/add', params: { id: n.id } })}
          />
        ))}
      </Section>

      <Section title="Emergency steps">
        {guide.protocols.map((p) => (
          <Item key={p.id} label={p.title} icon={{ ios: 'cross.case.fill', other: 'medical_services' }} onPress={() => router.push({ pathname: '/protocol', params: { id: p.id } })} />
        ))}
        <Item label="Add emergency steps" icon={{ ios: 'plus', other: 'add' }} onPress={() => router.push('/protocol')} />
      </Section>

      <Section>
        <Item label="Names and numbers" icon={{ ios: 'phone.fill', other: 'call' }} onPress={() => router.push('/details')} />
        <Item label="Lock and go back" icon={{ ios: 'lock.fill', other: 'lock' }} onPress={() => { lock(); router.dismissAll(); }} />
      </Section>

      <Section>
        <Item
          danger
          label="Delete everything"
          onPress={() => confirm('Delete everything?', 'All notes, recordings, emergency steps and questions will be removed. This cannot be undone.', 'Delete', () => run(change('/data', 'DELETE')))}
        />
      </Section>
    </Screen>
  );
}
