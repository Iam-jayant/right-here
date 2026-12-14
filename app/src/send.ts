import { router } from 'expo-router';
import { useState } from 'react';
import { useStore } from './store';

/** Asks a question and opens the right screen. */
export function useSend() {
  const { ask } = useStore();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    async send(text: string) {
      if (!text.trim() || busy) return;
      setBusy(true);
      const result = await ask(text.trim());
      setBusy(false);
      if (result.status === 'emergency') router.navigate({ pathname: '/emergency', params: { id: result.protocolId ?? '' } });
      else router.push('/answer');
    },
  };
}
