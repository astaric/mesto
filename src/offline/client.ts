/** The page's side of offline play: register the worker, look for a new deploy when the app comes back to the front,
 *  and reload a page that is behind, but only where a reload loses nothing (the title screen). */
import { dropCaches } from './worker';

export interface Workers {
  register(url: string, options: { updateViaCache: 'none' }): Promise<{ update(): Promise<unknown> }>;
  controller: { postMessage(message: unknown): void } | null;
  addEventListener(type: 'controllerchange' | 'message', run: (e: { data?: unknown }) => void): void;
  startMessages(): void;
}

export interface Page {
  /** The build this page runs (`Build.id`). */
  build: number;
  workers: Workers;
  onTitle(): boolean;
  visible(): boolean;
  onVisible(run: () => void): void;
  every(ms: number, run: () => void): void;
  /** Kept across a reload, gone when the app is closed. */
  memory: Pick<Storage, 'getItem' | 'setItem'>;
  reload(): void;
}

const RELOADED = 'offline-reloaded-for';

/** Is a worker of build `worker` reason to reload a page of build `page`? Only a newer one (the network may well have
 *  given the page a newer build than the worker has yet), and only once: if the reload brought the same old page,
 *  another would too. */
export const mustReload = (page: number, worker: number, onTitle: boolean, reloadedFor: number): boolean =>
  onTitle && worker > page && worker !== reloadedFor;

export function startOffline(page: Page): void {
  const { workers } = page;
  let newest = 0;
  let registration: { update(): Promise<unknown> } | undefined;
  const ask = () => workers.controller?.postMessage('build');

  workers.addEventListener('message', (e) => {
    const build = (e.data as { build?: unknown } | null)?.build;
    if (typeof build === 'number') newest = build;
  });
  workers.addEventListener('controllerchange', ask);
  workers.startMessages();
  // Relative: the game is served from a folder.
  workers.register('./sw.js', { updateViaCache: 'none' }).then((r) => { registration = r; }, () => {});
  ask();

  // An app on the home screen is resumed for days without loading a page, which is when a browser would look.
  page.onVisible(() => {
    registration?.update().catch(() => {}); // offline
    ask();
  });
  page.every(2000, () => {
    try {
      if (!page.visible() || !mustReload(page.build, newest, page.onTitle(), Number(page.memory.getItem(RELOADED)))) return;
      page.memory.setItem(RELOADED, String(newest));
      page.reload();
    } catch {
      // without the memory of having reloaded, do not risk a loop
    }
  });
}

/** Without offline play: the dev server, and a build that has switched it off. Removes what an earlier one left. */
export function stopOffline(): void {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.getRegistrations()
    // the origin may serve other sites, with workers of their own
    .then((all) => all.filter((r) => location.href.startsWith(r.scope)).forEach((r) => void r.unregister()))
    .catch(() => {});
  if ('caches' in window) dropCaches(caches).catch(() => {});
}
