/** The little of the service worker's global that `sw.ts` and `killSw.ts` use (TypeScript's own declarations of it do
 *  not go with those of the page). */
interface ExtendableEvent { waitUntil(done: Promise<unknown>): void }

export interface WorkerScope {
  addEventListener(type: 'install' | 'activate', run: (e: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', run: (e: { request: Request; respondWith(res: Promise<Response>): void }) => void): void;
  addEventListener(type: 'message', run: (e: { data: unknown; source: { postMessage(m: unknown): void } | null }) => void): void;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  registration: { scope: string; unregister(): Promise<boolean> };
}
