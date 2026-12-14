import { useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../src/store';
import { Button, CallButton, Screen, Section, T, useColors } from '../src/ui';

export default function Emergency() {
  const c = useColors();
  const { guide } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const child = guide?.child;
  const all = guide?.protocols ?? [];
  const chosen = all.filter((p) => p.id === id);
  const shown = chosen.length ? chosen : all;
  const number = child?.emergencyNumber ?? '112';
  // Reading aloud stops when the screen is left.
  useEffect(() => () => void Speech.stop(), []);

  return (
    <Screen
      footer={
        <>
          <CallButton kind="danger" name={`emergency (${number})`} number={number} />
          {child ? <CallButton name={child.mumName} number={child.mumPhone} /> : null}
        </>
      }
    >
      <T kind="title" live>If in danger, call for help first.</T>
      {shown.length === 0 ? <T>No emergency steps have been added.</T> : null}
      {shown.map((p) => (
        <View key={p.id} style={styles.block}>
          <Section title={p.title}>
            {p.steps.map((step, i) => (
              <View key={i} style={styles.step}>
                <View style={[styles.number, { backgroundColor: c.redTint }]}>
                  <Text style={[styles.digit, { color: c.red }]}>{i + 1}</Text>
                </View>
                <View style={styles.fill}><T kind="large">{step}</T></View>
              </View>
            ))}
          </Section>
          <Button
            icon={{ ios: 'speaker.wave.2.fill', other: 'volume_up' }}
            label="Read aloud"
            onPress={() => { Speech.stop(); Speech.speak(p.steps.join(' ')); }}
          />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  block: { gap: 12 },
  step: { flexDirection: 'row', gap: 12, padding: 16 },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 17, fontWeight: '600' },
});
