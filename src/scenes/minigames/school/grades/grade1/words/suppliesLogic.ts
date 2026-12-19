import type { Thing } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

export const ROUNDS = 5;

/** Each round names one thing; the shelf shows all of them again in another order. Targets never repeat. */
export interface SupplyRound { target: Thing; shelf: Thing[] }

export function buildSupplyRounds(things: Thing[], rng: () => number): SupplyRound[] {
  if (things.length < ROUNDS) throw new Error('not enough things');
  return shuffle(things, rng).slice(0, ROUNDS).map((target) => ({ target, shelf: shuffle(things, rng) }));
}
