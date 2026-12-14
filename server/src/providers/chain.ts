import { selectionSchema } from '../answer/selection';
import type { Selector } from './types';

type Link = { name: string; select: Selector };

/**
 * Tries each model in turn. A limit, error, timeout or malformed reply moves to the next.
 * A model that just failed is rested for a minute so later questions do not wait on it.
 */
export function chain(links: Link[], { budgetMs = 12_000, restMs = 60_000, log = (_: string) => {} } = {}): Selector {
  const restingUntil = new Map<string, number>();
  return async (question, notes) => {
    const started = Date.now();
    for (const { name, select } of links) {
      if (Date.now() - started > budgetMs) break;
      if ((restingUntil.get(name) ?? 0) > Date.now()) continue;
      try {
        return selectionSchema.parse(await select(question, notes));
      } catch (error) {
        restingUntil.set(name, Date.now() + restMs);
        log(`model ${name} failed (${(error as Error).name}: ${(error as Error).message.slice(0, 80)}), trying the next`);
      }
    }
    throw new Error('no_model_available');
  };
}
