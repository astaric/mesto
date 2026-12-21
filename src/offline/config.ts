/** Offline play. Set to `false` and push to switch it off again everywhere: the build then ships a `sw.js` that only
 *  removes the worker and its caches (`killSw.ts`), and the page stops registering one. */
export const OFFLINE: boolean = true;
