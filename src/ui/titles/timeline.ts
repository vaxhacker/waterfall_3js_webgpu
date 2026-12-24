/** One showing of a name, on a clock that a hidden page keeps too. */
export interface Showing {
  /** When it starts to appear, in milliseconds. */
  readonly from: number
  /** Seconds it rests once it is all there. Infinity stays on. */
  readonly hold: number
  /** When it was asked to leave before its time. */
  readonly cut?: number | undefined
}
/** Seconds that a style takes to arrive and to go. */
export interface Pace {
  readonly enter: number
  readonly leave: number
}
export interface Moment {
  /** Seconds since it started to appear. */
  readonly age: number
  /** 0 while it is up, 1 once it has left. */
  readonly gone: number
}

/** Whoever draws the next scene is already moving, so an early exit is brisk. */
const briskly = 0.45

/** When it starts to go, or Infinity. */
export function leavesAt({ from, hold, cut }: Showing, { enter }: Pace) {
  return Math.min(from + (enter + hold) * 1000, cut ?? Infinity)
}

/** Where a showing stands at a time. Undefined before it starts, once it has
 * left, and for one that was called off before anyone saw it. */
export function momentAt(showing: Showing, pace: Pace, now: number): Moment | undefined {
  const end = leavesAt(showing, pace)
  if (now < showing.from || end <= showing.from) return
  const leave = showing.cut !== undefined && end === showing.cut ? Math.min(briskly, pace.leave) : pace.leave
  const gone = Math.max(0, (now - end) / 1000 / leave)
  if (gone >= 1) return
  return { age: (Math.min(now, end) - showing.from) / 1000, gone }
}

/** It stands still, so the last picture of it can stay. */
export const resting = ({ age, gone }: Moment, { enter }: Pace) => age >= enter && !gone
