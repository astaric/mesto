// The puzzles that are little games: pairs of cards, repeating a tune, spelling, pouring jugs, the tower and the river.
import { sfx } from '../../../../../core/sfx';
import { INK } from '../../../../../core/theme';
import { text } from '../../../../../core/touch';
import { t } from '../../../../../i18n';
import {
  CARD_FACES, DISCS, JUG_SIZES, JUG_TARGETS, PASSENGERS, SIMON_COLOURS, WORD_PICTURES, cross, emptyJug, fillJug, move, newDeck,
  newPegs, newRiver, newTunes, pour, riverDone, scramble, towerDone, type Jugs,
} from '../puzzleLogic';
import { WIRE_COLORS } from '../../westLogic';
import { dots, layer, pad, roundDone, title, type PuzzleDef } from './panel';

export const memory: PuzzleDef = {
  icon: '🃏', height: 1150,
  make: (rand) => {
    const deck = newDeck(rand);
    const found = new Set<number>();
    let open: number[] = [];
    return (ctx) => {
      if (open.length > 1) open = [];
      title(ctx, 'jail.memory', -480);
      const redraw = layer(ctx, (add) => deck.forEach((face, i) => {
        const up = found.has(i) || open.includes(i);
        const x = (i % 4 - 1.5) * 240, y = -240 + Math.floor(i / 4) * 290;
        pad(ctx, add, x, y, 220, up ? CARD_FACES[face] : '❓', () => {
          if (up || open.length > 1) return;
          sfx.click();
          open.push(i);
          if (open.length === 2 && deck[open[0]] === deck[open[1]]) {
            open.forEach((k) => found.add(k));
            open = [];
            redraw();
            if (found.size === deck.length) ctx.win(); else sfx.coin();
            return;
          }
          redraw();
          if (open.length === 2) ctx.scene.time.delayedCall(900, () => { open = []; redraw(); });
        }, { fill: up ? 0xffffff : 0xffd23f, font: 130 });
      }));
    };
  },
};

export const simon: PuzzleDef = {
  icon: '🎵', height: 900,
  make: (rand) => {
    const tunes = newTunes(rand);
    let round = 0;
    return (ctx) => {
      const { scene, panel } = ctx;
      title(ctx, 'jail.simon', -360);
      let typed = 0, showing = false;
      const lights = WIRE_COLORS.slice(0, SIMON_COLOURS).map((colour, c) =>
        scene.add.circle((c - (SIMON_COLOURS - 1) / 2) * 240, 60, 105, colour).setStrokeStyle(10, INK).setAlpha(0.45).setInteractive());
      panel.add(lights);
      const redraw = layer(ctx, (add) => dots(ctx, add, -220, round, tunes.length));
      const flash = (c: number): void => {
        lights[c].setAlpha(1).setScale(1.15);
        sfx.click();
        scene.time.delayedCall(350, () => { if (lights[c].active) lights[c].setAlpha(0.45).setScale(1); });
      };
      const play = (): void => {
        if (!panel.active || round >= tunes.length) return;
        showing = true;
        typed = 0;
        tunes[round].forEach((c, i) => scene.time.delayedCall(600 + i * 600, () => { if (panel.active) flash(c); }));
        scene.time.delayedCall(600 + tunes[round].length * 600, () => { showing = false; });
      };
      lights.forEach((light, c) => light.on('pointerdown', () => {
        if (showing || round >= tunes.length) return;
        flash(c);
        if (c !== tunes[round][typed]) { ctx.miss(); showing = true; scene.time.delayedCall(700, play); return; }
        if (++typed < tunes[round].length) return;
        round++;
        redraw();
        roundDone(ctx, round, tunes.length);
        showing = true;
        scene.time.delayedCall(700, play);
      }));
      pad(ctx, (o) => { panel.add(o); return o; }, 0, 300, 170, '🔁', () => { if (!showing) play(); });
      play();
    };
  },
};

export const word: PuzzleDef = {
  icon: '🔤', height: 950,
  make: (rand) => {
    const mixes = WORD_PICTURES.map((_, i) => scramble(t('jail.words').split(',')[i], rand));
    let round = 0, used: number[] = [];
    return (ctx) => {
      const words = t('jail.words').split(',');
      title(ctx, 'jail.word', -390);
      const redraw = layer(ctx, (add) => {
        dots(ctx, add, -300, round, words.length);
        const at = Math.min(round, words.length - 1);
        add(text(ctx.scene, 0, -160, WORD_PICTURES[at], 150));
        const letters = [...words[at]];
        const step = 1000 / Math.max(letters.length, 6);
        letters.forEach((_, i) => {
          const x = (i - (letters.length - 1) / 2) * step;
          add(ctx.scene.add.rectangle(x, 60, step - 14, 12, INK));
          if (i < used.length) add(text(ctx.scene, x, 0, mixes[at][used[i]], 100));
        });
        mixes[at].forEach((letter, k) => {
          if (used.includes(k)) return;
          pad(ctx, add, (k - (letters.length - 1) / 2) * step, 260, step - 14, letter, () => {
            if (round >= words.length) return;
            if (letter !== letters[used.length]) { ctx.miss(); return; }
            sfx.click();
            used.push(k);
            if (used.length === letters.length) {
              round++;
              if (round < words.length) used = [];
              redraw();
              roundDone(ctx, round, words.length);
              return;
            }
            redraw();
          });
        });
      });
    };
  },
};

