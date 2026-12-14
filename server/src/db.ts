import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  findEmergency, normalize, noteInputSchema, plainPicks, protocolInputSchema, quoteFrom, reportInputSchema, REPORT_FIELDS,
  type Child, type Note, type NoteInput, type Report, type ReportInput, type Protocol, type ProtocolInput, type Question,
} from '@right-here/shared';
import { sign } from './auth';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS child (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL,
  mum_name TEXT NOT NULL, mum_phone TEXT NOT NULL, emergency_number TEXT NOT NULL,
  pin_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audio (id TEXT PRIMARY KEY, path TEXT NOT NULL, mime TEXT NOT NULL,
  heard_text TEXT, confidence REAL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS note (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  author TEXT NOT NULL CHECK (author IN ('mum','child')),
  is_situation INTEGER NOT NULL DEFAULT 0, audio_id TEXT REFERENCES audio(id),
  edited INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS protocol (id TEXT PRIMARY KEY, title TEXT NOT NULL,
  triggers TEXT NOT NULL, steps TEXT NOT NULL, confirmed_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS question (id TEXT PRIMARY KEY, text TEXT NOT NULL, outcome TEXT NOT NULL,
  note_ids TEXT NOT NULL, asked_at TEXT NOT NULL, resolved_at TEXT);
CREATE TABLE IF NOT EXISTS report (id TEXT PRIMARY KEY, text TEXT NOT NULL, audio_id TEXT,
  fields TEXT NOT NULL, opened TEXT NOT NULL, emergency INTEGER NOT NULL, created_at TEXT NOT NULL, read_at TEXT);
`;

type Row = Record<string, any>;
export type Store = ReturnType<typeof openStore>;

/** `dataDir` of `:memory:` keeps everything in memory, for tests. */
export function openStore(dataDir: string, secret: string) {
  const memory = dataDir === ':memory:';
  const audioDir = memory ? '' : join(dataDir, 'audio');
  if (!memory) mkdirSync(audioDir, { recursive: true });
  const db = new DatabaseSync(memory ? ':memory:' : join(dataDir, 'right-here.db'));
  db.exec(SCHEMA);
  const memoryAudio = new Map<string, Uint8Array>();

  const toNote = (r: Row): Note => ({
    id: r.id,
    title: r.title,
    body: r.body,
    author: r.author,
    isSituation: !!r.is_situation,
    audioId: r.audio_id,
    audioPath: r.audio_id ? `/audio/${r.audio_id}?k=${sign(`audio:${r.audio_id}`, secret)}` : null,
    edited: !!r.edited,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });
  const audioRow = (id: string) => db.prepare('SELECT * FROM audio WHERE id = ?').get(id) as Row | undefined;
  const noteRow = (id: string) => db.prepare('SELECT * FROM note WHERE id = ?').get(id) as Row | undefined;
  const childRow = () => db.prepare('SELECT * FROM child WHERE id = 1').get() as Row | undefined;

  function removeAudio(id: string) {
    const row = audioRow(id);
    if (!row) return;
    db.prepare('DELETE FROM audio WHERE id = ?').run(id);
    if (memory) memoryAudio.delete(id);
    else rmSync(join(audioDir, row.path), { force: true });
  }

  function saveChild(c: Child, pinHash?: string) {
    db.prepare(
      `INSERT INTO child (id, name, mum_name, mum_phone, emergency_number, pin_hash) VALUES (1, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, mum_name = excluded.mum_name,
         mum_phone = excluded.mum_phone, emergency_number = excluded.emergency_number`,
    ).run(c.name, c.mumName, c.mumPhone, c.emergencyNumber, pinHash ?? childRow()?.pin_hash ?? '');
  }

  const audioLink = (id: string) => `/audio/${id}?k=${sign(`audio:${id}`, secret)}`;
  const toReport = (r: Row): Report => ({
    id: r.id, text: r.text, fields: JSON.parse(r.fields), opened: JSON.parse(r.opened), emergencyWords: !!r.emergency,
    audioPath: r.audio_id ? audioLink(r.audio_id) : null, createdAt: r.created_at, readAt: r.read_at,
  });

  return {
    audioDir,
    memoryAudio,
    audioRow,
    saveChild,

    child(): Child | null {
      const r = childRow();
      return r ? { name: r.name, mumName: r.mum_name, mumPhone: r.mum_phone, emergencyNumber: r.emergency_number } : null;
    },
    pinHash: (): string => childRow()?.pin_hash ?? '',
    setPinHash: (hash: string) => void db.prepare('UPDATE child SET pin_hash = ? WHERE id = 1').run(hash),

    notes: (): Note[] => (db.prepare('SELECT * FROM note ORDER BY updated_at DESC').all() as Row[]).map(toNote),

    saveNote(id: string, input: NoteInput, now = new Date().toISOString()): Note {
      const n = noteInputSchema.parse(input);
      const audio = n.audioId ? audioRow(n.audioId) : undefined;
      if (n.audioId && !audio) throw new Error('unknown_audio');
      const heard: string | null = audio?.heard_text || null;
      const edited = heard !== null && normalize(heard) !== normalize(n.body) ? 1 : 0;
      const title = n.title || n.body.split(/\s+/).slice(0, 6).join(' ');
      const old = noteRow(id);
      // An identical repeat (double tap or retry) keeps the original time.
      const same = old && old.title === title && old.body === n.body && old.author === n.author &&
        !!old.is_situation === n.isSituation && old.audio_id === n.audioId;
      if (!same) {
        db.prepare(
          `INSERT INTO note (id, title, body, author, is_situation, audio_id, edited, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET title = excluded.title, body = excluded.body, author = excluded.author,
             is_situation = excluded.is_situation, audio_id = excluded.audio_id, edited = excluded.edited,
             updated_at = excluded.updated_at`,
        ).run(id, title, n.body, n.author, Number(n.isSituation), n.audioId, edited, now, now);
        if (old?.audio_id && old.audio_id !== n.audioId) removeAudio(old.audio_id);
      }
      return toNote(noteRow(id)!);
    },

    deleteNote(id: string) {
      const audioId = noteRow(id)?.audio_id;
      db.prepare('DELETE FROM note WHERE id = ?').run(id);
      if (audioId) removeAudio(audioId);
    },

    protocols: (): Protocol[] =>
      (db.prepare('SELECT * FROM protocol ORDER BY title').all() as Row[]).map((r) => ({
        id: r.id, title: r.title, triggers: JSON.parse(r.triggers), steps: JSON.parse(r.steps), confirmedAt: r.confirmed_at,
      })),
    saveProtocol(id: string, input: ProtocolInput, now = new Date().toISOString()) {
      const p = protocolInputSchema.parse(input);
      db.prepare('INSERT OR REPLACE INTO protocol (id, title, triggers, steps, confirmed_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, p.title, JSON.stringify(p.triggers), JSON.stringify(p.steps), now);
    },
    deleteProtocol: (id: string) => void db.prepare('DELETE FROM protocol WHERE id = ?').run(id),

    saveAudio(bytes: Uint8Array, mime: string, heard: string, confidence: number) {
      const id = `a_${randomUUID()}`;
      const path = `${id}.${mime.includes('webm') ? 'webm' : mime.includes('wav') ? 'wav' : 'm4a'}`;
      if (memory) memoryAudio.set(id, bytes);
      else writeFileSync(join(audioDir, path), bytes);
      db.prepare('INSERT INTO audio (id, path, mime, heard_text, confidence, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, path, mime, heard, confidence, new Date().toISOString());
      return id;
    },
    /** Removes recordings that were never attached to a note. */
    sweepAudio(olderThanMs = 86_400_000) {
      const cutoff = new Date(Date.now() - olderThanMs).toISOString();
      const rows = db.prepare(
        'SELECT id FROM audio WHERE created_at < ? AND id NOT IN (SELECT audio_id FROM note WHERE audio_id IS NOT NULL UNION SELECT audio_id FROM report WHERE audio_id IS NOT NULL)',
      ).all(cutoff) as Row[];
      rows.forEach((r) => removeAudio(r.id));
    },

    /** `picked` is what a model chose; only words really in the report are kept. */
    saveReport(id: string, input: ReportInput, picked: Record<string, unknown>) {
      const r = reportInputSchema.parse(input);
      if (r.audioId && !audioRow(r.audioId)) throw new Error('unknown_audio');
      const plain = plainPicks(r.text);
      const fields = Object.fromEntries(REPORT_FIELDS.map((f) => {
        const chosen = typeof picked[f] === 'string' ? (picked[f] as string) : '';
        return [f, quoteFrom(r.text, chosen) ?? quoteFrom(r.text, plain[f])];
      }));
      // A second send of the same report changes nothing.
      db.prepare(
        'INSERT OR IGNORE INTO report (id, text, audio_id, fields, opened, emergency, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(id, r.text, r.audioId, JSON.stringify(fields), JSON.stringify(r.opened),
        Number(!!findEmergency(r.text, this.protocols())), new Date().toISOString());
    },
    reports: (): Report[] => (db.prepare('SELECT * FROM report ORDER BY created_at DESC').all() as Row[]).map(toReport),
    markReportRead: (id: string) =>
      void db.prepare('UPDATE report SET read_at = ? WHERE id = ? AND read_at IS NULL').run(new Date().toISOString(), id),

    logQuestion(text: string, outcome: string, noteIds: string[]) {
      if (outcome === 'not_covered') {
        const open = db.prepare(
          "SELECT 1 FROM question WHERE outcome = 'not_covered' AND resolved_at IS NULL AND lower(text) = lower(?)",
        ).get(text);
        if (open) return;
      }
      db.prepare('INSERT INTO question (id, text, outcome, note_ids, asked_at) VALUES (?, ?, ?, ?, ?)')
        .run(`q_${randomUUID()}`, text, outcome, JSON.stringify(noteIds), new Date().toISOString());
    },
    openQuestions: (): Question[] =>
      (db.prepare(
        "SELECT id, text, asked_at FROM question WHERE outcome = 'not_covered' AND resolved_at IS NULL ORDER BY asked_at DESC",
      ).all() as Row[]).map((r) => ({ id: r.id, text: r.text, askedAt: r.asked_at })),
    resolveQuestion: (id: string) =>
      void db.prepare('UPDATE question SET resolved_at = ? WHERE id = ?').run(new Date().toISOString(), id),

    /** Removes everything Mum added. The PIN stays so she can start again. */
    deleteEverything() {
      (db.prepare('SELECT id FROM audio').all() as Row[]).forEach((r) => removeAudio(r.id));
      db.exec('DELETE FROM note; DELETE FROM protocol; DELETE FROM question; DELETE FROM report;');
      saveChild({ name: 'your child', mumName: 'Mum', mumPhone: '', emergencyNumber: '911' });
    },
    close: () => db.close(),
  };
}
