/** Lower-cases, straightens quote marks and collapses spaces, remembering where each character came from. */
export function normalizeWithMap(input: string): { text: string; map: number[] } {
  let text = '';
  const map: number[] = [];
  let pendingSpace = -1;
  for (let i = 0; i < input.length; i++) {
    let ch = input[i]!;
    if (/\s/.test(ch)) {
      if (text) pendingSpace = i;
      continue;
    }
    if (ch === '‘' || ch === '’') ch = "'";
    if (ch === '“' || ch === '”') ch = '"';
    if (pendingSpace >= 0) {
      text += ' ';
      map.push(pendingSpace);
      pendingSpace = -1;
    }
    for (const lower of ch.toLowerCase()) {
      text += lower;
      map.push(i);
    }
  }
  return { text, map };
}

export const normalize = (input: string) => normalizeWithMap(input).text;

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);

/** Finds `phrase` in `haystack` on word boundaries. Both must already be normalised. */
export function findPhrase(haystack: string, phrase: string): number {
  if (!phrase) return -1;
  for (let at = haystack.indexOf(phrase); at >= 0; at = haystack.indexOf(phrase, at + 1)) {
    const startOk = !isWordChar(haystack[at - 1]) || !isWordChar(phrase[0]);
    const endOk = !isWordChar(haystack[at + phrase.length]) || !isWordChar(phrase[phrase.length - 1]);
    if (startOk && endOk) return at;
  }
  return -1;
}

/**
 * Returns where a quote sits in a note, or null if the note does not contain it.
 * A quote needs at least three words, or all of the note's words if it has fewer.
 */
export function locateQuote(body: string, quote: string): { start: number; end: number } | null {
  const note = normalizeWithMap(body);
  const wanted = normalize(quote);
  if (!wanted) return null;
  const minWords = Math.min(3, note.text.split(' ').length);
  if (wanted.split(' ').length < minWords) return null;
  const at = findPhrase(note.text, wanted);
  if (at < 0) return null;
  return { start: note.map[at]!, end: note.map[at + wanted.length - 1]! + 1 };
}
