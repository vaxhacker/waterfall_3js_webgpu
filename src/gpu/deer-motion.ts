import type { DeerStance } from '../sim/placed-deer'
import { poolStage } from '../sim/ripples'
import type { Settings } from '../sim/settings'
import { strideOf, walk, type Path } from './deer-gait'
import { neckTo, type DeerPose } from './deer-pose'
import { rigOf } from './deer-rig'
import type { Deer } from './deer-sites'

const { PI, cos, floor, max, min, sin } = Math
const smooth = (lo: number, hi: number, x: number) => {
  const t = min(1, max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
/** 0 to 1, always the same for the same numbers. */
const chance = (...of: readonly number[]) => {
  const x = sin(of.reduce((sum, n, i) => sum + n * [127.1, 311.7, 74.7][i % 3]!, 17.3)) * 43758.5453
  return x - floor(x)
}

/** Neck and head of each stance: neck up, nose up, and how far the trunk sinks
 * and tips, at the measures of the grown doe. Whoever eats or drinks lowers
 * the neck until the mouth is there. */
const stances: Record<DeerStance, { neck?: number; nose: number; rise: number; pitch: number }> = {
  Standing: { neck: -.3, nose: -.42, rise: 0, pitch: 0 },
  Grazing: { nose: -1.2, rise: -.045, pitch: -.07 },
  Drinking: { nose: -.92, rise: -.075, pitch: -.12 },
  'Lying down': { neck: .02, nose: -.34, rise: -.46, pitch: .03 },
  Walking: { neck: -.18, nose: -.45, rise: 0, pitch: 0 },
}
/** A longer neck for the mouth to reach the ground. */
const stretch = 1.1

/** Seconds a deer takes to come into its pace, and to stop again. */
const easing = 1
/** Which way a deer is on and how far, and how much it walks, from 0 to 1. */
interface Progress { path: Path; gone: number; walks: number }
/** It walks out, stands a while, comes home and stands again. */
function progress({ route, seed, ...deer }: Deer, time: number, stride: number): Progress {
  const here: Path = { length: 0, at: () => ({ x: deer.x, z: deer.z, heading: deer.heading }) }
  if (!route.length) return { path: here, gone: 0, walks: 0 }
  const pause = 5 + 4 * seed, pace = .92 * stride, walks = route.map((path) => path.length / pace + easing)
  let t = (time + 60 * seed) % walks.reduce((sum, lasts) => sum + lasts + pause, 0)
  for (const [i, path] of route.entries()) {
    const lasts = walks[i]!
    if (t < pause + lasts) {
      const from = max(0, t - pause), ramp = (t: number) => t < easing ? t * t / (2 * easing) : t - easing / 2
      return { path, gone: 2 * from < lasts ? pace * ramp(from) : path.length - pace * ramp(lasts - from), walks: smooth(0, easing, min(from, lasts - from)) }
    }
    t -= pause + lasts
  }
  return { path: here, gone: 0, walks: 0 }
}

/** Held still, a walking deer stands in the middle of a step on its own spot. */
function midStep(deer: Deer, stride: number): Progress {
  const { x, z, heading, route } = deer, gone = route.length ? 2.09 * stride : 0, sin = Math.sin(heading), cos = Math.cos(heading)
  return { path: { length: 2 * gone, at: (d) => ({ x: x + (d - gone) * sin, z: z + (d - gone) * cos, heading }) }, gone, walks: route.length ? 1 : 0 }
}

/** How watchful a deer is just now, from 0 to 1, and where it looks. Every
 * nine seconds or so it may lift its head. Raising Watchfulness only adds
 * such moments, and each deer has its own. */
function watching(seed: number, time: number, often: number) {
  const every = 7.5 + 4 * chance(seed, 1), at = time / every + 40 * seed, n = floor(at), t = (at - n) * every
  const wakes = smooth(-.08, .08, 1.08 * often - chance(seed, n, 2) * .98 - .02), stays = 3 + 3 * chance(seed, n, 3)
  const up = wakes * smooth(0, .55, t) * (1 - smooth(stays, stays + 1.3, t))
  // The head turns in one quick go, and once more while it listens.
  const first = 1.5 * chance(seed, n, 4) - .75, then = 1.5 * chance(seed, n, 5) - .75
  return { up, left: up * (first + (then - first) * smooth(.45 * stays, .45 * stays + .35, t)) }
}
/** A short flick now and then, 0 to 1. */
const flick = (seed: number, time: number, every: number, lasts: number) => {
  const at = time / every + 70 * seed, n = floor(at), t = (at - n - .7 * chance(seed, n, 6)) * every
  return t > 0 && t < lasts ? sin(PI * t / lasts) : 0
}

/** What a deer does at a moment. It depends on its arguments alone, so that
 * pause, reverse, photos and tours agree. At Movement 0 it holds still. */
export function deerMotion(deer: Deer, s: Settings, now: number): DeerPose {
  const { seed, stance, size } = deer, busy = s.deerMovement, base = stances[stance], stride = strideOf(deer), rig = rigOf(deer.animal), tall = rig.at.bladeL[1] / .865, time = busy > 0 ? now : 0
  const { path, gone, walks } = busy > 0 ? progress(deer, time, stride) : midStep(deer, stride)
  const { nod, ...body } = walk(deer, path, gone)
  const watch = watching(seed, time, s.deerAlert), alert = watch.up * min(1, 2 * busy) * (1 - .6 * walks), left = watch.left * min(1, 2 * busy) * (1 - .6 * walks)
  const wave = (rate: number, shift: number) => sin(rate * time + shift * seed), breath = (.5 - .5 * cos(time * (1.9 + .5 * seed) + 9 * seed)) * min(1, 3 * busy)
  const down = 1 - alert * (stance === 'Drinking' ? .75 : .92), chews = stance === 'Drinking' || stance === 'Walking' ? 0 : 1
  // Bites come in short rows, and the head moves a little with each.
  const row = smooth(-.2, .5, wave(.9, 50)), bite = chews * busy * (1 - alert) * row * (.5 - .5 * cos(7.3 * time + 20 * seed))
  const ear = (side: number) => {
    const twitch = busy * flick(seed + .31 * side, time, 5.5, .28), roams = busy * .35 * wave(.7, 30 + 9 * side) * (1 - alert)
    // Antlers stand right behind a male's ears and leave them little room.
    return [alert * .35 + roams + .7 * twitch, (deer.animal.role === 'male' ? .4 : 1) * (.28 * (1 - alert) * (eats ? 1 : .4) + .25 * twitch)] as const
  }
  // The mouth goes to the grass, or to the face of the water, wherever the ground lies ahead of the hooves.
  const rise = tall * base.rise, reach = .78 * size * tall, pitch = body.pitch + base.pitch, eats = base.neck === undefined
  const grass = eats ? deer.ground(body.x + reach * sin(body.heading), body.z + reach * cos(body.heading)) : 0
  const neck = base.neck ?? neckTo(rig, (max(grass + .02 * size, poolStage(s, now) - .004) - body.y) / size, { rise: rise + body.rise, pitch, nose: base.nose, stretch })
  const wander = busy * (1 - alert) * .12 * wave(.23, 60)
  return {
    ...body, rise: body.rise + rise + .003 * breath, pitch,
    // Standing, the weight goes slowly from side to side.
    roll: body.roll + (1 - walks) * busy * .025 * wave(.31, 30) * wave(.13, 11),
    neck: [neck * down + .2 * alert + nod + .03 * bite - (eats ? 0 : .06 * seed), .55 * left + wander + .2 * (seed - .5) * (1 - alert), 1 + (stretch - 1) * (eats ? down : 0)],
    head: [base.nose * down - .22 * alert * down - .16 * alert - .4 * nod - .03 * bite, left + 1.6 * wander + .3 * (seed - .5) * (1 - alert), 0],
    jaw: .09 * bite, ears: [ear(0), ear(1)], gaze: [0, .25 * left], blink: busy * flick(seed + .77, time, 4.2, .22),
    tail: [.12 * alert, busy * (.05 * wave(1.1, 20) + .5 * flick(seed + .13, time, 6.5, .9) * sin(9 * time))], breath, folded: stance === 'Lying down',
  }
}
