import { beforeEach, describe, expect, it } from 'vitest';
import { findEmergency, findGaps, isDoseQuestion, locateQuote, type AskResult, type Guide, type Report } from '@right-here/shared';
import { createApp } from '../src/app';
import type { Config } from '../src/config';
import { openStore, type Store } from '../src/db';
import { chain } from '../src/providers/chain';
import { fakeSelector, fakeTranscriber } from '../src/providers/fake';
import type { Selector } from '../src/providers/types';
import { seed } from '../src/seed';

const config: Config = {
  port: 0, familyCode: 'maya-home', mumPin: '2468', secret: 'test-secret', dataDir: ':memory:',
  demo: true, deepgramKey: '', geminiKey: '', geminiModels: [],
};

let store: Store;
let app: ReturnType<typeof createApp>;
const make = (select: Selector = fakeSelector) => createApp({ config, store, select, transcribe: fakeTranscriber });

beforeEach(() => {
  store = openStore(':memory:', config.secret);
  seed(store, config.mumPin);
  app = make();
});

const family = { 'x-family-code': 'maya-home', 'content-type': 'application/json' };
const call = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  app.request(path, { method, headers: { ...family, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const ask = async (question: string) => (await call('/ask', 'POST', { question })).json() as Promise<AskResult>;
const unlock = async () => {
  const { token } = (await (await call('/session', 'POST', { pin: '2468' })).json()) as { token: string };
  return { authorization: `Bearer ${token}` };
};

describe('quote checker', () => {
  const body = 'When she covers her ears and rocks,  it’s too loud.';
  it('finds a quote despite case, spacing and quote marks', () => {
    const at = locateQuote(body, "IT'S TOO LOUD")!;
    expect(body.slice(at.start, at.end)).toBe('it’s too loud');
  });
  it('rejects invented, partial-word and tiny quotes', () => {
    expect(locateQuote(body, 'give her some medicine')).toBeNull();
    expect(locateQuote(body, 'hen she covers her')).toBeNull();
    expect(locateQuote(body, 'her ears')).toBeNull();
  });
});

describe('rules', () => {
  it('spots emergencies and dose questions', () => {
    expect(findEmergency("She can't breathe", [])).not.toBeNull();
    expect(findEmergency('He is NOT having a seizure', [])).not.toBeNull();
    expect(findEmergency('What outfit should she wear?', [{ id: 'p', title: 't', triggers: ['fit'], steps: ['x'], confirmedAt: '' }])).toBeNull();
    expect(isDoseQuestion('Can I give her 5mg?')).toBe(true);
    expect(isDoseQuestion('She will not eat')).toBe(false);
  });
});

describe('access', () => {
  it('refuses a wrong family code', async () => {
    expect((await app.request('/guide', { headers: { 'x-family-code': 'nope' } })).status).toBe(401);
  });
  it('refuses changes without the PIN', async () => {
    expect((await call('/notes/seed-loud', 'DELETE')).status).toBe(401);
    expect((await call('/data', 'DELETE', undefined, { authorization: 'Bearer 9999999999999.fake' })).status).toBe(401);
  });
  it('locks the PIN after five wrong tries', async () => {
    for (let i = 0; i < 5; i++) await call('/session', 'POST', { pin: '0000' });
    expect((await call('/session', 'POST', { pin: '2468' })).status).toBe(429);
  });
});

describe('limits', () => {
  it('locks only the phone that guessed wrong', async () => {
    let phone = 'guesser';
    app = createApp({ config, store, select: fakeSelector, transcribe: fakeTranscriber, clientId: () => phone });
    for (let i = 0; i < 5; i++) await call('/session', 'POST', { pin: '0000' });
    expect((await call('/session', 'POST', { pin: '2468' })).status).toBe(429);
    phone = 'mum';
    expect((await call('/session', 'POST', { pin: '2468' })).status).toBe(200);
  });
  it('locks everyone after thirty spread-out guesses', async () => {
    let n = 0;
    app = createApp({ config, store, select: fakeSelector, transcribe: fakeTranscriber, clientId: () => `p${n}` });
    for (n = 0; n < 30; n++) await call('/session', 'POST', { pin: '0000' });
    n = 99;
    expect((await call('/session', 'POST', { pin: '2468' })).status).toBe(429);
  });
  it('caps reports and recordings in a minute', async () => {
    const reports = [];
    for (let i = 0; i < 25; i++) reports.push((await call(`/reports/r-many-${i}`, 'POST', { text: 'x' })).status);
    expect(reports.filter((s) => s === 200)).toHaveLength(20);
    const clips = [];
    for (let i = 0; i < 25; i++) {
      clips.push((await app.request('/transcribe', { method: 'POST', headers: { 'x-family-code': 'maya-home', 'content-type': 'audio/wav' }, body: new Uint8Array(1000) })).status);
    }
    expect(clips.filter((s) => s === 200)).toHaveLength(20);
  });
  it('refuses an oversized body', async () => {
    expect((await call('/ask', 'POST', { question: 'a'.repeat(100_000) })).status).toBe(413);
  });
});

describe('asking', () => {
  it('answers a covered question with words cut from the note', async () => {
    const r = await ask('She is covering her ears and rocking. What do I do?');
    expect(r.status).toBe('answered');
    const m = r.matches[0]!;
    expect(m.note.id).toBe('seed-loud');
    expect(m.note.body.slice(m.quoteStart, m.quoteEnd)).toContain('blue blanket');
  });
  it('says so when nothing covers it, and lists it for Mum once', async () => {
    expect((await ask('Can she swim in the pool?')).status).toBe('not_covered');
    await ask('can she swim in the pool?');
    const list = await (await call('/questions', 'GET', undefined, await unlock())).json();
    expect(list).toHaveLength(1);
  });
  it('shows the protocol without calling the model', async () => {
    app = make(async () => { throw new Error('should not be called'); });
    expect(await ask('She is having a seizure')).toMatchObject({ status: 'emergency', protocolId: 'seed-seizure' });
    expect((await ask('How much medicine can I give?')).status).toBe('dose');
  });
  it('drops quotes the model made up', async () => {
    app = make(async () => ({ status: 'answered', conflict: false, matches: [{ noteId: 'seed-loud', quote: 'give her two tablets now' }] }));
    expect(await ask('She is upset')).toMatchObject({ status: 'not_covered', matches: [] });
  });
  it("never offers the child's own words as Mum's advice", async () => {
    app = make(async () => ({ status: 'answered', conflict: false, matches: [{ noteId: 'seed-own', quote: 'I like my blue blanket' }] }));
    expect((await ask('What does she like?')).status).toBe('not_covered');
  });
  it('reports unavailable when the model fails or talks nonsense', async () => {
    app = make(async () => { throw new Error('down'); });
    expect((await ask('She is upset')).status).toBe('unavailable');
    app = make(async () => ({ advice: 'just relax' }));
    expect((await ask('She is upset')).status).toBe('unavailable');
  });
});

describe('fallback', () => {
  const down: Selector = async () => { throw new Error('429'); };
  const none: Selector = async () => ({ status: 'not_covered', matches: [], conflict: false });

  it('moves to the next model and rests the failed one', async () => {
    let tries = 0;
    const select = chain([{ name: 'a', select: async () => { tries++; throw new Error('429'); } }, { name: 'b', select: none }]);
    await select('q', []);
    await select('q', []);
    expect(tries).toBe(1);
  });
  it('skips a malformed reply', async () => {
    const select = chain([{ name: 'a', select: async () => ({ advice: 'relax' }) }, { name: 'b', select: none }]);
    expect(await select('q', [])).toMatchObject({ status: 'not_covered' });
  });
  it('uses the word search, labelled, when every model is down', async () => {
    app = createApp({ config, store, select: chain([{ name: 'a', select: down }]), backup: fakeSelector, transcribe: fakeTranscriber });
    expect(await ask('She is covering her ears and rocking')).toMatchObject({ status: 'answered', basic: true });
    expect((await ask('Can she swim in the pool?')).status).toBe('unavailable');
  });
});

describe('report back', () => {
  const said = 'He had a fit around 8:40, lasted a couple minutes, I turned him on his side.';
  const send = (id: string, text: string) => call(`/reports/${id}`, 'POST', { text, opened: ['Seizure'] });
  const list = async () => (await (await call('/reports', 'GET', undefined, await unlock())).json()) as Report[];

  it('keeps only words that were said and marks vague ones', async () => {
    app = createApp({
      config, store, select: fakeSelector, transcribe: fakeTranscriber,
      extract: async () => ({ time: '8:40', duration: 'a couple minutes', happened: 'He had a fit', done: 'gave him medicine' }),
    });
    await send('r-one-1', said);
    await send('r-one-1', said);
    const reports = await list();
    expect(reports).toHaveLength(1);
    expect(reports[0]!.fields.time).toEqual({ words: '8:40', approximate: true });
    expect(reports[0]!.fields.duration?.approximate).toBe(true);
    expect(reports[0]!.fields.done).toBeNull();
    expect(reports[0]!.emergencyWords).toBe(true);
  });
  it('still saves the words when the model fails, and hides reports without the PIN', async () => {
    app = createApp({ config, store, select: fakeSelector, transcribe: fakeTranscriber, extract: async () => { throw new Error('down'); } });
    expect((await send('r-two-1', said)).status).toBe(200);
    expect((await call('/reports')).status).toBe(401);
    expect((await list())[0]!.fields.time?.words).toBe('8:40');
  });
});

describe('gap check', () => {
  it('suggests only basics that no note covers', () => {
    const ids = findGaps('Maya', store.notes(), store.protocols()).map((g) => g.id);
    expect(ids).toContain('allergy');
    expect(ids).not.toContain('sleep');
    expect(findGaps('Maya', [], []).map((g) => g.id)[0]).toBe('emergency');
  });
});

describe('notes', () => {
  it('saves once on a double tap and deletes with the PIN', async () => {
    const mum = await unlock();
    const note = { title: '', body: 'She likes water play when it is hot.' };
    const first = await (await call('/notes/n-water-1', 'PUT', note, mum)).json();
    const second = await (await call('/notes/n-water-1', 'PUT', note, mum)).json();
    expect(second).toEqual(first);
    await call('/notes/n-water-1', 'DELETE', undefined, mum);
    const guide = (await (await call('/guide')).json()) as Guide;
    expect(guide.notes.some((n) => n.id === 'n-water-1')).toBe(false);
  });
  it('rejects empty and oversized notes', async () => {
    const mum = await unlock();
    expect((await call('/notes/n-bad-1', 'PUT', { body: '   ' }, mum)).status).toBe(400);
    expect((await call('/notes/n-bad-2', 'PUT', { body: 'a'.repeat(2001) }, mum)).status).toBe(400);
  });
  it('keeps a recording, marks edits and serves it only by signed link', async () => {
    const res = await app.request('/transcribe', { method: 'POST', headers: { 'x-family-code': 'maya-home', 'content-type': 'audio/webm' }, body: new Uint8Array(2000) });
    const { audioId } = (await res.json()) as { audioId: string };
    const saved = (await (await call('/notes/n-audio-1', 'PUT', { body: 'Sing to her.', audioId }, await unlock())).json()) as { audioPath: string };
    expect((await app.request(saved.audioPath)).status).toBe(200);
    expect((await app.request(`/audio/${audioId}?k=wrong`)).status).toBe(401);
  });
  it('deletes everything', async () => {
    await call('/data', 'DELETE', undefined, await unlock());
    const guide = (await (await call('/guide')).json()) as Guide;
    expect(guide.notes).toHaveLength(0);
    expect(guide.protocols).toHaveLength(0);
  });
});
