import { describe, expect, it } from 'vitest';
import { artOf, artScenes, matchArt, SHARED_ART } from '../core/sceneArt';
import './games';
import { artKeys } from '../test/art';

/** Drawings nothing shows at the moment. */
const UNUSED = ['building', 'farm-icon', 'icon', 'metro', 'mud', 'octopus-icon', 'west-pickaxe'];

const sources = import.meta.glob('/src/scenes/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Words in a file that are also picture names but are not used as one: ids of balls, fighters, ingredients... */
const NOT_ART: Record<string, string[]> = {
  'city/town': ['boat', 'factory', 'fish', 'lookout', 'octopus', 'sheep', 'stadium'],
  'city/draw': ['bunny'],
  'idle/idleDraw': ['board'], 'idle/idleForklift': ['board'], 'idle/idlePlank': ['board'], 'idle/idleTruck': ['board'],
  'idle/idleView': ['board', 'worker'], 'idle/idleLogic': ['plank'], 'idle/IdleMill': ['worker'],
  'pizza/pizzaData': ['cheese', 'egg', 'garlic', 'ham'], 'pizza/pizzaLayout': ['egg'],
  'stadium/leagueData': ['rock'], 'stadium/fighters': ['cat'],
  'gold/goldLogic': ['rock'],
  // The lesson tables name the signs the School lobby draws; the exercises import them but never show them.
  'letters/index': ['school-abc', 'school-book', 'school-chain'],
  'syllables/index': ['school-chain', 'school-clap', 'school-die', 'school-long-short', 'school-same-end', 'school-same-start', 'school-syllables'],
  'words/index': ['school-formal', 'school-supplies', 'school-words'],
};

const SCENE_ART: Record<string, readonly string[]> = Object.fromEntries(artScenes().map((s) => [s, artOf(s)]));

const clean = (source: string): string => source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');

/** A scene's file and everything it imports from `src/scenes`. */
function filesOf(path: string, seen = new Set<string>()): Set<string> {
  if (seen.has(path)) return seen;
  seen.add(path);
  for (const [, from] of clean(sources[path]).matchAll(/^(?:import|export) (?!type )[^;]*?from '(\.[^']+)'/gm)) {
    const target = new URL(from, `file://${path}`).pathname;
    const file = [`${target}.ts`, `${target}/index.ts`].find((f) => f in sources);
    if (file) filesOf(file, seen);
  }
  return seen;
}

/** Picture names written in a file: whole literals, and templates such as `rome-vase-${n}`. */
function namedIn(path: string): string[] {
  const source = clean(sources[path]);
  const literals = [...source.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]).filter((k) => artKeys.has(k));
  const templates = [...source.matchAll(/`([a-z0-9-]*(?:\$\{[^}`]*\}[a-z0-9-]*)+)`/g)]
    .map((m) => m[1].replace(/\$\{[^}]*\}/g, '*'))
    .filter((p) => /[a-z]-|-[a-z]/.test(p)) // needs a fixed word, or it would match anything
    .flatMap((p) => matchArt([p], artKeys));
  const skip = Object.entries(NOT_ART).find(([end]) => path.endsWith(`/${end}.ts`))?.[1] ?? [];
  return [...literals, ...templates].filter((k) => !skip.includes(k));
}

describe('scene art', () => {
  it.each(Object.entries(SCENE_ART))('%s lists every picture named in its code', (scene, patterns) => {
    const own = Object.keys(sources).find((p) => p.endsWith(`/${scene}.ts`))!;
    const listed = new Set(matchArt([...patterns, ...SHARED_ART], artKeys));
    const missing = [...filesOf(own)].flatMap((f) => namedIn(f).filter((k) => !listed.has(k)).map((k) => `${k} (${f})`));
    expect(missing).toEqual([]);
  });

  it('has no entry that matches no file', () => {
    const stale = [...SHARED_ART, ...Object.values(SCENE_ART).flat()].filter((p) => matchArt([p], artKeys).length === 0);
    expect(stale).toEqual([]);
  });

  it('leaves no picture that no scene loads', () => {
    const used = new Set(matchArt([...SHARED_ART, ...Object.values(SCENE_ART).flat()], artKeys));
    expect([...artKeys].filter((k) => !used.has(k))).toEqual(UNUSED);
  });

  it('keeps `*` to one word', () => {
    expect(matchArt(['hound-*'], ['hound-red', 'hound-run-1-red'])).toEqual(['hound-red']);
    expect(matchArt(['hound-**'], ['hound-red', 'hound-run-1-red'])).toHaveLength(2);
  });
});
