/** The service worker, built into `sw.js` (`vite.offline.ts`). What it decides is in `worker.ts`. */
import { activate, install, respond, type Build, type Env } from './worker';
import type { WorkerScope } from './scope';

declare const __SW_BUILD__: Build;

const build = __SW_BUILD__; // once: `define` writes the whole list wherever the name stands
const sw = self as unknown as WorkerScope;
const env: Env = {
  scope: sw.registration.scope,
  caches,
  fetch: (request, init) => fetch(request, init),
  sha256: async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join(''),
  timeout: (ms) => new Promise((done) => setTimeout(done, ms)),
};

// Take over without waiting for the app to be closed: an open page has all its code in memory and reloads nothing.
sw.addEventListener('install', (e) => e.waitUntil(install(build, env).then(() => sw.skipWaiting())));
sw.addEventListener('activate', (e) => e.waitUntil(activate(build, env).then(() => sw.clients.claim())));
sw.addEventListener('fetch', (e) => {
  const answer = respond(build, env, e.request);
  if (answer) e.respondWith(answer);
});
// The page asks which build is in charge, to know when it is behind (`client.ts`).
sw.addEventListener('message', (e) => {
  if (e.data === 'build') e.source?.postMessage({ build: build.id });
});
