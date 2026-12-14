import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { request } from './api';
import { useStore } from './store';
import { Button, T } from './ui';

export type Heard = { audioId: string; text: string; confidence: number };

async function readRecording(uri: string): Promise<{ body: BodyInit; type: string }> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    return { body: blob, type: blob.type.split(';')[0] || 'audio/webm' };
  }
  return { body: (await new File(uri).bytes()) as BodyInit, type: 'audio/mp4' };
}

/** Tap to start, tap to stop. Stops by itself at the limit. */
export function TalkButton({ label, maxSeconds, onHeard }: { label: string; maxSeconds: number; onHeard: (heard: Heard) => void }) {
  const { connection } = useStore();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<'idle' | 'starting' | 'recording' | 'sending'>('idle');
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  async function start() {
    setError('');
    setState('starting');
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) {
        setError('The microphone is off for this app. You can type instead.');
        return setState('idle');
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setState('recording');
      timer.current = setTimeout(() => stopRef.current(), maxSeconds * 1000);
    } catch {
      setError('Recording did not start. You can type instead.');
      setState('idle');
    }
  }

  async function stop() {
    if (timer.current) clearTimeout(timer.current);
    setState('sending');
    try {
      await recorder.stop();
      // Otherwise iPhones keep playing sound through the earpiece.
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const { body, type } = await readRecording(recorder.uri!);
      onHeard(await request<Heard>(connection, '/transcribe', { method: 'POST', body, type, timeoutMs: 30_000 }));
    } catch (e) {
      setError((e as Error).message || 'Could not hear that. Type it instead.');
    }
    setState('idle');
  }
  stopRef.current = stop;

  return (
    <>
      {error ? <T kind="soft" live>{error}</T> : null}
      <Button
        kind={state === 'recording' ? 'danger' : 'primary'}
        disabled={state === 'starting' || state === 'sending'}
        label={state === 'recording' ? 'Stop' : state === 'sending' ? 'Listening to it…' : label}
        onPress={state === 'recording' ? stop : start}
      />
    </>
  );
}

/** Sound starts only when this is pressed. */
export function PlayButton({ path, name }: { path: string; name: string }) {
  const { connection } = useStore();
  const player = useAudioPlayer({ uri: connection.server + path });
  return (
    <Button
      label={`Play ${name}'s voice`}
      onPress={async () => {
        await player.seekTo(0);
        player.play();
      }}
    />
  );
}
