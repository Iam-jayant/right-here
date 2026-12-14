import { z } from 'zod';
import { findEmergency, isDoseQuestion, locateQuote, type AskResult, type Match, type Note, type Protocol } from '@right-here/shared';
import type { Selector } from '../providers/types';
import { selectionSchema, type Selection } from './selection';

const result = (status: AskResult['status'], extra: Partial<AskResult> = {}): AskResult => ({
  status, matches: [], conflict: false, protocolId: null, ...extra,
});

/** `backup` is a local word search, used only when no model can be reached. */
export async function answer(
  question: string, allNotes: Note[], protocols: Protocol[], select: Selector, backup?: Selector,
): Promise<AskResult> {
  const emergency = findEmergency(question, protocols);
  if (emergency) return result('emergency', { protocolId: emergency.protocolId });
  if (isDoseQuestion(question)) return result('dose');

  // Only Mum's notes can become advice; the child's own words are shown on their card.
  const notes = allNotes.filter((n) => n.author === 'mum');
  if (!notes.length) return result('not_covered');

  let selection: Selection | undefined;
  let basic = false;
  for (let attempt = 0; attempt < 2 && !selection; attempt++) {
    try {
      selection = selectionSchema.parse(await select(question, notes));
    } catch (error) {
      // Only a malformed reply is worth asking for again.
      if (!(error instanceof z.ZodError || error instanceof SyntaxError)) break;
    }
  }
  if (!selection && backup) {
    selection = selectionSchema.parse(await backup(question, notes));
    basic = true;
    // A word search that finds nothing proves nothing, so it must not claim Mum never said it.
    if (selection.status !== 'answered') return result('unavailable');
  }
  if (!selection) return result('unavailable');
  if (selection.status === 'emergency') return result('emergency');
  if (selection.status === 'not_covered') return result('not_covered');

  const matches: Match[] = [];
  for (const { noteId, quote } of selection.matches) {
    const note = notes.find((n) => n.id === noteId);
    if (!note || matches.some((m) => m.note.id === noteId)) continue;
    const at = locateQuote(note.body, quote);
    if (at) matches.push({ note, quoteStart: at.start, quoteEnd: at.end });
  }
  if (!matches.length) return result('not_covered');
  matches.sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));
  return result('answered', { matches, conflict: selection.conflict && matches.length > 1, basic });
}
