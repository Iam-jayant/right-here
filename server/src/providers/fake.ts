import { normalize, type Note } from '@right-here/shared';
import type { Selector, Transcriber } from './types';

const STOP = new Set(('a an and are am at be but by can do does for from has have he her hers him his how i if in is it its ' +
  'me my not of on or our she should so that the their them then there they this to too was we what when where which who why ' +
  'will with won wont you your up out now just keeps going very get give').split(' '));

const words = (s: string) =>
  new Set(
    normalize(s).replace(/'/g, '').split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP.has(w))
      .map((w) => w.replace(/(ing|es|ed|s)$/, '').replace(/(.)\1$/, '$1')),
  );

/** Demo mode only: matches by shared words so the app can run without keys. */
export const fakeSelector: Selector = async (question, notes: Note[]) => {
  const asked = words(question);
  const best = notes
    .map((note) => ({ note, score: [...words(`${note.title} ${note.body}`)].filter((w) => asked.has(w)).length }))
    .filter((s) => s.score >= Math.min(2, asked.size || 2))
    .sort((a, b) => b.score - a.score)[0];
  return best
    ? { status: 'answered', matches: [{ noteId: best.note.id, quote: best.note.body }], conflict: false }
    : { status: 'not_covered', matches: [], conflict: false };
};

/** Demo mode cannot hear; the recording is kept and the person types the words. */
export const fakeTranscriber: Transcriber = async () => ({ text: '', confidence: 0 });
