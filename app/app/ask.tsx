import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useSend } from '../src/send';
import { Button, Field, Screen, T } from '../src/ui';

export default function Ask() {
  const params = useLocalSearchParams<{ text?: string }>();
  const [question, setQuestion] = useState(params.text ?? '');
  const { send, busy } = useSend(true);

  return (
    <Screen>
      {params.text ? <T live>I may have heard this wrong. Check the words.</T> : null}
      <Field label="What is happening?" value={question} onChangeText={setQuestion} maxLength={500} multiline autoFocus />
      <Button kind="primary" label={busy ? 'Looking' : 'Ask'} disabled={busy || !question.trim()} onPress={() => send(question)} />
    </Screen>
  );
}
