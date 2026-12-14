import { pathToFileURL } from 'node:url';
import { hashPin } from './auth';
import { loadConfig } from './config';
import { openStore, type Store } from './db';

/** Made-up sample data. No real person or record. */
export function seed(store: Store, pin: string) {
  store.saveChild({ name: 'Maya', mumName: 'Dana', mumPhone: '+1 555 0100', emergencyNumber: '911' }, hashPin(pin));
  store.setPinHash(hashPin(pin));
  const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T18:00:00.000Z`;
  const note = (id: string, day: number, title: string, body: string, isSituation = true, author: 'mum' | 'child' = 'mum') =>
    store.saveNote(id, { title, body, isSituation, author }, at(day));
  note('seed-loud', 10, 'It is too loud', 'When she covers her ears and rocks, it is too loud. Take her to her room and give her the blue blanket. Do not touch her.');
  note('seed-eat', 8, 'She will not eat', 'If she pushes her plate away, do not insist. Offer plain crackers and water, and try again after half an hour.');
  note('seed-bed', 6, 'Bedtime', 'For bedtime and sleep, dim the lights first, then read the fox book. Leave the hall light on and the door half open.');
  note('seed-leave', 4, 'Leaving the house', 'Before going out, show her the shoes picture and give her five minutes. A sudden change upsets her.', false);
  note('seed-own', 9, 'About me', 'I like my blue blanket and the fox book. I do not like the vacuum cleaner. Please ask before you touch me.', false, 'child');
  store.saveProtocol('seed-seizure', {
    title: 'Seizure',
    triggers: ['seizure', 'a fit', 'fitting', 'shaking all over', 'jerking'],
    steps: [
      'Note the time it started.',
      'Move hard things away from her. Turn her on her side.',
      'Do not hold her down. Do not put anything in her mouth.',
      'If it lasts more than 5 minutes, or she has trouble breathing, call the emergency number.',
      'Call Mum.',
    ],
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  const store = openStore(config.dataDir, config.secret);
  if (process.argv.includes('--reset')) store.deleteEverything();
  seed(store, config.mumPin);
  store.close();
  console.log('Sample data loaded.');
}
