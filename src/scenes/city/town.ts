// The town as data: sizes, where things stand, and where the player may walk. No Phaser in here.
//
// A 3/4 ("45 degrees") view: the camera looks at the town from the south, so buildings show their front wall and
// a bit of roof, and things further down the screen (bigger y) draw in front. Every object's depth is its ground y.

export const WORLD_W = 7100;
export const WORLD_H = 3150;
export const NORTH = 2400; // the world also reaches this far above y = 0: the forest
export const TOWN_E = 3400; // east of this the street turns into a dirt country road
export const FARM_X = 4450; // where the country road reaches the farm yard

export const WALL_H = 360;
export const ROOF_D = 100;
export const BODY_H = WALL_H + ROOF_D; // how far up the screen a building's silhouette reaches
export const TOP_BASE = 760; // ground y of the top row's front wall (the player can't walk north of this)
export const BOTTOM_BASE = 1800; // ground y of the bottom row's front wall
export const MIN_Y = TOP_BASE + 10;
export const SOUTH_BASE = 2840; // ground y of the south row's front wall: a second street (`STREET2_E` long) runs between it and the bottom row
export const STREET2_E = 2860; // the second street ends here, in front of the boat pond
export const YARD_END = BOTTOM_BASE + 100; // the farm yard reaches past the bottom row's doors
export const YARD_WALK = { y0: 900, y1: 1250 }; // where the farm animals wander: between the two rows of buildings
export const MAX_Y = 3050;
export const START = { x: 260, y: 1050 };
export const ROAD_Y = 1050; // centre line of the street and the country road
export const PATH_X = 1690; // the path north, and the forest gate at its end
export const SOUTH_ROAD_END = 3000; // the dirt road south ends here: the forest path goes on, through the bottom row and across the second street
export const FOREST_GATE_Y = -1700;
export const FOUNTAIN = { x: 1700, y: 1060 };

export interface Spot { id: string; x: number; base: number; w: number; wall: number; roof: number; gable?: boolean; kind?: 'gate' | 'tower' | 'ship' | 'factory' | 'stadium' | 'portal' }
/** One enterable building per stage of the town, matched to it by stage `id`. Their order here is the order of the
 *  town's stages (the minigame list shows them in it). */
