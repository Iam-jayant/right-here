import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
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

  return {
    state,
    error,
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

export function TalkButton({ label, maxSeconds, onHeard }: { label: string; maxSeconds: number; onHeard: (heard: Heard) => void }) {
  const c = useColors();
  const { state, error, pressIn, pressOut } = useTalk(maxSeconds, onHeard);
  const recording = state === 'recording';
  const busy = state === 'starting' || state === 'sending';
  const text = recording ? 'Listening. Let go or tap to stop' : state === 'sending' ? 'One moment' : label;

  return (
    <View style={styles.talk}>
      {error ? <T kind="soft" live center>{error}</T> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : label}
        accessibilityState={{ busy }}
        disabled={state === 'sending'}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={({ pressed }) => [
          styles.mic,
          { backgroundColor: recording ? c.red : c.accent, opacity: busy ? 0.5 : 1, transform: [{ scale: pressed || recording ? 0.95 : 1 }] },
        ]}
      >
        <Icon name={recording ? { ios: 'stop.fill', other: 'stop' } : { ios: 'mic.fill', other: 'mic' }} size={36} color={recording ? '#FFFFFF' : c.onAccent} />
      </Pressable>
      <T kind="soft" live center>{text}</T>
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
  talk: { alignItems: 'center', gap: 8 },
  mic: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
