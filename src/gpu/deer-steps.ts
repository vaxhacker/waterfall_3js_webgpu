import type { DeerStance } from '@waterfallsim/studio/scene/placed-deer'
import { holdAt, settleOver, squareOf, standingRise } from '@waterfallsim/studio/graphics/deer-footing'
import {
  slopeUnder,
  strideOf,
  swinging,
  walk,
  type Path,
  type Stand,
} from '@waterfallsim/studio/graphics/deer-gait'
import {
  clamp,
  dice,
  smooth,
  Stretches,
  type Mind,
  type Shuffle,
} from '@waterfallsim/studio/graphics/deer-mind'
import type { DeerPose, Foot } from '@waterfallsim/studio/graphics/deer-pose'
import { rigOf } from '@waterfallsim/studio/graphics/deer-rig'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'

const { abs, cos, hypot, max, min, sin } = Math

/** How far a deer goes from its spot, in heights at the withers and radians.
 * It keeps clear of whatever stands around it, which has more room than this. */
const yards: Record<DeerStance, readonly [ahead: number, left: number, turned: number]> = {
  Standing: [0.045, 0.03, 0.1],
  Grazing: [0.065, 0.035, 0.13],
  Drinking: [0.012, 0.015, 0.03],
  'Lying down': [0, 0, 0],
  Walking: [0, 0, 0],
}

/** Where the four hooves are when it stands on its spot as it was put there. */
const homes = new WeakMap<Deer, ReturnType<typeof holdAt>[]>()
function homeOf(deer: Deer, square: ReturnType<typeof squareOf>, tall: number) {
  let own = homes.get(deer)
  if (!own) {
    const { ground, x, z, heading } = deer,
      s = sin(heading),
      c = cos(heading)
    own = square.map(([side, fore]) => holdAt(ground, x + fore * s + side * c, z + fore * c - side * s, tall))
    homes.set(deer, own)
  }
  return own
}

/** Steps on the spot. Each hoof stays on its print until its own next step,
 * and the body follows the hooves: it leans over the others before one leaves
 * the ground, and comes after it when it is down. */
