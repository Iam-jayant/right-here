import { z } from 'zod';
import { findPhrase, normalizeWithMap, normalize } from './text';
import { idSchema, type Note, type Protocol } from './types';

export const reportInputSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  audioId: idSchema.nullable().default(null),
  /** Titles of the instructions opened on this phone before reporting. */
  opened: z.array(z.string().max(80)).max(20).default([]),
});
export type ReportInput = z.input<typeof reportInputSchema>;

export const REPORT_FIELDS = ['time', 'duration', 'happened', 'done'] as const;
export type ReportField = (typeof REPORT_FIELDS)[number];
/** Always the reporter's own words. `approximate` marks wording such as "about" or "I think". */
export type ReportValue = { words: string; approximate: boolean } | null;
export type Report = {
  id: string;
  text: string;
  fields: Record<ReportField, ReportValue>;
  opened: string[];
  emergencyWords: boolean;
  audioPath: string | null;
  createdAt: string;
  readAt: string | null;
};

const VAGUE = ['about', 'around', 'maybe', 'roughly', 'couple', 'few', 'i think', 'not sure', 'or so', 'ish', 'some', 'probably', 'a while'];

/** Keeps a picked value only if those exact words are in the report. */
export function quoteFrom(text: string, picked: string | null | undefined): ReportValue {
  const source = normalizeWithMap(text);
  const wanted = normalize(picked ?? '');
  const at = findPhrase(source.text, wanted);
  if (at < 0) return null;
  const words = text.slice(source.map[at]!, source.map[at + wanted.length - 1]! + 1);
  // A word just before the quote, such as "about", still makes it approximate.
  const around = source.text.slice(Math.max(0, at - 14), at + wanted.length);
  return { words, approximate: VAGUE.some((v) => findPhrase(around, v) >= 0) };
}

/** Time and length can be found without any model. */
export function plainPicks(text: string): Partial<Record<ReportField, string>> {
  return {
    time: /\b\d{1,2}[:.]\d{2}(\s?[ap]\.?m\b\.?)?|\b\d{1,2}\s?[ap]\.?m\b\.?/i.exec(text)?.[0],
    duration: /\b((a |the )?(couple|few)( of)?|\d+|one|two|three|four|five|ten|twenty|thirty) (seconds?|minutes?|mins?|hours?)\b/i.exec(text)?.[0],
  };
}

export type Gap = { id: string; question: string };

const BASICS: (Gap & { words: RegExp })[] = [
  { id: 'calm', question: 'What calms {name} down?', words: /calm|blanket|quiet|loud|upset/i },
  { id: 'food', question: 'What should they know about food and drink?', words: /\beat|food|drink|snack|meal/i },
  { id: 'sleep', question: 'How does bedtime go?', words: /sleep|bed|nap/i },
  { id: 'allergy', question: 'Does {name} have any allergies? Say "none" if not.', words: /allerg/i },
  { id: 'safety', question: 'What is dangerous for {name}, or must never happen?', words: /never|danger|do not let|don't let|unsafe/i },
  { id: 'contacts', question: 'Who else should they call if you do not answer?', words: /doctor|grand|neighbou?r|aunt|uncle|dad\b|father/i },
];

/** A plain word check for basics that no note seems to cover. It can miss, so it only suggests. */
export function findGaps(childName: string, notes: Note[], protocols: Protocol[]): Gap[] {
  const text = notes.filter((n) => n.author === 'mum').map((n) => `${n.title} ${n.body}`).join(' ');
  const gaps = BASICS.filter((b) => !b.words.test(text)).map((b) => ({ id: b.id, question: b.question.replace('{name}', childName) }));
  if (!protocols.length) gaps.unshift({ id: 'emergency', question: 'Add emergency steps, such as a seizure plan' });
  return gaps;
}
