import type { DeerRole, DeerStance } from '@waterfallsim/studio/scene/placed-deer'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'

const { PI, abs, cos, exp, floor, imul, max, min, sin, sqrt } = Math
export const clamp = (x: number, lo = 0, hi = 1) => min(hi, max(lo, x))
export const smooth = (lo: number, hi: number, x: number) => {
  const t = clamp((x - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}

/** Numbers from 0 to 1, always the same for the same question. */
export type Dice = () => number
export function dice(...of: readonly number[]): Dice {
  let state = 0x9e3779b9
  for (const n of of) {
    state = imul(state ^ n, 0x85ebca6b)
    state ^= state >>> 15
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let x = imul(state ^ (state >>> 15), state | 1)
    x ^= x + imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32
  }
}

const light = 0.72,
  swing = sqrt(1 - light * light)
/** How much of a movement is done so many seconds after it began. A muscle
 * pulls at once, is nearly there after `takes` seconds, and the weight it
 * moves goes a hair too far before it rests. */
export function flung(since: number, takes: number) {
  if (since <= 0) return 0
  const x = (3 * since) / takes
  return x > 11 ? 1 : 1 - exp(-light * x) * (cos(swing * x) + (light / swing) * sin(swing * x))
}
/** The same for something that is let down and does not swing. */
export function eased(since: number, takes: number) {
  if (since <= 0) return 0
  const x = (4.7 * since) / takes
  return x > 13 ? 1 : 1 - (1 + x) * exp(-x)
}
/** Seconds that a turn through so many radians takes. A small one is not much quicker. */
export const turning = (by: number) => 0.23 + 0.22 * abs(by)

/** Somebody's time, cut into stretches. What happens in each is made up when
 * it is first asked for, so any moment can be looked at in any order. */
export class Stretches<T> {
  /** The last sixteen in a row, each at its own place. */
  private readonly numbers: number[] = Array(16).fill(NaN)
  private readonly kept: T[] = []
  /** `begins` shifts all of them, or else every deer would start something new at 0. */
  constructor(
    readonly long: number,
    private readonly make: (n: number, from: number) => T,
    private readonly begins = 0,
  ) {}
  at(n: number) {
    const place = n & 15
    if (this.numbers[place] !== n) {
      this.kept[place] = this.make(n, n * this.long - this.begins)
      this.numbers[place] = n
    }
    return this.kept[place]!
  }
  number(time: number) {
    return floor((time + this.begins) / this.long)
  }
}

const begins = (who: number, what: number, long: number) => dice(who, what)() * long

/** Something that rests in one place after another: once in every stretch, at
 * a moment of its own, it goes on to the next. */
export class Restless {
  private readonly moves: Stretches<{ at: number; to: readonly number[]; takes: number }>
  /** `heavy` tells how much longer it takes for each radian of its first number. */
  constructor(
    who: number,
    what: number,
    long: number,
    next: (dice: Dice) => { to: readonly number[]; takes: number },
    private readonly heavy = 0,
  ) {
    this.moves = new Stretches(
      long,
      (n, from) => {
        const own = dice(who, what, n),
          at = from + (0.1 + 0.75 * own()) * long
        return { at, ...next(own) }
      },
      begins(who, what, long),
    )
  }
  at(time: number) {
    const { moves, heavy } = this,
      n = moves.number(time),
      before = moves.at(n - 2),
      last = moves.at(n - 1),
      now = moves.at(n)
    const far = (a: typeof now, b: typeof now) => 1 + heavy * Math.abs(b.to[0]! - a.to[0]!)
    const first = flung(time - last.at, last.takes * far(before, last)),
      then = flung(time - now.at, now.takes * far(last, now)),
      own: number[] = []
    for (const [i, from] of before.to.entries())
      own.push(from + (last.to[i]! - from) * first + (now.to[i]! - last.to[i]!) * then)
    return own
  }
}

/** A moment when the head goes that way. */
interface Aim {
  at: number
  yaw: number
  takes: number
}
/** One time that a deer looks up. */
export interface Look {
  from: number
  to: number
  /** How watchful it has to be for that, from 0 to 1. */
  need: number
  /** How far the head comes up, and how much this matters. */
  lift: number
  alert: number
  /** Seconds that the head takes up and down again. */
  up: number
  down: number
  aims: readonly Aim[]
  /** It makes as if to go on eating, and is up again at once. */
  feint?: { from: number; to: number }
}

/** The head comes up and turns from one thing to the next. Between those it is perfectly still. */
function lookUp(
  own: Dice,
  from: number,
  lasts: number,
  lift: number,
  alert: number,
  haste: number,
  need: number,
): Look {
  const aims: Aim[] = [],
    to = from + lasts
  let side = own() < 0.5 ? -1 : 1,
    yaw = 0
  for (let at = from; at < to - 0.5; at += 0.8 + 2.1 * own() ** 1.5) {
    // At first it mostly comes up, and it turns from there.
    const next = side * (0.12 + (aims.length ? 1.05 : 0.5) * own() ** 1.4)
    aims.push({ at, yaw: next, takes: haste * turning(next - yaw) })
    yaw = next
    if (own() < 0.45) side = -side
  }
  const turn = from + 0.55 * lasts
  return {
    from,
    to,
    need,
    lift,
    alert,
    aims,
    up: haste * (0.38 + 0.12 * own()),
    down: haste * (0.55 + 0.35 * own()),
    ...(lasts > 3 && own() < 0.45 ? { feint: { from: turn, to: turn + 0.45 + 0.3 * own() } } : {}),
  }
}
/** Which way a look goes at a moment. */
export function aimOf({ aims }: Look, time: number) {
  let yaw = aims[0]!.yaw
  for (let i = 1; i < aims.length; i++) {
    const { at, yaw: to, takes } = aims[i]!
    if (time > at) yaw += (to - aims[i - 1]!.yaw) * flung(time - at, takes)
  }
  return yaw
}
/** How much of a look there is at a moment. */
export const shareOf = ({ from, to, up, down }: Look, time: number) =>
  flung(time - from, up) * (1 - eased(time - to, down))
/** How far the head has gone down again for a feint. */
export const feintOf = ({ feint }: Look, time: number) =>
  feint ? eased(time - feint.from, 0.4) - flung(time - feint.to, 0.3) : 0

/** Something in the woods that every deer hears. */
export interface Sound {
  at: number
  x: number
  z: number
  need: number
  loud: number
  lasts: number
}
export const sounds = new Stretches<Sound>(19, (n, from) => {
  const own = dice(4711, n),
    way = 2 * PI * own(),
    far = 9 + 9 * own()
  return {
    at: from + 14 * own(),
    x: far * sin(way),
    z: 3 + far * cos(way),
    need: own(),
    loud: own(),
    lasts: 1.7 + 2.9 * own(),
  }
})

/** Something short that a deer does now and then. */
export interface Act {
  from: number
  to: number
  need: number
  side: 1 | -1
  kind: number
  pace: number
}
const acts = (
  who: number,
  what: number,
  long: number,
  shortest: number,
  longest: number,
  shift = begins(who, what, long),
) =>
  new Stretches<Act>(
    long,
    (n, start) => {
      const own = dice(who, what, n),
        from = start + (0.05 + 0.4 * own()) * long
      return {
        from,
        to: from + shortest + (longest - shortest) * own(),
        need: own(),
        side: own() < 0.5 ? -1 : 1,
        kind: own(),
        pace: own(),
      }
    },
    shift,
  )

/** A step or two on the spot: which feet are set down anew, and where the body goes. */
export interface Shuffle {
  at: number
  /** When each foot lifts after that, or nothing for one that stays. Left fore, right fore, left hind, right hind. */
  lifts: readonly (number | undefined)[]
  /** Ahead, to the left and turned to the left, from 0 to 1 of the room there is. */
  ahead: number
  left: number
  turned: number
  /** How far each foot is set ahead of where it would stand square, in heights at the withers. */
  splay: readonly number[]
}

/** The habits of one deer. They depend on nothing but who it is. */
export interface Mind {
  /** Less than 1 for a fawn, whose head is up in no time, and more for a stag. */
  haste: number
  looks: Stretches<Look>
  watches: (n: number) => number
  watch: Stretches<Look>
  hears: (n: number) => { late: number; joins: boolean; lasts: number }
  gaze: Restless
  bearing: Restless
  patch: Restless
  ears: readonly [Restless, Restless]
  steps: Stretches<Shuffle>
  dips: Stretches<Act>
  sips: Stretches<Act>
  licks: Stretches<Act>
  shakes: Stretches<Act>
  flicks: readonly [Stretches<Act>, Stretches<Act>]
  tail: Stretches<Act>
  naps: Stretches<Act>
  rests: Stretches<Act>
  blinks: Stretches<Act>
}
/** Seconds between two looks up, and from one step on the spot to the next. */
const paces: Record<DeerStance, readonly [look: number, step: number]> = {
  Standing: [9, 9],
  Grazing: [8.5, 4.8],
  Drinking: [7.5, 12],
  'Lying down': [11, 60],
  Walking: [9, 60],
}

function makeMind(seed: number, stance: DeerStance, role: DeerRole): Mind {
  const who = Math.round(seed * 1e6),
    self = dice(who, 0),
    haste = { male: 1.12, female: 1, fawn: 0.8 }[role],
    [often, stepping] = paces[stance]
  const eats = stance === 'Grazing' || stance === 'Drinking',
    slow = haste * (0.9 + 0.25 * self())
  const steps = new Stretches<Shuffle>(
    stepping * slow,
    (n, from) => {
      const own = dice(who, 9, n),
        turn = ((n % 4) + 4) % 4,
        all = own() < (stance === 'Grazing' ? 0.12 : 0.3),
        rhythm = 0.3 + 0.12 * own()
      // Forefeet take turns, and as a rule the hind foot of the other side comes after. Now and then it gathers all four under it.
      const comes = turn < 2 || own() < 0.4,
        lifts = [turn % 2 === 0, turn % 2 === 1, comes && turn % 2 === 1, comes && turn % 2 === 0].map(
          (goes, i) =>
            all ? rhythm * [1, 3, 0, 2][i]! : goes ? (i < 2 ? 0 : 0.75 + 0.5 * own()) : undefined,
        )
      const leads = turn % 2 === 0 ? 1 : -1,
        wide = stance === 'Grazing' ? 0.07 + 0.08 * own() : 0.015 + 0.06 * own()
      return {
        at: from + (0.08 + 0.34 * own()) * stepping * slow,
        lifts,
        ahead: 2 * own() - 1,
        left: 2 * own() - 1,
        turned: 2 * own() - 1,
        splay: [leads * wide, -0.7 * leads * wide, 0.055 * (own() - 0.5), 0.055 * (own() - 0.5)],
      }
    },
    begins(who, 9, stepping * slow),
  )
  const ear = (side: number) =>
    new Restless(who, 20 + side, 2.6 * haste, own => {
      // To the front, to the side or behind: an ear goes its own way.
      const way = own()
      return {
        to: [
          way < 0.4 ? 0.2 * own() : way < 0.7 ? 0.25 + 0.2 * own() : -0.2 - 0.3 * own(),
          way < 0.4 ? 0.05 : 0.1 + 0.5 * own(),
        ],
        takes: 0.15 + 0.15 * own(),
      }
    })
  return {
    haste,
    steps,
    looks: new Stretches(
      often * slow,
      (n, start) => {
        const own = dice(who, 1, n),
          kind = own(),
          from = start + (0.08 + 0.36 * own()) * often * slow,
          need = own()
        // A glance with the mouth still full, a good look, or a long one with a feint.
        return kind < 0.4
          ? lookUp(own, from, 0.8 + 0.9 * own(), eats ? 0.5 + 0.25 * own() : 1, 0.25, haste, need)
          : kind < 0.75
            ? lookUp(own, from, 1.8 + 2.4 * own(), 1, 0.75, haste, need)
            : lookUp(own, from, 3.4 + 2.3 * own(), 1, 1, haste, need)
      },
      begins(who, 1, often * slow),
    ),
    watches: n => dice(who, 2, n)(),
    watch: new Stretches(24, (n, from) => {
      const own = dice(who, 3, n)
      return lookUp(own, from + 1 + 4 * own(), 9 + 8 * own(), 1, 0.5, 1.1 * haste, 0)
    }),
    hears: n => {
      const own = dice(who, 4, n)
      return { late: 0.5 * own() ** 1.5, joins: own() < 0.85, lasts: 0.6 + 0.8 * own() }
    },
    gaze: new Restless(
      who,
      5,
      3.8 * slow,
      own => {
        const yaw = (own() < 0.5 ? -1 : 1) * 1.15 * own() ** 1.1
        return { to: [yaw, 0.16 * (own() - 0.6), 0.1 * (own() - 0.5)], takes: haste * (0.3 + 0.3 * own()) }
      },
      0.4,
    ),
    bearing: new Restless(who, 6, 15, own => ({ to: [own() ** 1.6], takes: 1.1 + own() })),
    patch: new Restless(who, 7, 2.3 * haste, own => ({
      to: [2 * own() - 1, 2 * own() - 1, 2 * own() - 1],
      takes: 0.45 + 0.5 * own(),
    })),
    ears: [ear(0), ear(1)],
    dips: acts(who, 8, 17 * slow, 1.6, 6.5),
    // Start a drink in the water. The first pause comes a few swallows later.
    sips: acts(who, 10, 5.4 * slow, 0.38, 0.92, -1.25 * slow),
    licks: acts(who, 11, 83 * slow, 1.5, 2.9),
    shakes: acts(who, 12, 27 * slow, 0.55, 0.9),
    flicks: [acts(who, 13, 3.1 * haste, 0.16, 0.55), acts(who, 14, 3.7 * haste, 0.16, 0.55)],
    tail: acts(who, 15, 4.3 * haste, 0.35, 1.7),
    naps: acts(who, 16, 41, 7, 15),
    rests: acts(who, 17, 26 * slow, 9, 15),
    blinks: acts(who, 18, 3.4, 0.13, 0.2),
  }
}

const minds = new Map<string, Mind>(),
  known = new WeakMap<object, Mind>()
export function mindOf(deer: Pick<Deer, 'seed' | 'stance' | 'animal'>) {
  let mind = known.get(deer)
  if (mind) return mind
  // Somebody who drags a deer makes a new one with every picture, and it keeps its mind.
  const {
      seed,
      stance,
      animal: { role },
    } = deer,
    key = `${seed} ${stance} ${role}`
  mind = minds.get(key) ?? makeMind(seed, stance, role)
  minds.set(key, mind)
  known.set(deer, mind)
  return mind
}

/** Adds up what the act of this stretch has to say, and the one before while it goes on or ends. */
export function during(of: Stretches<Act>, time: number, tell: (act: Act, since: number) => number) {
  const n = of.number(time),
    last = of.at(n - 1),
    now = of.at(n)
  // Nothing takes more than four seconds to come to rest.
  return (
    (time < last.to + 4 ? tell(last, time - last.from) : 0) +
    (time > now.from && time < now.to + 4 ? tell(now, time - now.from) : 0)
  )
}
