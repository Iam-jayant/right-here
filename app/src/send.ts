import { router } from 'expo-router';
import { useState } from 'react';
import { useStore } from './store';

/** Asks a question and opens the right screen. `leave` closes the typing sheet first. */
export function useSend(leave = false) {
  const { ask } = useStore();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    async send(text: string) {
      if (!text.trim() || busy) return;
      setBusy(true);
      const result = await ask(text.trim());
      setBusy(false);
      if (leave) router.back();
      router.push(result.status === 'emergency' ? { pathname: '/emergency', params: { id: result.protocolId ?? '' } } : '/answer');
    },
  };
}
