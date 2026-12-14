import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAnnounce, useScreenReader } from './a11y';
import { request } from './api';
import { useStore } from './store';
import { Button, Icon, T, tap, useColors } from './ui';

export type Heard = { audioId: string; text: string; confidence: number };
type State = 'idle' | 'starting' | 'recording' | 'sending';

/** Longer than this counts as holding, so letting go stops the recording. */
const HOLD_MS = 600;

async function readRecording(uri: string): Promise<{ body: BodyInit; type: string }> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    return { body: blob, type: blob.type.split(';')[0] || 'audio/webm' };
  }
  return { body: (await new File(uri).bytes()) as BodyInit, type: 'audio/mp4' };
}

/** Hold and let go, or tap to start and tap to stop. Stops by itself at the limit. */
function useTalk(maxSeconds: number, onHeard: (heard: Heard) => void) {
  const { connection } = useStore();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const press = useRef({ state: 'idle' as State, at: 0, releasedEarly: false });
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const move = (next: State) => {
    press.current.state = next;
    setState(next);
  };

  async function start() {
    setError('');
    press.current.releasedEarly = false;
    move('starting');
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) {
        setError('The microphone is off for this app. You can type instead.');
        return move('idle');
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      tap();
      move('recording');
      timer.current = setTimeout(() => stopRef.current(), maxSeconds * 1000);
      // They held and let go while the microphone was still starting.
      if (press.current.releasedEarly) stopRef.current();
    } catch {
      setError('Recording did not start. You can type instead.');
      move('idle');
    }
  }

  async function stop() {
    if (press.current.state !== 'recording') return;
    if (timer.current) clearTimeout(timer.current);
    move('sending');
    tap();
    try {
      await recorder.stop();
      // Otherwise iPhones keep playing sound through the earpiece.
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const { body, type } = await readRecording(recorder.uri!);
      onHeard(await request<Heard>(connection, '/transcribe', { method: 'POST', body, type, timeoutMs: 30_000 }));
    } catch (e) {
      setError((e as Error).message || 'Could not hear that. Type it instead.');
    }
    move('idle');
  }
  stopRef.current = stop;
  useAnnounce(state === 'recording' ? 'Recording' : state === 'sending' ? 'Writing down your words' : error, 100);

  return {
    state,
    error,
    toggle() {
      if (press.current.state === 'recording') stop();
      else if (press.current.state === 'idle') start();
    },
    pressIn() {
      if (press.current.state === 'recording') return void stop();
      if (press.current.state !== 'idle') return;
      press.current.at = Date.now();
      start();
    },
    pressOut() {
      if (Date.now() - press.current.at < HOLD_MS) return;
      if (press.current.state === 'starting') press.current.releasedEarly = true;
      else stop();
    },
  };
}

/** The ask bar: type, or hold or tap the microphone inside it. */
export function AskBar({ busy, onSend, onNote }: { busy: boolean; onSend: (text: string) => void; onNote: (note: string) => void }) {
  const c = useColors();
  const [text, setText] = useState('');
  const reader = useScreenReader();
  const { state, error, pressIn, pressOut, toggle } = useTalk(30, (heard) => {
    if (!heard.text) return onNote('Voice to text is off in demo mode. Type instead.');
    // Unsure hearing is left in the box to check, not sent.
    if (heard.confidence < 0.7) {
      setText(heard.text);
      return onNote('I may have heard this wrong. Check the words, then send.');
    }
    onNote('');
    onSend(heard.text);
  });
  const recording = state === 'recording';
  const typed = text.trim().length > 0 && !recording;
  const submit = () => {
    if (!typed) return;
    onSend(text);
    setText('');
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.bar, { backgroundColor: c.cell, borderColor: recording ? c.red : c.edge }]}>
        <TextInput
          accessibilityLabel="What is happening?"
          placeholder={recording ? 'Listening. Tap to stop' : state === 'sending' || busy ? 'One moment' : 'What is happening?'}
          placeholderTextColor={c.soft}
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          returnKeyType="send"
          maxLength={500}
          style={[styles.input, { color: c.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={typed ? 'Send' : recording ? 'Stop recording' : 'Speak your question'}
          disabled={state === 'sending' || busy}
          onPressIn={typed || reader ? undefined : pressIn}
          onPressOut={typed || reader ? undefined : pressOut}
          onPress={typed ? submit : reader ? toggle : undefined}
          style={[styles.round, { backgroundColor: recording ? c.red : c.accent, opacity: state === 'sending' || busy ? 0.5 : 1 }]}
        >
          <Icon
            name={typed ? { ios: 'arrow.up', other: 'arrow_upward' } : recording ? { ios: 'stop.fill', other: 'stop' } : { ios: 'mic.fill', other: 'mic' }}
            size={26}
            color={recording ? '#FFFFFF' : c.onAccent}
          />
        </Pressable>
      </View>
      {error ? <T kind="soft" live>{error}</T> : null}
    </View>
  );
}

/** A full-width record button, for longer notes. */
export function RecordButton({ onHeard }: { onHeard: (heard: Heard) => void }) {
  const c = useColors();
  const reader = useScreenReader();
  const { state, error, pressIn, pressOut, toggle } = useTalk(120, onHeard);
  const recording = state === 'recording';
  const ink = recording ? '#FFFFFF' : c.onAccent;
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : 'Record'}
        disabled={state === 'sending'}
        onPressIn={reader ? undefined : pressIn}
        onPressOut={reader ? undefined : pressOut}
        onPress={reader ? toggle : undefined}
        accessibilityHint="Up to two minutes."
        style={[styles.record, { backgroundColor: recording ? c.red : c.accent, opacity: state === 'sending' ? 0.5 : 1 }]}
      >
        <Icon name={recording ? { ios: 'stop.fill', other: 'stop' } : { ios: 'mic.fill', other: 'mic' }} size={24} color={ink} />
        <Text style={[styles.recordText, { color: ink }]}>{recording ? 'Stop' : state === 'sending' ? 'One moment' : 'Record'}</Text>
      </Pressable>
      {error ? <T kind="soft" live center>{error}</T> : null}
    </View>
  );
}

/** Sound starts only when this is pressed. */
export function PlayButton({ path, name }: { path: string; name: string }) {
  const { connection } = useStore();
  const player = useAudioPlayer({ uri: connection.server + path });
  return (
    <Button
      icon={{ ios: 'play.fill', other: 'play_arrow' }}
      label={`Hear ${name}`}
      onPress={async () => {
        await player.seekTo(0);
        player.play();
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 32, paddingLeft: 20, paddingRight: 6, minHeight: 64 },
  input: { flex: 1, fontSize: 19, paddingVertical: 12, minWidth: 0 },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  record: { flexDirection: 'row', gap: 10, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  recordText: { fontSize: 17, fontWeight: '600' },
});
