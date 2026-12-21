// Timers for a game's simulation, driven by the time it is given (`update`), so that tests can play through it. The
// scene gives it the frame's delta, as Phaser's own `time.delayedCall` gets it.

export interface Timer {
  /** It will not fire any more. */
  cancel(): void;
}

export interface Clock {
  /** Milliseconds passed to `update` so far. */
  readonly now: number;
  after(ms: number, fn: () => void): Timer;
  /** Move on by `ms`, firing what came due, the earliest first. */
  update(ms: number): void;
}

export function clock(): Clock {
  let now = 0;
  const waiting: { at: number; fn: () => void }[] = [];
  const remove = (t: { at: number; fn: () => void }): boolean => {
    const i = waiting.indexOf(t);
    if (i >= 0) waiting.splice(i, 1);
    return i >= 0;
  };
  return {
    get now() { return now; },
    after(ms, fn) {
      const timer = { at: now + ms, fn };
      waiting.push(timer);
      return { cancel: () => { remove(timer); } };
    },
    update(ms) {
      now += ms;
      // what a timer sets up now counts from now on, so it is not due in this same step
      const due = waiting.filter((t) => t.at <= now).sort((a, b) => a.at - b.at);
      for (const t of due) if (remove(t)) t.fn();
    },
  };
}
