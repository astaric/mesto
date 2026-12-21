// The rules of a weapon rack: things that are bought once, one of which is taken along. No Phaser.

/** What a game saves about its rack. */
export interface Rack<Id extends string> { owned: Id[]; weapon: Id }

/** `equipped`: an owned one was taken along; `bought`: paid for and taken; `locked`: not on sale yet; `poor`: not
 *  enough coins. */
export type RackTap = 'equipped' | 'bought' | 'locked' | 'poor';

/** A tap on a thing in the rack. `pay` takes the coins, or says false and takes nothing. */
export function rackTap<Id extends string>(rack: Rack<Id>, id: Id, price: number, pay: (price: number) => boolean, open = true): RackTap {
  if (rack.owned.includes(id)) {
    rack.weapon = id;
    return 'equipped';
  }
  if (!open) return 'locked';
  if (!pay(price)) return 'poor';
  rack.owned.push(id);
  rack.weapon = id;
  return 'bought';
}
