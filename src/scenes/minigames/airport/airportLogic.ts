// Rules of the airport: what a ticket costs and what lives on the sea island you fly to. No Phaser in here.

export const TICKET_PRICE = 100;
/** A dog, cat or bunny that comes along flies in its own seat. */
export const TICKET_PRICE_WITH_PET = 1000;

export const ticketPrice = (hasPet: boolean): number => (hasPet ? TICKET_PRICE_WITH_PET : TICKET_PRICE);

/** The sea things that turn up on the island (texture keys), and how many must be found. */
export const SEA_THINGS = ['crab', 'shell', 'starfish', 'sea-fish-small', 'octopus'] as const;
export type SeaThing = (typeof SEA_THINGS)[number];
export const ISLAND_GOAL = 8;

/** The next thing to turn up: never the same as the last one. `rnd` is in [0, 1). */
export function nextThing(prev: SeaThing | null, rnd: number): SeaThing {
  const pool = SEA_THINGS.filter((s) => s !== prev);
  return pool[Math.min(pool.length - 1, Math.floor(rnd * pool.length))];
}
