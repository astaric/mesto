/** Collects every game: the shell's `game.ts` and the one in each folder of `minigames/`. Importing this fills
 *  `groups`, the art lists and the rest that `core/` offers to games. No Phaser here (the scene classes are collected in
 *  `registry.ts`), so tests import it to see the whole game's data. */
import { addGame, type AnyGame } from '../core/game';
import { groups } from '../core/stages';
import { spots } from './city/town';
import shell from './game';

const found = import.meta.glob<AnyGame>('./minigames/*/game.ts', { eager: true, import: 'default' });

const all: AnyGame[] = [shell, ...Object.values(found)];
all.forEach(addGame); // the shell first: it holds the town the others build in

// The town's stages (the minigame list shows them in this order) stand in the order of the town's spots.
const place = (id: string): number => spots.findIndex((s) => s.id === id);
groups.city.stages.sort((a, b) => place(a.id) - place(b.id));
