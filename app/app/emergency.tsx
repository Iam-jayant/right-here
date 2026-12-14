import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useStore } from '../src/store';
import { Button, CallButton, Card, Screen, T } from '../src/ui';

export default function Emergency() {
  const { guide } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const child = guide?.child;
  const all = guide?.protocols ?? [];
  const chosen = all.filter((p) => p.id === id);
  const shown = chosen.length ? chosen : all;

  return (
    <Screen
      footer={
        <>
          <CallButton kind="danger" name={`emergency (${child?.emergencyNumber ?? '112'})`} number={child?.emergencyNumber ?? '112'} />
          {child ? <CallButton name={child.mumName} number={child.mumPhone} /> : null}
        </>
      }
    >
      <T kind="title" live>If in danger, call for help first.</T>
      {shown.length === 0 ? <T>No emergency steps have been added.</T> : null}
      {shown.map((p) => (
        <Card key={p.id}>
          <T kind="heading">{p.title}</T>
          {p.steps.map((step, i) => <T key={i} kind="quote">{i + 1}. {step}</T>)}
          <Button label="Read aloud" onPress={() => { Speech.stop(); Speech.speak(p.steps.join(' ')); }} />
        </Card>
      ))}
      <Button label="Back" onPress={() => { Speech.stop(); router.back(); }} />
    </Screen>
  );
}
