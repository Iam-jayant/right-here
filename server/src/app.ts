import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { askInputSchema, reportInputSchema, childInputSchema, idSchema, noteInputSchema, protocolInputSchema, type Guide } from '@right-here/shared';
import { answer } from './answer/pipeline';
import { checkPin, createLimit, createPinGate, issueToken, safeEqual, sign, validToken } from './auth';
import type { Config } from './config';
import type { Store } from './db';
import type { Extractor, Selector, Transcriber } from './providers/types';

/** The phone's network address; tests have none. */
function addressOf(c: Context): string {
  try {
    return getConnInfo(c).remote.address ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

type Deps = { clientId?: (c: Context) => string; config: Config; store: Store; select: Selector; backup?: Selector; extract?: Extractor; transcribe: Transcriber; log?: (line: string) => void };

class Problem extends Error {
  constructor(public status: 400 | 401 | 404 | 413 | 429 | 502, public code: string, message: string) {
    super(message);
  }
}

export function createApp({ config, store, select, backup, extract, transcribe, log, clientId = addressOf }: Deps) {
  const app = new Hono();
  const pinGate = createPinGate();
  // Each of these costs quota or credit.
  const modelAsks = createLimit(25);
  const recordings = createLimit(20);
  const reports = createLimit(20);
  const tooMany = (instead: string) => new Problem(429, 'too_many', `Too many at once. Wait a minute, ${instead}`);

  app.use('*', cors());
  app.use('*', async (c, next) => {
    const started = Date.now();
    await next();
    // Never log note text, questions, audio or query strings.
    log?.(`${randomUUID().slice(0, 8)} ${c.req.method} ${c.req.path} ${c.res.status} ${Date.now() - started}ms`);
  });
  app.onError((error, c) => {
    if (error instanceof Problem) return c.json({ error: { code: error.code, message: error.message } }, error.status);
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return c.json({ error: { code: 'bad_input', message: 'Some details are missing or too long.' } }, 400);
    }
    log?.(`error ${error.name}: ${error.message}`);
    return c.json({ error: { code: 'server_error', message: 'Something went wrong. Please try again.' } }, 500);
  });

  const family: MiddlewareHandler = async (c, next) => {
    if (!safeEqual(c.req.header('x-family-code') ?? '', config.familyCode)) {
      throw new Problem(401, 'wrong_code', 'The family code is not right.');
    }
    await next();
  };
  const mum: MiddlewareHandler = async (c, next) => {
    const token = c.req.header('authorization')?.replace(/^Bearer /, '') ?? '';
    if (!validToken(token, config.secret)) throw new Problem(401, 'locked', 'Enter the PIN again.');
    await next();
  };
  const paramId = (value: string | undefined) => idSchema.parse(value);

  app.get('/health', (c) => c.json({ ok: true, demo: config.demo }));

  // A signed link lets the audio player fetch a clip without custom headers.
  app.get('/audio/:id', async (c) => {
    const id = paramId(c.req.param('id'));
    if (!safeEqual(c.req.query('k') ?? '', sign(`audio:${id}`, config.secret))) {
      throw new Problem(401, 'wrong_code', 'This recording cannot be opened.');
    }
    const row = store.audioRow(id);
    if (!row) throw new Problem(404, 'not_found', 'That recording is gone.');
    const bytes = store.audioDir ? await readFile(join(store.audioDir, row.path)) : store.memoryAudio.get(id)!;
    const total = bytes.length;
    const headers: Record<string, string> = { 'Content-Type': row.mime, 'Accept-Ranges': 'bytes' };
    // Phone audio players ask for parts of a file.
    const range = /^bytes=(\d+)-(\d*)$/.exec(c.req.header('range') ?? '');
    if (range) {
      const start = Number(range[1]);
      const end = Math.min(range[2] ? Number(range[2]) : total - 1, total - 1);
      if (start <= end) {
        headers['Content-Range'] = `bytes ${start}-${end}/${total}`;
        return c.body(new Uint8Array(bytes.subarray(start, end + 1)), 206, headers);
      }
    }
    return c.body(new Uint8Array(bytes), 200, headers);
  });

  app.use('*', family);
  const small = bodyLimit({
    maxSize: 64 * 1024,
    onError: (c) => c.json({ error: { code: 'too_long', message: 'That is too long.' } }, 413),
  });
  app.use('*', (c, next) => (c.req.path === '/transcribe' ? next() : small(c, next)));

  app.get('/guide', (c) => {
    const guide: Guide = { child: store.child()!, notes: store.notes(), protocols: store.protocols(), demo: config.demo };
    return c.json(guide);
  });

  app.post('/session', async (c) => {
    const { pin } = z.object({ pin: z.string().max(12) }).parse(await c.req.json());
    const client = clientId(c);
    if (pinGate.locked(client)) throw new Problem(429, 'pin_locked', 'Too many wrong tries. Wait five minutes.');
    const ok = checkPin(pin, store.pinHash());
    pinGate.record(client, ok);
    if (!ok) throw new Problem(401, 'wrong_pin', 'That PIN is not right.');
    return c.json(issueToken(config.secret));
  });

  const tooLong = bodyLimit({
    maxSize: 5 * 1024 * 1024,
    onError: (c) => c.json({ error: { code: 'too_long', message: 'That recording is too long.' } }, 413),
  });
  app.post('/transcribe', tooLong, async (c) => {
    const mime = c.req.header('content-type')?.split(';')[0] ?? '';
    if (!mime.startsWith('audio/')) throw new Problem(400, 'not_audio', 'That was not a recording.');
    const audio = new Uint8Array(await c.req.arrayBuffer());
    if (audio.length < 800) throw new Problem(400, 'too_short', 'That recording is empty. Hold on a little longer.');
    if (!recordings()) throw tooMany('or type instead.');
    let heard;
    try {
      heard = await transcribe(audio, mime);
    } catch {
      throw new Problem(502, 'speech_down', 'Could not hear that. Type it instead.');
    }
    if (!heard.text && config.deepgramKey) throw new Problem(400, 'silence', 'I did not hear anything.');
    const audioId = store.saveAudio(audio, mime, heard.text, heard.confidence);
    return c.json({ audioId, ...heard });
  });

  app.post('/ask', async (c) => {
    const { question, practice } = askInputSchema.parse(await c.req.json());
    const result = await answer(question, store.notes(), store.protocols(), async (q, notes) => {
      // The limit counts model calls only, so emergency answers are never blocked.
      if (!modelAsks()) throw new Error('rate_limited');
      return select(q, notes);
    }, backup);
    if (!practice) store.logQuestion(question, result.status, result.matches.map((m) => m.note.id));
    return c.json(result);
  });

  // Anyone looking after the child can report; only Mum can read reports.
  app.post('/reports/:id', async (c) => {
    const id = paramId(c.req.param('id'));
    const input = reportInputSchema.parse(await c.req.json());
    if (!reports()) throw tooMany('then save again.');
    const picked = ((await extract?.(input.text).catch(() => ({}))) ?? {}) as Record<string, unknown>;
    try {
      store.saveReport(id, input, picked);
    } catch (error) {
      if (error instanceof Error && error.message === 'unknown_audio') {
        throw new Problem(400, 'unknown_audio', 'That recording is gone. Please record again.');
      }
      throw error;
    }
    return c.json({ ok: true });
  });
  app.get('/reports', mum, (c) => c.json(store.reports()));
  app.post('/reports/:id/read', mum, (c) => {
    store.markReportRead(paramId(c.req.param('id')));
    return c.json({ ok: true });
  });

  app.put('/notes/:id', mum, async (c) => {
    const input = noteInputSchema.parse(await c.req.json());
    try {
      return c.json(store.saveNote(paramId(c.req.param('id')), input));
    } catch (error) {
      if (error instanceof Error && error.message === 'unknown_audio') {
        throw new Problem(400, 'unknown_audio', 'That recording is gone. Please record again.');
      }
      throw error;
    }
  });
  app.delete('/notes/:id', mum, (c) => {
    store.deleteNote(paramId(c.req.param('id')));
    return c.json({ ok: true });
  });
  app.put('/protocols/:id', mum, async (c) => {
    store.saveProtocol(paramId(c.req.param('id')), protocolInputSchema.parse(await c.req.json()));
    return c.json({ ok: true });
  });
  app.delete('/protocols/:id', mum, (c) => {
    store.deleteProtocol(paramId(c.req.param('id')));
    return c.json({ ok: true });
  });
  app.put('/child', mum, async (c) => {
    store.saveChild(childInputSchema.parse(await c.req.json()));
    return c.json({ ok: true });
  });
  app.get('/questions', mum, (c) => c.json(store.openQuestions()));
  app.post('/questions/:id/resolve', mum, (c) => {
    store.resolveQuestion(paramId(c.req.param('id')));
    return c.json({ ok: true });
  });
  app.delete('/data', mum, (c) => {
    store.deleteEverything();
    return c.json({ ok: true });
  });

  return app;
}
