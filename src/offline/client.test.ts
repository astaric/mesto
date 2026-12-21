import { describe, expect, it } from 'vitest';
import { mustReload, startOffline, type Page, type Workers } from './client';

function open(over: Partial<Page> = {}) {
  const state = { onTitle: false, visible: true, reloads: 0, updates: 0, posted: [] as unknown[], registered: [] as unknown[] };
  const listeners: Record<string, (e: { data?: unknown }) => void> = {};
  const saved = new Map<string, string>();
  let tick = () => {};
  let front = () => {};
  const workers: Workers = {
    register: async (url, options) => {
      state.registered.push([url, options]);
      return { update: async () => { state.updates++; throw new Error('offline'); } };
    },
    controller: { postMessage: (m) => { state.posted.push(m); } },
    addEventListener: (type, run) => { listeners[type] = run; },
    startMessages: () => {},
  };
  const page: Page = {
    build: 10,
    workers,
    onTitle: () => state.onTitle,
    visible: () => state.visible,
    onVisible: (run) => { front = run; },
    every: (_, run) => { tick = run; },
    memory: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => { saved.set(k, v); } },
    reload: () => { state.reloads++; },
    ...over,
  };
  startOffline(page);
  return {
    state,
    tick: () => tick(),
    front: () => front(),
    say: (build: number) => listeners.message({ data: { build } }),
    takeOver: () => listeners.controllerchange({}),
  };
}

describe('mustReload', () => {
  it('only on the title, for a newer worker, once', () => {
    expect(mustReload(10, 11, true, 0)).toBe(true);
    expect(mustReload(10, 11, false, 0)).toBe(false);
    expect(mustReload(10, 10, true, 0)).toBe(false);
    expect(mustReload(11, 10, true, 0)).toBe(false); // the page came from the network, the worker is not there yet
    expect(mustReload(10, 11, true, 11)).toBe(false);
  });
});

describe('startOffline', () => {
  it('registers by a relative address, past the browser\'s cache', () => {
    expect(open().state.registered).toEqual([['./sw.js', { updateViaCache: 'none' }]]);
  });

  it('does not reload in the middle of a game, and does once the title shows', () => {
    const page = open();
    page.say(11);
    page.tick();
    expect(page.state.reloads).toBe(0);
    page.state.onTitle = true;
    page.tick();
    page.tick();
    expect(page.state.reloads).toBe(1);
  });

  it('waits while the app is in the background', () => {
    const page = open();
    page.state.onTitle = true;
    page.state.visible = false;
    page.say(11);
    page.tick();
    expect(page.state.reloads).toBe(0);
  });

  it('looks for a new deploy when the app comes to the front, and asks a worker that takes over', async () => {
    const page = open();
    await Promise.resolve();
    page.front();
    page.takeOver();
    expect(page.state.updates).toBe(1);
    expect(page.state.posted).toEqual(['build', 'build', 'build']);
  });

  it('does not reload at all if it cannot remember having done so', () => {
    const page = open({ memory: { getItem: () => null, setItem: () => { throw new Error('full'); } } });
    page.state.onTitle = true;
    page.say(11);
    page.tick();
    expect(page.state.reloads).toBe(0);
  });
});
