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
  { id: 'ant', price: 6, r: 40, speed: 1.1, power: 0.95 },
  { id: 'fox', price: 7, r: 64, speed: 0.95, power: 1.1 },
  { id: 'hare', price: 8, r: 44, speed: 1.05, power: 1 },
  { id: 'owl', price: 9, r: 34, speed: 0.95, power: 1.15 },
  { id: 'goat', price: 10, r: 46, speed: 1.15, power: 0.95 },
  { id: 'beaver', price: 12, r: 52, speed: 1.05, power: 1.1 },
  { id: 'hedgehog', price: 13, r: 48, speed: 1.1, power: 1.05 },
  { id: 'squirrel', price: 15, r: 56, speed: 0.95, power: 1.2 },
  { id: 'otter', price: 17, r: 36, speed: 1.1, power: 1.1 },
  { id: 'badger', price: 19, r: 68, speed: 1.2, power: 1.05 },
  { id: 'lynx', price: 20, r: 40, speed: 1.15, power: 1.05 },
  { id: 'boar', price: 22, r: 64, speed: 1.05, power: 1.2 },
  { id: 'stag', price: 24, r: 44, speed: 1.1, power: 1.1 },
  { id: 'falcon', price: 26, r: 34, speed: 1.05, power: 1.25 },
  { id: 'bee', price: 28, r: 46, speed: 1.25, power: 1.05 },
  { id: 'horse', price: 30, r: 52, speed: 1.15, power: 1.2 },
  { id: 'ram', price: 33, r: 48, speed: 1.2, power: 1.15 },
  { id: 'panda', price: 35, r: 56, speed: 1.05, power: 1.3 },
  { id: 'koala', price: 37, r: 36, speed: 1.2, power: 1.2 },
  { id: 'kangaroo', price: 39, r: 68, speed: 1.25, power: 1.15 },
  { id: 'cheetah', price: 42, r: 40, speed: 1.25, power: 1.15 },
  { id: 'zebra', price: 44, r: 64, speed: 1.15, power: 1.3 },
  { id: 'rhino', price: 46, r: 44, speed: 1.2, power: 1.2 },
  { id: 'hippo', price: 49, r: 34, speed: 1.1, power: 1.35 },
  { id: 'gorilla', price: 51, r: 46, speed: 1.35, power: 1.15 },
  { id: 'panther', price: 54, r: 52, speed: 1.2, power: 1.3 },
  { id: 'tiger', price: 56, r: 48, speed: 1.25, power: 1.25 },
  { id: 'shark', price: 59, r: 56, speed: 1.15, power: 1.4 },
  { id: 'dolphin', price: 61, r: 36, speed: 1.25, power: 1.25 },
  { id: 'whale', price: 64, r: 68, speed: 1.35, power: 1.2 },
  { id: 'rocket', price: 66, r: 40, speed: 1.35, power: 1.25 },
  { id: 'comet', price: 69, r: 64, speed: 1.2, power: 1.4 },
  { id: 'storm', price: 72, r: 44, speed: 1.3, power: 1.3 },
  { id: 'thunder', price: 74, r: 34, speed: 1.2, power: 1.4 },
  { id: 'lightning', price: 77, r: 46, speed: 1.4, power: 1.25 },
  { id: 'tornado', price: 80, r: 52, speed: 1.3, power: 1.4 },
  { id: 'volcano', price: 82, r: 48, speed: 1.35, power: 1.35 },
  { id: 'meteor', price: 85, r: 56, speed: 1.2, power: 1.5 },
  { id: 'avalanche', price: 88, r: 36, speed: 1.35, power: 1.35 },
  { id: 'tsunami', price: 91, r: 68, speed: 1.45, power: 1.3 },
  { id: 'ninja', price: 94, r: 40, speed: 1.4, power: 1.35 },
  { id: 'knight', price: 96, r: 64, speed: 1.3, power: 1.5 },
  { id: 'pirate', price: 99, r: 44, speed: 1.4, power: 1.4 },
  { id: 'robot', price: 102, r: 34, speed: 1.3, power: 1.5 },
  { id: 'astronaut', price: 105, r: 46, speed: 1.5, power: 1.35 },
  { id: 'hero', price: 108, r: 52, speed: 1.4, power: 1.5 },
  { id: 'phoenix', price: 111, r: 48, speed: 1.45, power: 1.45 },
  { id: 'unicorn', price: 114, r: 56, speed: 1.3, power: 1.6 },
  { id: 'titan', price: 117, r: 36, speed: 1.45, power: 1.45 },
  { id: 'legend', price: 120, r: 68, speed: 1.5, power: 1.4 },
] as const satisfies readonly (Spec & { price: number })[];

/** The clubs, weakest first; beating one opens the next. `prize`: coins for winning. */
export const CLUBS = [
  { id: 'frogs', prize: 8, r: 38, speed: 0.72, power: 0.85 },
  { id: 'bears', prize: 12, r: 52, speed: 0.8, power: 0.95 },
  { id: 'ducks', prize: 14, r: 42, speed: 0.86, power: 0.95 },
  { id: 'wolves', prize: 16, r: 44, speed: 0.95, power: 1 },
  { id: 'foxes', prize: 19, r: 40, speed: 1, power: 1.05 },
  { id: 'lions', prize: 22, r: 52, speed: 1.05, power: 1.15 },
  { id: 'bulls', prize: 25, r: 60, speed: 1.08, power: 1.18 },
  { id: 'eagles', prize: 28, r: 44, speed: 1.12, power: 1.22 },
  { id: 'dragons', prize: 32, r: 56, speed: 1.18, power: 1.3 },
  { id: 'sharks', prize: 36, r: 50, speed: 1.21, power: 1.33 },
  { id: 'tigers', prize: 40, r: 54, speed: 1.24, power: 1.36 },
  { id: 'rhinos', prize: 45, r: 64, speed: 1.26, power: 1.4 },
  { id: 'ninjas', prize: 50, r: 40, speed: 1.32, power: 1.42 },
  { id: 'robots', prize: 56, r: 56, speed: 1.36, power: 1.46 },
  { id: 'legends', prize: 70, r: 60, speed: 1.42, power: 1.52 },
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

/** How many cards fit in a row of the league screen, and how many rows of players. */
export const PER_ROW = 5;
export const PER_PAGE = PER_ROW * 2;
