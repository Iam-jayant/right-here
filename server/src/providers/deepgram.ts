import { fetchRetry } from './http';
import type { Transcriber } from './types';

export const deepgram = (key: string): Transcriber => async (audio, mime) => {
  const res = await fetchRetry(
    'https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&mip_opt_out=true',
    { method: 'POST', headers: { Authorization: `Token ${key}`, 'Content-Type': mime }, body: audio as BodyInit },
    10_000,
  );
  const data: any = await res.json();
  const best = data?.results?.channels?.[0]?.alternatives?.[0];
  return { text: String(best?.transcript ?? '').trim(), confidence: Number(best?.confidence ?? 0) };
};
