import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../../../src/store';
import { hues } from '../../../src/theme';
import { Button, Card, Icon, Screen, T, dial, tap, useColors } from '../../../src/ui';

/** The big red card: one press opens the dialler with the number filled in. */
function CallCard({ number }: { number: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${number}`}
      accessibilityHint="Opens your phone with the number. You press call."
      onPress={() => dial(number)}
      style={({ pressed }) => [styles.call, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      <View style={styles.callIcon}>
        <Icon name={{ ios: 'phone.fill', other: 'call' }} size={30} color={hues.red} />
      </View>
      <View style={styles.fill}>
        <Text style={styles.callNumber}>Call {number}</Text>
        <Text style={styles.callHint}>If in danger, call first</Text>
      </View>
    </Pressable>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Counts up, so whoever is there can tell the doctor how long it lasted. */
function Timer() {
  const c = useColors();
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (started === null) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [started]);
  const seconds = started === null ? 0 : Math.max(0, Math.floor((now - started) / 1000));

  return (
    <View style={[styles.timer, { backgroundColor: c.field }]}>
      <Text accessibilityLabel={`Time passed ${clock(seconds)}`} style={[styles.time, { color: c.text }]}>{clock(seconds)}</Text>
      <View style={styles.fill} />
      <Button
        kind={started === null ? 'primary' : 'secondary'}
        label={started === null ? 'Start timer' : 'Reset timer'}
        onPress={() => {
          tap();
          setNow(Date.now());
          setStarted(started === null ? Date.now() : null);
        }}
      />
    </View>
  );
}

export default function Emergency() {
  const c = useColors();
  const { guide, noteOpened } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const child = guide?.child;
  const all = guide?.protocols ?? [];
  // The steps that matched a question come first; the others stay available.
  const shown = [...all].sort((a, b) => Number(b.id === id) - Number(a.id === id));
  const first = shown[0]?.title;
  useFocusEffect(useCallback(() => {
    if (first) noteOpened(`Emergency steps: ${first}`);
  }, [first, noteOpened]));
  const [reading, setReading] = useState<string | null>(null);
  useEffect(() => () => void Speech.stop(), []);

  function read(id: string, text: string) {
    Speech.stop();
    if (reading === id) return setReading(null);
    setReading(id);
    Speech.speak(text, { onDone: () => setReading(null) });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Emergency' }} />
      <View style={styles.calls}>
        <CallCard number={child?.emergencyNumber ?? '911'} />
        {child?.mumPhone ? <Button icon={{ ios: 'phone.fill', other: 'call' }} label={`Call ${child.mumName}`} onPress={() => dial(child.mumPhone)} /> : null}
      </View>
      {shown.length === 0 ? <T kind="soft">No emergency steps have been added yet.</T> : null}
      {shown.map((p) => (
        <Card key={p.id} title={p.title} icon={{ ios: 'cross.case.fill', other: 'medical_services' }} hue="red">
          <Timer />
          {p.steps.map((step, i) => (
            <View key={i} accessible accessibilityLabel={`Step ${i + 1} of ${p.steps.length}. ${step}`} style={styles.step}>
              <View style={styles.dot}><Text maxFontSizeMultiplier={1.2} style={styles.digit}>{i + 1}</Text></View>
              <Text style={[styles.words, { color: c.text }]}>{step}</Text>
            </View>
          ))}
          <Button
            icon={reading === p.id ? { ios: 'stop.fill', other: 'stop' } : { ios: 'speaker.wave.2.fill', other: 'volume_up' }}
            label={reading === p.id ? 'Stop reading' : 'Read aloud'}
            onPress={() => read(p.id, p.steps.join(' '))}
          />
        </Card>
      ))}
      {child ? <Button label={`Tell ${child.mumName} what happened`} onPress={() => router.push('/report')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  calls: { gap: 12 },
  call: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: hues.red, borderRadius: 22, padding: 20, minHeight: 108 },
  callIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  callNumber: { color: '#FFFFFF', fontSize: 30, lineHeight: 36, fontWeight: '700' },
  callHint: { color: '#FFFFFF', fontSize: 15, lineHeight: 20 },
  timer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderRadius: 14, padding: 8, paddingLeft: 16, gap: 12 },
  time: { fontSize: 34, fontWeight: '600', fontVariant: ['tabular-nums'] },
  step: { flexDirection: 'row', gap: 14 },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: hues.red, alignItems: 'center', justifyContent: 'center' },
  digit: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  words: { flex: 1, fontSize: 19, lineHeight: 27 },
});
