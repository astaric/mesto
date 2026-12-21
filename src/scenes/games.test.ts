import { describe, expect, it } from 'vitest';
import './games';
import { artScenes } from '../core/sceneArt';
import { groups } from '../core/stages';

const core = import.meta.glob<string>('/src/core/**/*.ts', { query: '?raw', import: 'default', eager: true });
const games = Object.keys(import.meta.glob('/src/scenes/minigames/*/game.ts'));
const classes = Object.keys(import.meta.glob('/src/scenes/minigames/*/scenes.ts'));
const folders = Object.keys(import.meta.glob('/src/scenes/minigames/*/**/*.ts')).map((p) => p.split('/')[4]);

describe('games', () => {
  it('core/ knows none of them', () => {
    for (const [file, source] of Object.entries(core)) expect(source, file).not.toMatch(/(from\s+|import\()'[^']*scenes\//);
  });

  it('every folder of minigames/ with code of its own declares a game and its scene classes, or is shared', () => {
    const declared = new Set(games.map((p) => p.split('/')[4]));
    expect([...new Set(folders)].filter((f) => !declared.has(f))).toEqual(['shared']);
    expect(classes.map((p) => p.replace('scenes.ts', 'game.ts'))).toEqual(games);
  });

  it('every stage opens a scene that a game declares', () => {
    const scenes = new Set(artScenes());
    for (const [id, { stages, lobby }] of Object.entries(groups)) {
      if (lobby) expect(scenes, id).toContain(lobby);
      for (const s of stages) expect(scenes, `${id}/${s.id}`).toContain(s.scene);
    }
  });
});
