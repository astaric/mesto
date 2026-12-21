import { beforeEach, describe, expect, it } from 'vitest';
import { activate, cacheName, dropCaches, install, NETWORK_MS, respond, staleCaches, type Build, type Env } from './worker';

const SCOPE = 'https://someone.github.io/mesto/';

/** Cache storage in memory, keyed by address. */
function fakeCaches() {
  const store = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    const entries = store.get(name) ?? store.set(name, new Map()).get(name)!;
    return { put: async (url: string, res: Response) => void entries.set(url, res) } as unknown as Cache;
  };
  const match = async (url: RequestInfo | URL, options?: { cacheName?: string }) => {
    for (const [name, entries] of store) {
      if (options?.cacheName && name !== options.cacheName) continue;
      const hit = entries.get(String(url));
      if (hit) return hit.clone();
    }
    return undefined;
  };
  return {
    store,
    open,
    match,
    keys: async () => [...store.keys()],
    delete: async (name: string) => store.delete(name),
  };
}

/** The server: what it serves by path, or nothing at all (`offline`), or an answer that never comes (`stalled`). */
function fakeServer(files: Record<string, string>) {
  const server = {
    files,
    offline: false,
    stalled: false,
    asked: [] as string[],
    fetch: (request: string | Request): Promise<Response> => {
      const url = typeof request === 'string' ? request : request.url;
      server.asked.push(url);
      if (server.offline) return Promise.reject(new TypeError('offline'));
      if (server.stalled) return new Promise(() => {});
      const path = url.slice(SCOPE.length).split('?')[0] || 'index.html';
      const body = server.files[path];
      return Promise.resolve(body === undefined ? new Response('no', { status: 404 }) : new Response(body));
    },
  };
  return server;
}

// the fake hash of a file is its content
const buildOf = (id: number, files: Record<string, string>): Build => ({ id, files: { ...files } });
const get = (path: string, mode: RequestMode = 'cors', method = 'GET') => ({ url: SCOPE + path, mode, method }) as Request;
const page = () => get('', 'navigate');

const OLD = { 'index.html': 'old page', 'assets/index-old.js': 'old code', 'manifest.webmanifest': 'old manifest' };
const NEW = { 'index.html': 'new page', 'assets/index-new.js': 'new code', 'manifest.webmanifest': 'new manifest' };

let caches: ReturnType<typeof fakeCaches>;
let server: ReturnType<typeof fakeServer>;
let env: Env;
beforeEach(() => {
  caches = fakeCaches();
  server = fakeServer({ ...OLD });
  env = {
    scope: SCOPE,
    caches,
    fetch: (request) => server.fetch(request),
    sha256: async (data) => new TextDecoder().decode(data),
    // the network has had its time as soon as whatever can answer has
    timeout: (ms) => new Promise((done) => setTimeout(done, ms === NETWORK_MS ? 5 : ms)),
  };
});

const text = async (answer: Promise<Response> | undefined) => (await answer!).text();

describe('install', () => {
  it('saves every file under its own address, fetched past the caches on the way', async () => {
    await install(buildOf(1, OLD), env);
    expect([...caches.store.get(cacheName(1))!.keys()].sort()).toEqual(Object.keys(OLD).map((p) => SCOPE + p).sort());
    expect(server.asked.every((url) => url.endsWith('?v=1'))).toBe(true);
  });

  it.each([
    ['a file is missing', () => { delete server.files['assets/index-new.js']; }],
    ['a file is still the last deploy\'s', () => { server.files['index.html'] = OLD['index.html']; }],
    ['a file arrives in part', () => { server.files['assets/index-new.js'] = 'new co'; }],
    ['the network is gone', () => { server.offline = true; }],
  ])('keeps nothing when %s', async (_, breakIt) => {
    await install(buildOf(1, OLD), env);
    server.files = { ...NEW };
    breakIt();
    await expect(install(buildOf(2, NEW), env)).rejects.toThrow();
    expect(await caches.keys()).toEqual([cacheName(1)]);
  });
});

describe('activate', () => {
  it('keeps the build before, drops older ones and those of the first offline mode, and no one else\'s', () => {
    const names = ['mesto-1', 'mesto-3', 'mesto-2', 'mesto-4', 'silly-food-ab12', 'another-site'];
    expect(staleCaches(names, 3)).toEqual(['mesto-1', 'silly-food-ab12']);
  });

  it('runs on the caches there are', async () => {
    for (const name of ['mesto-1', 'mesto-2', 'mesto-3']) await caches.open(name);
    await activate(buildOf(3, {}), env);
    expect(await caches.keys()).toEqual(['mesto-2', 'mesto-3']);
  });
});

describe('respond', () => {
  const build = buildOf(1, OLD);
  beforeEach(() => install(build, env));

  it('takes the page from the network, so a new deploy shows at once', async () => {
    server.files = { ...NEW };
    expect(await text(respond(build, env, page()))).toBe('new page');
    expect(await text(respond(build, env, get('?lang=en', 'navigate')))).toBe('new page');
    expect(await text(respond(build, env, get('manifest.webmanifest')))).toBe('new manifest');
    expect(await text(respond(build, env, get('assets/index-new.js')))).toBe('new code');
  });

  it('serves the whole game without a network', async () => {
    server.offline = true;
    expect(await text(respond(build, env, page()))).toBe('old page');
    expect(await text(respond(build, env, get('?lang=en', 'navigate')))).toBe('old page');
    expect(await text(respond(build, env, get('index.html', 'navigate')))).toBe('old page');
    expect(await text(respond(build, env, get('assets/index-old.js')))).toBe('old code');
  });

  it('shows the saved page when the network does not answer in time', async () => {
    server.stalled = true;
    expect(await text(respond(build, env, page()))).toBe('old page');
  });

  it('shows the saved page when the server answers with an error', async () => {
    server.files = {};
    expect(await text(respond(build, env, page()))).toBe('old page');
  });

  it('shows the page of its own build, not of the one it kept', async () => {
    server.files = { ...NEW };
    await install(buildOf(2, NEW), env);
    server.offline = true;
    expect(await text(respond(buildOf(2, NEW), env, page()))).toBe('new page');
    // while code of the build before is still there for a page of that build
    expect(await text(respond(buildOf(2, NEW), env, get('assets/index-old.js')))).toBe('old code');
  });

  it('waits for the network when nothing is saved (storage cleared)', async () => {
    caches.store.clear();
    expect(await text(respond(build, env, page()))).toBe('old page');
  });

  it('loads from the network when the storage cannot be read', async () => {
    env.caches = { ...caches, match: () => Promise.reject(new Error('broken')) };
    expect(await text(respond(build, env, get('assets/index-old.js')))).toBe('old code');
    server.files = {};
    expect((await respond(build, env, page())!).status).toBe(404);
  });

  it('leaves alone what is not the game\'s', () => {
    expect(respond(build, env, { url: 'https://gc.zgo.at/count.js', method: 'GET', mode: 'no-cors' } as Request)).toBeUndefined();
    expect(respond(build, env, { url: 'https://someone.github.io/other/', method: 'GET', mode: 'navigate' } as Request)).toBeUndefined();
    expect(respond(build, env, get('', 'navigate', 'POST'))).toBeUndefined();
    expect(respond(build, env, get('something-else'))).toBeUndefined();
  });
});

describe('dropCaches', () => {
  it('drops this game\'s caches only', async () => {
    for (const name of ['mesto-1', 'silly-food-ab12', 'another-site']) await caches.open(name);
    await dropCaches(caches);
    expect(await caches.keys()).toEqual(['another-site']);
  });
});