export const jugs: PuzzleDef = {
  icon: '🪣', height: 1180,
  make: () => {
    let water: Jugs = [0, 0];
    let round = 0;
    return (ctx) => {
      const { scene } = ctx;
      title(ctx, 'jail.jugs', -500);
      const redraw = layer(ctx, (add) => {
        dots(ctx, add, -420, round, JUG_TARGETS.length);
        const target = JUG_TARGETS[Math.min(round, JUG_TARGETS.length - 1)];
        add(text(scene, 0, -320, t('jail.litres', { n: target }), 90));
        const act = (next: Jugs): void => {
          if (round >= JUG_TARGETS.length) return;
          sfx.click();
          water = next;
          if (water.includes(target)) { round++; redraw(); roundDone(ctx, round, JUG_TARGETS.length); return; }
          redraw();
        };
        ([0, 1] as const).forEach((i) => {
          const x = i === 0 ? -260 : 260, size = JUG_SIZES[i], h = size * 80;
          add(scene.add.rectangle(x, 190 - h / 2, 240, h, 0xffffff).setStrokeStyle(10, INK));
          if (water[i]) add(scene.add.rectangle(x, 190 - (water[i] * 80) / 2, 230, water[i] * 80, 0x3fa7ff));
          add(text(scene, x, 240, `${water[i]} / ${size}`, 60));
          pad(ctx, add, x - 150, 390, 130, '🚰', () => act(fillJug(water, i)));
          pad(ctx, add, x, 390, 130, i === 0 ? '➡️' : '⬅️', () => act(pour(water, i)), { fill: 0xffd23f });
          pad(ctx, add, x + 150, 390, 130, '🗑️', () => act(emptyJug(water, i)));
        });
      });
    };
  },
};

export const hanoi: PuzzleDef = {
  icon: '🗼', height: 900,
  make: () => {
    let pegs = newPegs();
    let chosen = -1;
    return (ctx) => {
      const { scene } = ctx;
      title(ctx, 'jail.hanoi', -360);
      const redraw = layer(ctx, (add) => pegs.forEach((discs, p) => {
        const x = (p - 1) * 340;
        add(scene.add.rectangle(x, 40, 320, 560, chosen === p ? 0xffe9a8 : 0xffffff).setStrokeStyle(8, INK)).setInteractive().on('pointerdown', () => {
          if (towerDone(pegs)) return;
          if (chosen < 0) { if (discs.length) { chosen = p; sfx.click(); redraw(); } return; }
          const next = move(pegs, chosen, p);
          if (next) { pegs = next; sfx.click(); } else if (chosen !== p) sfx.boing();
          chosen = -1;
          redraw();
          if (towerDone(pegs)) ctx.win();
        });
        add(scene.add.rectangle(x, 80, 24, 420, INK));
        if (p === 2) add(text(scene, x, -180, '🚩', 80));
        discs.forEach((d, k) => add(scene.add.rectangle(x, 260 - k * 80, 90 + (d * 200) / DISCS, 74, WIRE_COLORS[d - 1]).setStrokeStyle(8, INK)));
      }));
    };
  },
};

export const river: PuzzleDef = {
  icon: '🛶', height: 1150,
  make: () => {
    let state = newRiver();
    let aboard = -1;
    return (ctx) => {
      const { scene } = ctx;
      title(ctx, 'jail.river', -470);
      const redraw = layer(ctx, (add) => {
        add(scene.add.rectangle(0, 0, 420, 560, 0x3fa7ff));
        add(scene.add.rectangle(-360, 0, 300, 560, 0x9be08a));
        add(scene.add.rectangle(360, 0, 300, 560, 0x9be08a));
        const side = (bank: number): number => (bank === 0 ? -1 : 1);
        const boatX = side(state.boat) * 100;
        add(scene.add.rectangle(boatX, 60, 210, 90, 0xa0693a).setStrokeStyle(8, INK));
        add(text(scene, boatX - 50, -10, '🤠', 90));
        PASSENGERS.forEach((emoji, i) => {
          const tap = (): void => {
            if (riverDone(state) || state.banks[i] !== state.boat) return;
            sfx.click();
            aboard = aboard === i ? -1 : i;
            redraw();
          };
          if (aboard === i) pad(ctx, add, boatX + 50, -10, 100, emoji, tap, { round: true, font: 80 });
          else pad(ctx, add, side(state.banks[i]) * 360, -180 + i * 180, 150, emoji, tap, { round: true, font: 100 });
        });
        pad(ctx, add, 0, 420, 190, '⛵', () => {
          if (riverDone(state)) return;
          const next = cross(state, aboard);
          if (!next) { ctx.miss(); return; }
          sfx.pop();
          state = next;
          aboard = -1;
          redraw();
          if (riverDone(state)) ctx.win();
        }, { fill: 0xffd23f });
      });
    };
  },
};
