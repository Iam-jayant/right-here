import { networkInterfaces } from 'node:os';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { hashPin } from './auth';
import { loadConfig } from './config';
import { openStore } from './db';
import { deepgram } from './providers/deepgram';
import { fakeSelector, fakeTranscriber } from './providers/fake';
import { chain } from './providers/chain';
import { gemini, geminiExtractor } from './providers/gemini';
import { seed } from './seed';

const config = loadConfig();
const store = openStore(config.dataDir, config.secret);
if (!store.child()) seed(store, config.mumPin);
else store.setPinHash(hashPin(config.mumPin));
store.sweepAudio();

const app = createApp({
  config,
  store,
  select: !config.geminiKey
    ? fakeSelector
    : chain(config.geminiModels.map((name) => ({ name, select: gemini(config.geminiKey, name) })), { log: console.log }),
  backup: config.geminiKey ? fakeSelector : undefined,
  extract: config.geminiKey ? geminiExtractor(config.geminiKey, config.geminiModels) : undefined,
  transcribe: !config.deepgramKey ? fakeTranscriber : deepgram(config.deepgramKey),
  log: console.log,
});

serve({ fetch: app.fetch, port: config.port, hostname: '0.0.0.0' }, () => {
  const addresses = Object.values(networkInterfaces()).flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => `http://${n!.address}:${config.port}`);
  console.log(`Server ready on http://localhost:${config.port} ${addresses.join(' ')}`);
  console.log(`Family code: ${config.familyCode}`);
  if (!config.geminiKey) console.log('DEMO: no Gemini key, so matching is by shared words.');
  if (!config.deepgramKey) console.log('DEMO: no Deepgram key, so speech is not turned into text.');
});
