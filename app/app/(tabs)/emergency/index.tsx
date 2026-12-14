import { Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../../../src/store';
import { CallButton, Item, Screen, Section, T, useColors } from '../../../src/ui';

export default function Emergency() {
  const c = useColors();
  const { guide } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const child = guide?.child;
  const all = guide?.protocols ?? [];
  // The protocol that matched a question comes first; the others stay available.
  const shown = [...all].sort((a, b) => Number(b.id === id) - Number(a.id === id));
  const number = child?.emergencyNumber ?? '112';
  useEffect(() => () => void Speech.stop(), []);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Emergency' }} />
      <View style={styles.calls}>
        <T kind="headline" live>If in danger, call for help first.</T>
        <CallButton kind="danger" name={`emergency, ${number}`} number={number} />
        {child ? <CallButton name={child.mumName} number={child.mumPhone} /> : null}
      </View>
      {shown.length === 0 ? <T kind="soft">No emergency steps have been added yet.</T> : null}
      {shown.map((p) => (
        <Section key={p.id} title={p.title}>
          {p.steps.map((step, i) => (
            <View key={i} style={styles.step}>
              <Text style={[styles.digit, { color: c.red }]}>{i + 1}</Text>
              <View style={styles.fill}><T kind="large">{step}</T></View>
            </View>
          ))}
          <Item tone="accent" label="Read aloud" onPress={() => { Speech.stop(); Speech.speak(p.steps.join(' ')); }} />
        </Section>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  calls: { gap: 12 },
  step: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  digit: { fontSize: 20, lineHeight: 28, fontWeight: '700', minWidth: 16 },
});
