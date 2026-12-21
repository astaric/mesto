import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { noPlayCounter } from './noPlayCounter';

describe('noPlayCounter', () => {
  it('takes the counter out of the dev page and nothing else', () => {
    expect(indexHtml).toContain('gc.zgo.at/count.js');
    const served = noPlayCounter.transformIndexHtml(indexHtml);
    expect(served).not.toContain('gc.zgo.at');
    expect(served).not.toContain('data-goatcounter');
    expect(served).toContain('src="/src/main.ts"');
    expect(served.match(/<script/g)).toHaveLength(indexHtml.match(/<script/g)!.length - 1);
  });

  it('runs only on the dev server, so the build still counts', () => {
    expect(noPlayCounter.apply).toBe('serve');
  });
});
