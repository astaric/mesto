import { describe, expect, it } from 'vitest';
import { FIGHTERS, POSES, POWER_ICON, fighterSvg } from './fighters';
import { en } from '../../../test/text';

describe('fighters', () => {
  it('fifteen of them, each with a name, a power and a face of its own', () => {
    expect(FIGHTERS).toHaveLength(15);
    expect(new Set(FIGHTERS.map((f) => f.id)).size).toBe(15);
    expect(new Set(FIGHTERS.map((f) => f.head)).size).toBe(15);
    for (const f of FIGHTERS) expect(`fighter.${f.id}` in en, f.id).toBe(true);
    expect(new Set(FIGHTERS.map((f) => f.power))).toEqual(new Set(Object.keys(POWER_ICON)));
  });

  it('every pose is a well-formed picture', () => {
    for (const f of FIGHTERS) for (const pose of POSES) {
      const doc = new DOMParser().parseFromString(fighterSvg(f, pose), 'image/svg+xml');
      expect(doc.querySelector('parsererror'), `${f.id} ${pose}`).toBeNull();
    }
  });
});
