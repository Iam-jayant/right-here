import { router } from 'expo-router';
import { useState } from 'react';
import { useStore } from '../src/store';
import { Button, Field, Item, Screen, Section, T } from '../src/ui';

export default function Setup() {
  const { ready, connection } = useStore();
  return ready ? <Form key={connection.server} /> : <Screen><T>Loading</T></Screen>;
}

function Form() {
  const { connection, connect, problem } = useStore();
  const [server, setServer] = useState(connection.server);
  const [code, setCode] = useState(connection.code);
  const [advanced, setAdvanced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <Screen>
      <Section title="Before you start">
        <Item label="Recordings go to Deepgram to be written down" />
        <Item label="Notes and questions go to Google to find the right note" />
        <Item label="Not a medical device. It never calls anyone by itself" />
        <Item label="Mum can delete everything at any time" />
      </Section>
      <Field label="Family code" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} />
      {failed ? <T live>{problem || 'Could not connect.'}</T> : null}
      {advanced ? <Field label="Server address" value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} keyboardType="url" /> : (
        <Section><Item tone="accent" label="Change server address" onPress={() => setAdvanced(true)} /></Section>
      )}
      <Button
        kind="primary"
        label={busy ? 'Connecting' : 'I understand. Connect'}
        disabled={busy || !code.trim()}
        onPress={async () => {
          setBusy(true);
          const ok = await connect({ server: server.trim().replace(/\/$/, ''), code: code.trim() });
          setBusy(false);
          setFailed(!ok);
          if (!ok) setAdvanced(true);
          else router.replace('/');
        }}
      />
    </Screen>
  );
}
