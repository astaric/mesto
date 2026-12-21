/** What the service worker decides, apart from the worker itself (`sw.ts`, `killSw.ts`), so that it can be tested.
 *  The rule that matters: a device with a network gets the newest deploy. The cache is only for when there is none. */

/** One deploy, as the build writes it into `sw.js`. */
export interface Build {
  /** When it was built: a later deploy has a larger number. */
  id: number;
  /** Every file of the build, by its path from the game's folder, with its SHA-256 in hex. */
  files: Record<string, string>;
}

export interface Env {
  /** The folder the game is served from, ending in `/` (`https://…/<repo>/`). */
  scope: string;
  caches: Pick<CacheStorage, 'open' | 'match' | 'keys' | 'delete'>;
  fetch(request: string | Request, init?: RequestInit): Promise<Response>;
  sha256(data: ArrayBuffer): Promise<string>;
  timeout(ms: number): Promise<void>;
}

/** How long the network may take to answer before the cached copy is shown instead. */
export const NETWORK_MS = 4000;

const PREFIX = 'mesto-';
/** Caches of the first offline mode. Devices may still hold them. */
const OLD_PREFIX = 'silly-food-';

export const cacheName = (id: number): string => `${PREFIX}${id}`;

/** A cache of this game's. The origin (`<user>.github.io`) may hold those of other sites too. */
export const isOurs = (name: string): boolean => name.startsWith(PREFIX) || name.startsWith(OLD_PREFIX);

/** The caches to drop once build `id` is in charge. The one before it stays, for a page of that build that is still
 *  loading; a newer one is another worker filling up. */
export function staleCaches(names: readonly string[], id: number): string[] {
  const idOf = (name: string) => Number(name.slice(PREFIX.length));
  const earlier = names.filter((n) => n.startsWith(PREFIX) && idOf(n) < id).sort((a, b) => idOf(a) - idOf(b));
  return [...earlier.slice(0, -1), ...names.filter((n) => n.startsWith(OLD_PREFIX))];
}

/** Fill the build's cache, all of it or nothing: a file that does not arrive, or is not the one this build made (a
 *  deploy still spreading over the CDN), fails the install. The worker in charge stays, and the browser tries again. */
export async function install(build: Build, env: Env): Promise<void> {
  const name = cacheName(build.id);
  try {
    const cache = await env.caches.open(name);
    await Promise.all(Object.entries(build.files).map(async ([path, hash]) => {
      const url = new URL(path, env.scope).href;
      // past the browser's cache and the CDN's: either may still hold the last deploy
      const res = await env.fetch(`${url}?v=${build.id}`, { cache: 'no-store' });
      const body = await res.arrayBuffer();
      if (!res.ok || await env.sha256(body) !== hash) throw new Error(`offline: ${path} did not arrive whole`);
      // a new response, without the address and the query it was fetched from
      await cache.put(url, new Response(body, { headers: res.headers }));
    }));
  } catch (error) {
    await env.caches.delete(name);
    throw error;
  }
}

export async function activate(build: Build, env: Env): Promise<void> {
  const names = await env.caches.keys();
  await Promise.all(staleCaches(names, build.id).map((n) => env.caches.delete(n)));
}

/** The answer to a request of the page, or `undefined` to leave it to the browser. */
export function respond(build: Build, env: Env, request: Request): Promise<Response> | undefined {
  // Other sites (the play counter) are not the worker's business.
  if (request.method !== 'GET' || !request.url.startsWith(env.scope)) return undefined;
  const path = request.url.slice(env.scope.length).split(/[?#]/)[0];
  const cached = async (key: string, cache?: string) => {
    try {
      return await env.caches.match(new URL(key, env.scope).href, { cacheName: cache, ignoreVary: true });
    } catch {
      return undefined; // storage that cannot be read must not stop the game loading from the network
    }
  };

  // A file in assets/ has its content's hash in its name, so any copy of it is the right one.
  if (path.startsWith('assets/')) return cached(path).then((hit) => hit ?? env.fetch(request));

  const key = path === '' && request.mode === 'navigate' ? 'index.html' : path;
  if (!(key in build.files)) return undefined;
  // Everything else keeps its name from one deploy to the next: the network first, asking whether it has changed.
  const network = env.fetch(request.url, { cache: 'no-cache' }).then(
    (res) => (res.ok && !res.redirected ? res : undefined),
    () => undefined,
  );
  return (async () => {
    const quick = await Promise.race([network, env.timeout(NETWORK_MS).then(() => undefined)]);
    return quick ?? await cached(key, cacheName(build.id)) ?? await network ?? env.fetch(request);
  })();
}

/** Undo offline play: drop this game's caches. */
export async function dropCaches(caches: Pick<CacheStorage, 'keys' | 'delete'>): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter(isOurs).map((n) => caches.delete(n)));
}
