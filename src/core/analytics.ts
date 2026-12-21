/** Which minigames are played and how often, counted by GoatCounter (https://astaric.goatcounter.com, the script is in
 *  `index.html`). No cookies and nothing about the player: only the name of the game. The dev server leaves the script
 *  out (`dev/noPlayCounter.ts`), and it does not count on localhost or the LAN, so development adds nothing. */

interface GoatCounter {
  count?(hit: { path: string; title: string; event: boolean; no_session: boolean }): void;
}

declare global {
  interface Window { goatcounter?: GoatCounter }
}

/** One play of `game` (its scene key). Without the script (blocked, offline, not loaded yet) the play goes uncounted. */
export function countPlay(game: string): void {
  // `no_session`: otherwise a game played again within 8 hours is counted only once
  window.goatcounter?.count?.({ path: `play/${game}`, title: game, event: true, no_session: true });
}
