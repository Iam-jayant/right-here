import { findGaps, type Question, type Report } from '@right-here/shared';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { request } from '../../../src/api';
import { PinPrompt } from '../../../src/pin';
import { useStore } from '../../../src/store';
import { HeaderButton, Item, Screen, Section, T, confirm } from '../../../src/ui';

export default function GuideScreen() {
  const { guide, token, connection, change, lock } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [message, setMessage] = useState('');

  const loadQuestions = useCallback(() => {
    if (!token) return;
    request<Question[]>(connection, '/questions', { token }).then(setQuestions, (e) => setMessage(e.message));
    request<Report[]>(connection, '/reports', { token }).then(setReports, (e) => setMessage(e.message));
  }, [connection, token]);
  useFocusEffect(loadQuestions);

  if (!token || !guide) return <PinPrompt title="Guide" message={`Only ${guide?.child.mumName ?? 'Mum'} can change the guide.`} />;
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

      <Section title="What happened">
        {reports.slice(0, 10).map((r) => (
          <Item
            key={r.id}
            label={`${r.readAt ? '' : 'New: '}${new Date(r.createdAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}${r.emergencyWords ? ', mentions an emergency' : ''}`}
            detail={r.text}
            onPress={() => router.push({ pathname: '/report-view', params: { id: r.id } })}
          />
        ))}
      </Section>

      <Section title="Worth adding" note="Basics your notes may not cover yet.">
        {findGaps(guide.child.name, guide.notes, guide.protocols).map((gap) => (
          <Item
            key={gap.id}
            label={gap.question}
            onPress={() => (gap.id === 'emergency' ? router.push('/protocol') : router.push({ pathname: '/add', params: { prompt: gap.question } }))}
          />
        ))}
      </Section>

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