export function shuffle(deer: Deer, { steps, haste }: Mind, time: number, live: number): Stand {
  const { ground, size, placed = size, stance } = deer,
    withers = rigOf(deer.animal).at.bladeL[1],
    tall = placed * withers,
    square = squareOf({ ...deer, size: placed })
  const [ahead, left, turned] = yards[stance],
    home = homeOf(deer, square, tall),
    n = steps.number(time)
  /** Where a hoof stands after a step, and what the body has of it. Beside a hole or an edge it keeps to its first place. */
  const print = (i: number, step: Shuffle | undefined) => {
    const [side, fore] = square[i]!,
      own = home[i]!
    if (step) {
      const by = {
          ahead: live * ahead * tall * step.ahead,
          left: live * left * tall * step.left,
          turned: live * turned * step.turned,
        },
        way = deer.heading + by.turned
      const f = fore + by.ahead + live * tall * step.splay[i]!,
        s = side + by.left,
        { x, y, z, firm } = holdAt(
          ground,
          deer.x + f * sin(way) + s * cos(way),
          deer.z + f * cos(way) - s * sin(way),
          tall,
        )
      if (firm && abs(y - own.y) < 0.1 * tall) return { x, y, z, ...by }
    }
    return { x: own.x, y: own.y, z: own.z, ahead: 0, left: 0, turned: 0 }
  }
  const body = { ahead: 0, left: 0, turned: 0 },
    sway: [number, number] = [0, 0],
    heights: number[] = [],
    slope = slopeUnder(ground, deer.heading)
  let hips = 0,
    shoulders = 0
  const feet = square.map((_, i): Foot => {
    // The last step of this hoof, and the one before if that still matters.
    let last: Shuffle | undefined,
      before: Shuffle | undefined,
      since = 9
    for (let k = n; k > n - 10 && (!last || (since < 1.4 * haste && !before)); k--) {
      const step = steps.at(k),
        lifts = step.lifts[i],
        ago = time - step.at - haste * (lifts ?? 0)
      if (lifts === undefined || ago < -0.35) continue
      if (last) before = step
      else {
        last = step
        since = ago
      }
    }
    const to = print(i, last),
      from = since < 1.4 * haste ? print(i, before) : to,
      hind = i > 1,
      sign = i % 2 ? -1 : 1
    const lasts = haste * (0.3 + (0.8 * hypot(to.x - from.x, to.z - from.z)) / tall),
      share = smooth(-0.28, lasts + 0.3, since)
    for (const key of ['ahead', 'left', 'turned'] as const)
      body[key] += (from[key] + share * (to[key] - from[key])) / 4
    heights.push(from.y + share * (to.y - from.y))
    const free = live * smooth(-0.32, -0.02, since) * (1 - smooth(lasts - 0.08, lasts + 0.3, since))
    sway[0] -= 0.022 * withers * sign * free
    sway[1] += (hind ? 0.012 : -0.014) * withers * free
    if (hind) hips -= 0.05 * sign * free
    else shoulders -= 0.045 * sign * free
    const toe = 0.35 * 0.7 * live,
      load = 0.5 - 0.3 * free
    if (since > 0 && since < lasts)
      return swinging(
        from,
        to,
        since / lasts,
        hind,
        0.7 * live,
        strideOf(deer) * (hind ? 0.06 : 0.085),
        slope,
        toe,
        load,
      )
    const { x, y, z } = since > 0 ? to : from
    return { x, y, z, tip: slope({ x, z }) + (since > 0 ? 0 : toe * smooth(-0.14, 0, since)), fold: 0, load }
  }) as unknown as DeerPose['feet']
  const sine = sin(deer.heading),
    cosine = cos(deer.heading),
    x = deer.x + body.ahead * sine + body.left * cosine,
    z = deer.z + body.ahead * cosine - body.left * sine
  const { y, pitch, roll } = settleOver(heights, tall)
  // An LFO makes it larger and smaller around the middle of its body.
  const grown = size / placed
  if (grown !== 1)
    for (const foot of feet) {
      const up = foot.y - ground(foot.x, foot.z)
      foot.x = x + grown * (foot.x - x)
      foot.z = z + grown * (foot.z - z)
      foot.y = ground(foot.x, foot.z) + grown * up
    }
  return {
    x,
    y,
    z,
    heading: deer.heading + body.turned,
    feet,
    pitch,
    roll,
    rise: standingRise(withers),
    bend: 0,
    sway,
    hips,
    shoulders,
    nod: 0,
  }
}
/** A part of a way that a deer goes without a stop. */
interface Run {
  path: Path
  from: number
  to: number
  at: number
  until: number
  pace: number
  starts: number
  stops: number
}
/** Out and home once, and how long it eats in between. */
interface Round {
  runs: readonly Run[]
  meals: readonly { from: number; to: number; need: number }[]
}
/** Metres that a run has come after some seconds. It gathers speed and loses it again without a jerk. */
function gone({ from, to, pace, starts, stops, at, until }: Run, time: number) {
  const ramp = (t: number, lasts: number) => {
    const q = clamp(t / lasts)
    return pace * (lasts * (q ** 3 - q ** 4 / 2) + max(0, t - lasts))
  }
  const since = time - at,
    left = until - time
  return since <= 0
    ? from
    : left <= 0
      ? to
      : left > stops
        ? from + ramp(since, starts)
        : to - ramp(left, stops)
}
const speedOf = ({ at, until, starts, stops }: Run, time: number) =>
  smooth(0, 1, min((time - at) / starts, (until - time) / stops))

const rounds = new WeakMap<Deer['route'], Map<number, Stretches<Round>>>()
/** The rounds of a walking deer. All take equally long, but no two are alike:
 * how fast it goes, where it stops to listen, with a foot in the air as often
 * as not, and how it shares out its rests. */
