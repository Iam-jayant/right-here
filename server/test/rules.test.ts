import { describe, expect, it } from 'vitest';
import { findEmergency, isDoseQuestion, type Protocol } from '@right-here/shared';

const protocols: Protocol[] = [
  { id: 'p', title: 'Seizure', triggers: ['seizure', 'a fit', 'fitting', 'shaking all over', 'jerking'], steps: ['x'], confirmedAt: '' },
];

describe('emergency wording', () => {
  it.each([
    'She is having seizures', 'She is having a seizure', 'She had two fits', 'She is having a fit', 'She is convulsions',
    "She isn't breathing", 'She isnt breathing', 'She is not breathing', 'She cant breathe', 'She has trouble breathing',
    "She isn't responding", 'She does not respond', 'She will not wake up', "She won't wake up", 'She wont wake up',
    'Her lips look blue', 'She is turning blue', 'Her face is going grey', 'She chokes on her food', 'She is choking', 'She is gasping',
    'She is bleading a lot', 'She is bleeding', 'She swallowed a coin', 'She drank something', 'She hit her head and is vomiting',
    'She fell down the stairs', 'Her face is swelling', 'She fainted', 'She collapsed', 'daura pad raha hai', 'Está convulsionando',
    'usko saans nahi aa rahi', 'call 911',
  ])('catches "%s"', (q) => expect(findEmergency(q, protocols)).not.toBeNull());

  it.each([
    'Will this shirt fit her?', 'The new shoes fit well', 'She is burned out and tired', 'She keeps pushing her food away',
    'She is covering her ears and rocking', 'How do I get her to sleep?', 'She swallowed her food', 'She looks sad and blue',
    'She is hitting her head and will not eat',
  ])('stays calm for "%s"', (q) => expect(findEmergency(q, protocols)).toBeNull());

  it('opens the seizure steps for seizure wording', () => {
    expect(findEmergency('she had two fits', protocols)).toEqual({ protocolId: 'p' });
    expect(findEmergency("she isn't breathing", protocols)).toEqual({ protocolId: null });
  });
});

describe('dose wording', () => {
  it.each([
    'How much medicine do I give her?', 'Can I give her 5mg?', 'Does she need her pills?', 'Can she have a pill?',
    'She missed her medication', 'Should she take a tablet for the pain?', 'How many tablets?', 'Can I give her Tylenol?',
    'She spat out her medicine',
  ])('refuses "%s"', (q) => expect(isDoseQuestion(q)).toBe(true));

  it.each([
    'She wants her tablet to watch cartoons', 'Where is her medicine bag?', 'She spilled syrup on herself',
    'How much tablet time is allowed?', 'She will not eat',
  ])('answers "%s"', (q) => expect(isDoseQuestion(q)).toBe(false));
});
