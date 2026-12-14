import { router } from 'expo-router';
import { useState } from 'react';
import { useStore } from '../src/store';
import { Button, Card, Field, Screen, T } from '../src/ui';

export default function Setup() {
  const { ready, connection } = useStore();
  return ready ? <Form key={connection.server} /> : <Screen><T>Loading…</T></Screen>;
}

function Form() {
  const { connection, connect, problem } = useStore();
  const [server, setServer] = useState(connection.server);
  const [code, setCode] = useState(connection.code);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <Screen>
      <Card>
        <T kind="heading">Before you start</T>
        <T>Recordings are sent to Deepgram to be written down. Notes and questions are sent to Google to find the matching note.</T>
        <T>This is not a medical device. It does not call anyone by itself.</T>
        <T>Mum can delete everything at any time.</T>
      </Card>
      <Field label="Family code" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} />
      <Field label="Server address" value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      {failed ? <T live>{problem || 'Could not connect.'}</T> : null}
      <Button
        kind="primary"
        label={busy ? 'Connecting…' : 'I understand. Connect'}
        disabled={busy || !code.trim()}
        onPress={async () => {
          setBusy(true);
          const ok = await connect({ server: server.trim().replace(/\/$/, ''), code: code.trim() });
          setBusy(false);
          setFailed(!ok);
          if (ok) router.replace('/');
        }}
      />
    </Screen>
  );
}
