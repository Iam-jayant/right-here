import { findPhrase, normalize } from './text';
import type { Protocol } from './types';

/** "isn't", "isnt" and "is not" are treated alike. */
function plain(question: string): string {
  return normalize(question)
    .replace(/\bwon'?t\b/g, 'will not')
    .replace(/\bcan'?t\b|\bcan not\b/g, 'cannot')
    .replace(/\b(is|are|was|does|did|would|has|have|could)n'?t\b/g, '$1 not');
}

/**
 * Patterns that show the emergency steps at once, with no network or model.
 * Negations are deliberately not handled: showing the steps needlessly is the safer mistake.
 */
const EMERGENCY: RegExp[] = [
  /\bseizures?\b|\bseizing\b|\bconvuls\w*/,
  /\b(a|another|two|three|\d+|having|had) fits?\b|\b(is|started|she's|he's) fitting\b/,
  /\b(not|stopped|stops|cannot|struggling to|hard to|trouble|difficulty) breath\w*/,
  /\bunrespons\w*|\bunconsci\w*|\b(not|stopped) (responding|moving)\b|\b(does|did|will) not respond\w*/,
  /\b(not|cannot|hard to) (wake|waking)\b|\bpassed out\b|\bfaint(ed|ing|s)?\b|\bcollaps\w*/,
  /\b(lips?|face|skin|fingers?|nails?)\b.{0,20}\b(blue|grey|gray)\b|\bblue lips\b|\b(turning|turned|going|gone) (blue|grey|gray)\b/,
  /\bchok(e|es|ed|ing)\b|\bgasp(s|ed|ing)?\b/,
  /\bblee?a?d(s|ing)?\b|\bblood (everywhere|coming)\b/,
  /\bswallow(ed|s) (a|an|some|something|the)\b|\b(drank|ate|swallowed) something\b|\bunder the sink\b|\bpoison\w*|\boverdos\w*/,
  /\bdrown\w*|\b(burnt|burned|scalded)\b(?! out)|\bbroke(n)? (a |her |his |their )?(bone|arm|leg)\b/,
  /\bfell (down the stairs|off|from)\b|\b(hit|banged|bumped) (her|his|their) head\b.*\b(vomit\w*|sick|sleepy|blood|hard)\b/,
  /\b(went|going|gone) stiff\b|\beyes rolled\b|\ballergic reaction\b|\b(face|throat|tongue|lips?) (is |are )?swell\w*|\bswollen (face|throat|tongue|lips?)\b/,
  /\bemergency\b|\bambulance\b|\b911\b/,
  // A few Spanish and Hindi words. The app is English; these are a backstop, not support.
  /\bno (respira|responde|despierta)\b|\bse ahoga\b|\bsangr(a|ando|e)\b|\bdaur[ae]\b|\bs(aa|a)ns nah[ie]n?\b|\bbehosh\b|\bkhoon\b/,
];

/** Words that are always about a dose. */
const ALWAYS_DOSE = /\b(dose[sd]?|dosage|dosing|mg|ml|milligrams?|medications?|paracetamol|acetaminophen|tylenol|ibuprofen|motrin|advil|melatonin|benadryl)\b/;
/** Words that might not be: a "tablet" can be a screen and syrup can go on pancakes. */
const MAYBE_DOSE = /\b(medicines?|meds|pills?|tablets?(?! time)|syrup)\b/;
const GIVING = /\b(give|gives|giving|given|gave|take|takes|taking|took|need|needs|how much|how many|missed|skip|skipped|another|more|spit|spat)\b/;
/** "Can she have a pill" is a dose question; "can she have her tablet" usually is not. */
const HAVING = /\b(have|has|having|had)\b.{0,20}\b(medicines?|meds|pills?|syrup)\b/;

export function findEmergency(question: string, protocols: Protocol[]): { protocolId: string | null } | null {
  const q = plain(question);
  const own = protocols.find((p) =>
    p.triggers.some((t) => {
      const trigger = plain(t);
      return findPhrase(q, trigger) >= 0 || findPhrase(q, `${trigger}s`) >= 0;
    }),
  );
  if (own) return { protocolId: own.id };
  if (!EMERGENCY.some((pattern) => pattern.test(q))) return null;
  // A seizure described in other words still opens the seizure steps first.
  const seizure = /seiz|convuls|\bfits?\b|fitting|daur/.test(q) ? protocols.find((p) => /seizure/i.test(p.title)) : undefined;
  return { protocolId: seizure?.id ?? null };
}

export function isDoseQuestion(question: string): boolean {
  const q = plain(question).replace(/(\d)(mg|ml)\b/g, '$1 $2');
  return ALWAYS_DOSE.test(q) || (MAYBE_DOSE.test(q) && GIVING.test(q)) || HAVING.test(q);
}
