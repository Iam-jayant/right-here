import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { newId } from '../src/api';
import { PinPrompt } from '../src/pin';
import { useStore } from '../src/store';
import { Field, HeaderButton, Item, Screen, Section, T, confirm } from '../src/ui';

const split = (text: string, by: RegExp) => text.split(by).map((s) => s.trim()).filter(Boolean);

export default function ProtocolScreen() {
  const { guide, token, change } = useStore();
  const params = useLocalSearchParams<{ id?: string }>();
  const existing = guide?.protocols.find((p) => p.id === params.id);
  const [id] = useState(() => existing?.id ?? newId('p'));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [triggers, setTriggers] = useState(existing?.triggers.join(', ') ?? '');
  const [steps, setSteps] = useState(existing?.steps.join('\n') ?? '');
  const [message, setMessage] = useState('');

  if (!token) return <PinPrompt title="Emergency steps" message="The guide locked. Enter your PIN to carry on. Your steps are kept." />;
  const run = (p: Promise<unknown>) => p.then(() => router.back(), (e) => setMessage(e.message));
  const ready = title.trim() && split(triggers, /,/).length && split(steps, /\n/).length;

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              label="Save"
              spoken="I have checked these steps. Save"
              disabled={!ready}
              onPress={() => run(change(`/protocols/${id}`, 'PUT', { title, triggers: split(triggers, /,/), steps: split(steps, /\n/) }))}
            />
          ),
        }}
      />
      <T kind="soft">Fill in all three boxes, then check every step before you save.</T>
      {message ? <T live>{message}</T> : null}
      <Field label="Name of the emergency" value={title} onChangeText={setTitle} />
      <Field label="Words that should show these steps, separated by commas" value={triggers} onChangeText={setTriggers} autoCapitalize="none" />
      <Field label="Steps, one per line. Best copied from your doctor's plan" value={steps} onChangeText={setSteps} multiline />
      {existing ? (
        <Section>
          <Item
            tone="danger"
            label="Delete these steps"
            onPress={() => confirm('Delete these steps?', 'The person looking after your child will no longer see them.', 'Delete', () => run(change(`/protocols/${id}`, 'DELETE')))}
          />
        </Section>
      ) : null}
    </Screen>
  );
}
