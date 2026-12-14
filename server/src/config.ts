import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Config = {
  port: number;
  familyCode: string;
  mumPin: string;
  secret: string;
  dataDir: string;
  demo: boolean;
  deepgramKey: string;
  geminiKey: string;
  geminiModels: string[];
};

export function loadConfig(): Config {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const envFile = resolve(root, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const env = process.env;
  // FAKE_AI=1 ignores both keys. A missing key only switches off its own service.
  const fake = env.FAKE_AI === '1';
  const deepgramKey = fake ? '' : (env.DEEPGRAM_API_KEY?.trim() ?? '');
  const geminiKey = fake ? '' : (env.GEMINI_API_KEY?.trim() ?? '');
  return {
    port: Number(env.PORT) || 8787,
    familyCode: env.FAMILY_CODE?.trim() || 'maya-home',
    mumPin: env.MUM_PIN?.trim() || '2468',
    secret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
    dataDir: resolve(root, env.DATA_DIR || 'data'),
    demo: !deepgramKey || !geminiKey,
    deepgramKey,
    geminiKey,
    // Tried in this order.
    geminiModels: (env.GEMINI_MODELS || 'gemini-3.5-flash-lite,gemini-3.6-flash,gemini-3.8-flash')
      .split(',').map((m) => m.trim()).filter(Boolean),
  };
}
