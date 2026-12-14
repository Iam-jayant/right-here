import { findPhrase, normalize } from './text';
import type { Protocol } from './types';

/**
 * Words that show the emergency steps at once, with no network or model.
 * Negations are deliberately not handled: showing the steps needlessly is the safer mistake.
 */
const EMERGENCY_PHRASES = [
  'seizure', 'seizing', 'fitting', 'convulsion', 'convulsing',
  'not breathing', "can't breathe", 'cannot breathe', 'cant breathe', 'stopped breathing', 'hard to breathe',
  'turning blue', 'lips are blue', 'going grey', 'turning grey', 'gasping', 'choking', 'choked',
  'not responding', 'not moving', 'went stiff', 'going stiff', 'fell down the stairs', 'under the sink',
  'unconscious', 'unresponsive', 'passed out', 'fainted', 'not waking', "won't wake", 'wont wake', 'eyes rolled',
  'bleeding', 'swallowed', 'poison', 'overdose', 'drowning', 'burnt', 'burned', 'broken bone',
  'emergency', 'ambulance',
];

const DOSE_PHRASES = [
  'dose', 'doses', 'dosage', 'mg', 'ml', 'milligram', 'milligrams',
  'medicine', 'medicines', 'medication', 'medications', 'tablet', 'tablets', 'pill', 'pills',
  'syrup', 'paracetamol', 'ibuprofen', 'melatonin',
];

export function findEmergency(question: string, protocols: Protocol[]): { protocolId: string | null } | null {
  const q = normalize(question);
  const own = protocols.find((p) => p.triggers.some((t) => findPhrase(q, normalize(t)) >= 0));
  if (own) return { protocolId: own.id };
  return EMERGENCY_PHRASES.some((p) => findPhrase(q, p) >= 0) ? { protocolId: null } : null;
}

export function isDoseQuestion(question: string): boolean {
  const q = normalize(question).replace(/(\d)(mg|ml)\b/g, '$1 $2');
  return DOSE_PHRASES.some((p) => findPhrase(q, p) >= 0);
}
