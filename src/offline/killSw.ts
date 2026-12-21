/** The `sw.js` of a build with offline play off (`config.ts`): devices that have a worker get this one, which removes
 *  the caches and itself. No fetch handler, so requests go to the network. It reloads nothing: the next launch is
 *  enough, and a reload here could land in the middle of a game. */
import { dropCaches } from './worker';
import type { WorkerScope } from './scope';

const sw = self as unknown as WorkerScope;
sw.addEventListener('install', (e) => e.waitUntil(sw.skipWaiting()));
sw.addEventListener('activate', (e) => e.waitUntil(dropCaches(caches).then(() => sw.registration.unregister())));
