import type { Protocol, Question } from '@right-here/shared';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { newId, request } from '../src/api';
import { useStore } from '../src/store';
import { Button, Card, Field, Row, Screen, T } from '../src/ui';

/** A button that needs a second press. */
function Confirm({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <Button kind={sure ? 'danger' : 'plain'} label={sure ? `Press again: ${label}` : label} onPress={() => (sure ? onConfirm() : setSure(true))} />
  );
}

function ProtocolForm({ protocol, onDone }: { protocol?: Protocol; onDone: (m: string) => void }) {
  const { change } = useStore();
  const [id] = useState(() => protocol?.id ?? newId('p'));
  const [title, setTitle] = useState(protocol?.title ?? '');
  const [triggers, setTriggers] = useState(protocol?.triggers.join(', ') ?? '');
  const [steps, setSteps] = useState(protocol?.steps.join('\n') ?? '');
  const split = (text: string, by: RegExp) => text.split(by).map((s) => s.trim()).filter(Boolean);

  return (
    <Card>
      <Field label="Name of the emergency" value={title} onChangeText={setTitle} />
      <Field label="Words that should show these steps, separated by commas" value={triggers} onChangeText={setTriggers} />
      <Field label="Steps, one per line. Best copied from your doctor's plan." value={steps} onChangeText={setSteps} multiline />
      <Button
        kind="primary"
        label="I have checked these steps. Save"
        disabled={!title.trim() || !split(triggers, /,/).length || !split(steps, /\n/).length}
        onPress={() =>
          change(`/protocols/${id}`, 'PUT', { title, triggers: split(triggers, /,/), steps: split(steps, /\n/) })
            .then(() => onDone(''), (e) => onDone(e.message))
        }
      />
      {protocol ? <Confirm label="Delete these steps" onConfirm={() => change(`/protocols/${id}`, 'DELETE').then(() => onDone(''), (e) => onDone(e.message))} /> : null}
    </Card>
  );
}

export default function GuideScreen() {
  const { guide, token, connection, change, lock } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [details, setDetails] = useState<null | { name: string; mumName: string; mumPhone: string; emergencyNumber: string }>(null);
  const [message, setMessage] = useState('');

  const loadQuestions = useCallback(() => {
    if (token) request<Question[]>(connection, '/questions', { token }).then(setQuestions, (e) => setMessage(e.message));
  }, [connection, token]);
  useFocusEffect(loadQuestions);

  if (!token) return <Redirect href="/unlock" />;
  if (!guide) return null;
  const done = (error: string) => {
    setMessage(error);
    if (!error) {
      setEditing(null);
      setDetails(null);
    }
  };
  const run = (p: Promise<unknown>) => p.then(() => { done(''); loadQuestions(); }, (e) => done(e.message));

  return (
    <Screen footer={<Button kind="primary" label="Add a note" onPress={() => router.push('/add')} />}>
      {message ? <T live>{message}</T> : null}

      <T kind="heading">Asked, but not in your notes ({questions.length})</T>
      {questions.map((q) => (
        <Card key={q.id}>
          <T>{q.text}</T>
          <Row>
            <Button kind="primary" label="Answer it" onPress={() => router.push({ pathname: '/add', params: { question: q.text, questionId: q.id } })} />
            <Button label="Dismiss" onPress={() => run(change(`/questions/${q.id}/resolve`, 'POST'))} />
          </Row>
        </Card>
      ))}

      <T kind="heading">Your notes ({guide.notes.length})</T>
      {guide.notes.map((n) => (
        <Card key={n.id}>
          <T kind="heading">{n.title}</T>
          <T>{n.body}</T>
          {n.author === 'child' ? <T kind="soft">{guide.child.name}'s own words</T> : null}
          <Row>
            <Button label="Edit" onPress={() => router.push({ pathname: '/add', params: { id: n.id } })} />
            <Confirm label="Delete" onConfirm={() => run(change(`/notes/${n.id}`, 'DELETE'))} />
          </Row>
        </Card>
      ))}

      <T kind="heading">Emergency steps</T>
      {guide.protocols.map((p) =>
        editing === p.id ? <ProtocolForm key={p.id} protocol={p} onDone={done} /> : (
          <Button key={p.id} label={`Edit: ${p.title}`} onPress={() => setEditing(p.id)} />
        ),
      )}
      {editing === 'new' ? <ProtocolForm onDone={done} /> : <Button label="Add emergency steps" onPress={() => setEditing('new')} />}

      <T kind="heading">Names and numbers</T>
      {details ? (
        <Card>
          <Field label="Child's name" value={details.name} onChangeText={(name) => setDetails({ ...details, name })} />
          <Field label="Your name" value={details.mumName} onChangeText={(mumName) => setDetails({ ...details, mumName })} />
          <Field label="Your phone number" value={details.mumPhone} onChangeText={(mumPhone) => setDetails({ ...details, mumPhone })} keyboardType="phone-pad" />
          <Field label="Emergency number" value={details.emergencyNumber} onChangeText={(emergencyNumber) => setDetails({ ...details, emergencyNumber })} keyboardType="phone-pad" />
          <Button kind="primary" label="Save" onPress={() => run(change('/child', 'PUT', details))} />
        </Card>
      ) : <Button label="Edit names and numbers" onPress={() => setDetails(guide.child)} />}

      <Button label="Lock and go back" onPress={() => { lock(); router.dismissAll(); }} />
      <Confirm label="Delete everything" onConfirm={() => run(change('/data', 'DELETE'))} />
    </Screen>
  );
}