function roundsOf(deer: Deer) {
  const { route, seed } = deer,
    known = rounds.get(route) ?? new Map<number, Stretches<Round>>()
  let own = known.get(seed)
  if (own) return own
  const stride = strideOf(deer),
    who = Math.round(seed * 1e6),
    length = route.reduce((sum, path) => sum + path.length, 0)
  const long = length / (0.78 * stride) + 8 + 7 * route.length + 6 * seed
  own = new Stretches(
    long,
    (n, start) => {
      const own = dice(who, 30, n),
        runs: Run[] = [],
        meals: { from: number; to: number; need: number }[] = []
      const plan = route.map(path => {
        const stops: number[] = []
        if (path.length > 1.9 * stride && own() < 0.8) {
          const raised = own() < 0.65,
            tries = Array.from({ length: 7 }, () => stride * 0.8 + (path.length - 1.6 * stride) * own())
          stops.push(
            tries.find(
              metres => walk(deer, path, metres).feet.some(({ fold }, i) => i < 2 && fold > 0.7) === raised,
            ) ?? tries[0]!,
          )
        }
        const ends = [0, ...stops, path.length]
        return ends.slice(1).map((to, i) => {
          const from = ends[i]!,
            starts = 0.7 + 0.5 * own(),
            halts = i < stops.length ? 0.38 : 0.75,
            pace = min(stride * (0.8 + 0.32 * own()), (2 * (to - from)) / (starts + halts))
          return {
            path,
            from,
            to,
            pace,
            starts,
            stops: halts,
            lasts: (to - from) / pace + (starts + halts) / 2,
            waits: i < stops.length ? 1.1 + 2.6 * own() : 0,
          }
        })
      })
      const busy = plan.flat().reduce((sum, { lasts, waits }) => sum + lasts + waits, 0),
        shares = [...plan, 0].map(() => 0.6 + 0.8 * own()),
        all = shares.reduce((sum, share) => sum + share, 0)
      let time = start
      /** It stands for a while, and eats if that is long enough. */
      const rest = (share: number) => {
        const lasts = ((long - busy) * share) / all,
          from = time + 1 + 0.8 * own(),
          to = time + lasts - 2.4 - 0.8 * own()
        if (to - from > 2.4) meals.push({ from, to, need: own() })
        time += lasts
      }
      for (const [i, legs] of plan.entries()) {
        rest(shares[i]!)
        for (const { lasts, waits, ...run } of legs) {
          runs.push({ ...run, at: time, until: time + lasts })
          time += lasts + waits
        }
      }
      rest(shares[plan.length]!)
      return { runs, meals }
    },
    dice(who, 30)() * long,
  )
  rounds.set(route, known.set(seed, own))
  return own
}

/** Which way a deer is on and how far, how fast it goes from 0 to 1 now and
 * in a moment, and whether it eats meanwhile. */
export interface Progress {
  path: Path
  gone: number
  speed: number
  soon: number
  /** From 0 to 1: it has stopped on its way and listens. */
  listens: number
  /** From 0 to 1: it is at one end of its way, and not about to leave. */
  stays: number
  meal: { from: number; to: number; need: number } | undefined
}
export function progress(deer: Deer, now: number): Progress {
  const { route, x, z, heading } = deer,
    here: Path = { length: 0, at: () => ({ x, z, heading }) }
  if (!route.length) return { path: here, gone: 0, speed: 0, soon: 0, listens: 0, stays: 1, meal: undefined }
  const own = roundsOf(deer),
    n = own.number(now),
    { runs, meals } = own.at(n)
  const speed = (time: number) => max(...runs.map(run => speedOf(run, time)))
  let run: Run | undefined, next: Run | undefined
  for (const one of runs) {
    if (now >= one.at) run = one
    else next ??= one
  }
  // Between two runs of one way it has heard something.
  const listens =
    run && next && run.path === next.path && now > run.until
      ? smooth(0, 0.25, now - run.until) * smooth(0, 0.5, next.at - now)
      : 0
  return {
    path: run?.path ?? runs[0]!.path,
    gone: run ? gone(run, now) : 0,
    speed: speed(now),
    soon: speed(now + 0.24),
    listens,
    stays:
      run && next?.path === run.path
        ? 0
        : smooth(0, 1, min(now - (run?.until ?? -9), (next?.at ?? Infinity) - now - 0.2)),
    meal: meals.find(({ from, to }) => now > from - 2 && now < to + 2),
  }
}
/** Held still, a walking deer stands in the middle of a step on its own spot. */
export function midStep(deer: Deer): Progress {
  const { x, z, heading, route } = deer,
    far = route.length ? 2.09 * strideOf(deer) : 0,
    s = sin(heading),
    c = cos(heading),
    speed = route.length ? 1 : 0
  return {
    path: { length: 2 * far, at: d => ({ x: x + (d - far) * s, z: z + (d - far) * c, heading }) },
    gone: far,
    speed,
    soon: speed,
    listens: 0,
    stays: 0,
    meal: undefined,
  }
}