export const spots: Spot[] = [
  { id: 'checkout', x: 520, base: TOP_BASE, w: 460, wall: 0xffd9a8, roof: 0xff6b6b },          // checkout
  { id: 'pets', x: 1300, base: TOP_BASE, w: 460, wall: 0xffc6e0, roof: 0xb86bff },         // animals
  { id: 'sweets', x: 2080, base: TOP_BASE, w: 460, wall: 0xfff0a8, roof: 0xff8fb8 },         // sweets
  { id: 'fish', x: 2860, base: TOP_BASE, w: 460, wall: 0xc9ecff, roof: 0x3fa7ff },         // fish
  { id: 'octopus', x: 2320, base: BOTTOM_BASE, w: 520, wall: 0xbfe3ff, roof: 0x2e6fd1, gable: true }, // octopus house
  { id: 'cut', x: 1090, base: BOTTOM_BASE, w: 460, wall: 0xe4ffd0, roof: 0x4fbf6a },      // kitchen / cutting
  { id: 'pizza', x: 2200, base: SOUTH_BASE, w: 460, wall: 0xfff1d6, roof: 0xe8453c },      // pizzeria
  { id: 'stadium', x: 3400, base: TOP_BASE, w: 560, wall: 0, roof: 0, kind: 'stadium' },     // stadium, where the street ends
  { id: 'school', x: 1250, base: SOUTH_BASE, w: 440, wall: 0xffe3a0, roof: 0xc0392b, gable: true }, // school, in the south row on the second street
  { id: 'portal', x: 560, base: SOUTH_BASE, w: 320, wall: 0, roof: 0, kind: 'portal' },     // time portal (Rome, Wild West), in the south row
  { id: 'forest', x: PATH_X, base: FOREST_GATE_Y, w: 0, wall: 0, roof: 0, kind: 'gate' },    // forest, at the end of the path north
  { id: 'lookout', x: 1250, base: -1250, w: 0, wall: 0, roof: 0, kind: 'tower' },             // hunting lookout, in the clearing
  { id: 'mill', x: 2240, base: -1250, w: 0, wall: 0, roof: 0, kind: 'factory' },              // sawmill, in the clearing opposite the lookout
  { id: 'idle', x: 3950, base: TOP_BASE, w: 460, wall: 0xe8d7b0, roof: 0x8a5a2b, gable: true }, // idle sawmill, beside the country road
  { id: 'eggs', x: 4950, base: TOP_BASE, w: 560, wall: 0xe0463c, roof: 0x7a4a2a, gable: true }, // farm: barn (eggs)
  { id: 'farm', x: 5750, base: TOP_BASE, w: 460, wall: 0xfff0c0, roof: 0xe0903a, gable: true }, // farm: hen house (farm shooter)
  { id: 'cows', x: 6550, base: TOP_BASE, w: 460, wall: 0xf3f3f3, roof: 0x3b2a22, gable: true },    // farm: cow shed (milk)
  { id: 'sheep', x: 5750, base: BOTTOM_BASE, w: 460, wall: 0xf4efe2, roof: 0x8b8fa3, gable: true },  // farm: sheep pen (shearing)
  { id: 'pigsty', x: 4950, base: BOTTOM_BASE, w: 460, wall: 0xffc6c9, roof: 0xd9627a, gable: true }, // farm: pig sty (feed, ham)
  { id: 'rabbits', x: 6550, base: BOTTOM_BASE, w: 460, wall: 0xd9f0c4, roof: 0xff9a3c, gable: true }, // farm: rabbit hutch (carrots)
  { id: 'boat', x: 3420, base: 1950, w: 0, wall: 0, roof: 0, kind: 'ship' },                  // fishing boat, moored in a pond south-east of the town
  { id: 'airport', x: 4310, base: BOTTOM_BASE, w: 440, wall: 0xe9f1f7, roof: 0xe0463c },    // airport, on the country road (a ticket is 100 coins, 1000 with a pet)
  { id: 'food', x: 330, base: BOTTOM_BASE, w: 440, wall: 0xdfd3ff, roof: 0x7a6bd6 },       // funny food (monster) house
];

export type Rect = { x0: number; y0: number; x1: number; y1: number };

// The path north: it leaves the street through the gap between the 2nd and 3rd top buildings and climbs
// through the trees to a clearing with the forest gate. North of the street the player may only walk here.
export const PATH: Rect = { x0: 1580, x1: 1800, y0: -1150, y1: MIN_Y };
export const CLEARING: Rect = { x0: 900, x1: 2500, y0: -1730, y1: -1100 };
export const northZones: Rect[] = [PATH, CLEARING];

/** A door the player walks into. `wide` doors (the lookout's ladder, which stands beside the legs of the tower) also
 *  open from the sides and from a bit further away, because the player cannot get right in front of them. */
export interface DoorZone { x: number; y: number; wide?: boolean }

/** Where the player stands in the town after leaving a building: in front of its door, outside its zone or they would
 *  walk straight back in. A wide door also opens from the sides and from below, so the player steps out to its side
 *  (below it the clearing ends). */
export function exitPoint(d: DoorZone): { x: number; y: number } {
  return d.wide ? { x: d.x + 170, y: d.y + 60 } : { x: d.x + 90, y: d.y + 120 };
}

/** Is a player standing at (px, py) in the doorway of `d`? A plain door is a narrow strip just north of its foot
 *  (walking up into it); a wide one is a box around the foot, entered from any side. */
export function inDoorZone(d: DoorZone, px: number, py: number): boolean {
  const reachX = d.wide ? 130 : 70, up = d.wide ? 60 : 5, down = d.wide ? 120 : 45;
  return Math.abs(px - d.x) <= reachX && py <= d.y + down && py >= d.y - up;
}

/** Can the player stand at (x, y)? `walls` are the solid rectangles (buildings, lamps, trees, fountain). */
export function isBlocked(walls: Rect[], x: number, y: number): boolean {
  if (y > MAX_Y || x < 90 || x > WORLD_W - 90) return true;
  // north of the street only the path and the clearing are open
  if (y < MIN_Y && !northZones.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)) return true;
  return walls.some(w => x > w.x0 - 30 && x < w.x1 + 30 && y > w.y0 && y < w.y1);
}
