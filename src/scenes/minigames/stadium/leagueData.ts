// The football league: the players on sale, the clubs to beat and the line-ups. No Phaser in here.

/** `r`: the size of the disc (a big player is harder to get past, a small one quick), `speed` and `power` (of a pass
 *  or shot) are factors of an ordinary player's. */
export interface Spec { r: number; speed: number; power: number; id?: string }

export const TEAM = 8; // the keeper and seven others
export const ROOKIE: Spec = { r: 44, speed: 1, power: 1 };

export const FOOTBALLERS = [
  { id: 'mouse', price: 8, r: 34, speed: 1.2, power: 0.95 },
  { id: 'bull', price: 10, r: 60, speed: 0.95, power: 1.15 },
  { id: 'gazelle', price: 14, r: 38, speed: 1.3, power: 1 },
  { id: 'rock', price: 16, r: 64, speed: 1, power: 1.1 },
  { id: 'cannon', price: 20, r: 50, speed: 1.05, power: 1.4 },
  { id: 'flash', price: 24, r: 40, speed: 1.45, power: 1.1 },
  { id: 'eagle', price: 28, r: 48, speed: 1.25, power: 1.25 },
  { id: 'wizard', price: 34, r: 46, speed: 1.35, power: 1.3 },
  { id: 'giant', price: 40, r: 68, speed: 1.15, power: 1.35 },
  { id: 'king', price: 50, r: 56, speed: 1.4, power: 1.45 },
] as const satisfies readonly (Spec & { price: number })[];

/** The clubs, weakest first; beating one opens the next. `prize`: coins for winning. */
export const CLUBS = [
  { id: 'frogs', prize: 8, r: 38, speed: 0.72, power: 0.85 },
  { id: 'bears', prize: 12, r: 52, speed: 0.8, power: 0.95 },
  { id: 'wolves', prize: 16, r: 44, speed: 0.95, power: 1 },
  { id: 'lions', prize: 22, r: 52, speed: 1.05, power: 1.15 },
  { id: 'dragons', prize: 30, r: 56, speed: 1.18, power: 1.3 },
] as const;

/** Places in the line-up (0 is the keeper), best first: up front, then midfield, then the back. */
const PLACES = [7, 4, 5, 6, 1, 2, 3];

/** The child's team: bought players take the places of the rookies, the dearest ones furthest forward. */
export function squadOf(owned: readonly string[]): Spec[] {
  const squad: Spec[] = Array.from({ length: TEAM }, () => ROOKIE);
  const bought = FOOTBALLERS.filter(f => owned.includes(f.id)).sort((a, b) => b.price - a.price);
  bought.slice(0, PLACES.length).forEach((f, i) => { squad[PLACES[i]] = f; });
  return squad;
}

/** A club's team: all alike but for the size, which varies a little. */
export function clubSquad(level: number): Spec[] {
  const c = CLUBS[level - 1];
  return Array.from({ length: TEAM }, (_, i) => ({ r: c.r + [0, -6, 6][i % 3], speed: c.speed, power: c.power }));
}

/** Club `level` (1 is the first) can be played once the one before it is beaten. */
export const isOpen = (level: number, beaten: number): boolean => level <= beaten + 1;
