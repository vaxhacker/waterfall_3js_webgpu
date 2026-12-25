import { holdAt, settleOver, squareOf, type Hold } from './deer-footing'
import type { DeerPose, Foot } from './deer-pose'
import { rigOf } from './deer-rig'
import type { Deer } from './deer-sites'

/** A way over the ground. It starts and ends with all four feet square. */
export interface Path { length: number; at: (distance: number) => { x: number; z: number; heading: number } }

/** Left fore, right fore, left hind, right hind: how far into the walk, in
 * strides, each hoof is in the middle of its first swing. A hind hoof goes
 * first, the fore hoof of its side follows. */
const firsts = [.3, .8, .05, .55]
/** The share of a stride that a hoof is in the air. */
const flight = .37
const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

/** Metres from one step of a hoof to its next. It stays the same while an LFO
 * changes the size, or else a deer would jump along its way. */
export const strideOf = ({ animal, size, placed = size }: Deer) => 1.04 * placed * rigOf(animal).at.bladeL[1]

/** How much shorter the very first and the very last stride are. */
const short = .42
/** A walk of so many metres. Strides grow over the first of them and shrink
 * again over the last. They come out so that the last hoof stands square just
 * as the body stops. */
function measure(length: number, stride: number) {
  const strides = .1 + .25 * Math.max(6, Math.round((length / stride + short - .1) * 4))
  const held = (n: number) => { const t = clamp(n); return short * (t - t ** 3 + t ** 4 / 2) }
  const reached = (n: number) => n - held(n) - held(1) + held(strides - n), long = length / reached(strides)
  return {
    strides,
    /** Metres that the body has come after so many strides. */
    metres: (n: number) => long * reached(n),
    /** And the strides for so many metres. */
    count: (metres: number) => {
      let low = 0, high = strides
      for (let i = 0; i < 26; i++) { const n = (low + high) / 2; if (long * reached(n) < metres) low = n; else high = n }
      return high
    },
  }
}

/** Where one hoof is after `gone` strides of a walk. It depends on that
 * alone, so on the ground it never slides. Between two prints it swings past
 * the body. The first step from square and the last one back to it are longer
 * and take as much longer, so no hoof ever hurries. */
function step(first: number, gone: number, strides: number) {
  const last = Math.floor(strides - .05 - first + 1e-6), n = clamp(Math.round(gone - first), 0, last)
  const print = (k: number) => k < 0 ? 0 : k >= last ? strides : first + k + .5
  const swing = (k: number) => {
    const wide = flight * Math.max(1, print(k) - print(k - 1)), more = wide - flight, before = k ? 0 : k < last ? more : more / 2
    const lifts = first + k - flight / 2 - before
    return { lifts: Math.max(0, lifts), lands: Math.min(strides, lifts + wide) }
  }
  const { lifts, lands } = swing(n), from = print(n - 1), to = print(n)
  // The trunk goes over from one print to the next in most of a stride.
  const early = Math.max(0, first + n - .36), bears = { from, to, share: smooth(clamp((gone - early) / (Math.min(strides, first + n + .36) - early))) }
  if (gone > lifts && gone < lands) return { bears, along: from, to, swing: (gone - lifts) / (lands - lifts), stance: 1, reach: clamp((to - from) / .6) }
  // How far through its time on the ground it is, from 0 to 1.
  const begins = gone >= lands ? lands : n ? swing(n - 1).lands : lifts - 1 + flight, ends = gone < lands ? lifts : n < last ? swing(n + 1).lifts : lands + 1 - flight
  return { bears, along: gone >= lands ? to : from, swing: 0, stance: clamp((gone - begins) / (ends - begins)), reach: 0 }
}

/** The toe goes up with rising ground. */
export function slopeUnder(ground: Deer['ground'], heading: number) {
  const sin = .06 * Math.sin(heading), cos = .06 * Math.cos(heading)
  return ({ x, z }: Pick<Hold, 'x' | 'z'>) => -.8 * Math.atan((ground(x + sin, z + cos) - ground(x - sin, z - cos)) / .12)
}
type Place = Pick<Hold, 'x' | 'y' | 'z'>
/** A hoof on its way from one print to the next. `reach` is 1 for a whole
 * step, and `high` how far it is lifted then. */
export function swinging(from: Place, to: Place, swing: number, hind: boolean, reach: number, high: number, slope: (at: Place) => number): Foot {
  const t = swing - Math.sin(2 * Math.PI * swing) / (2 * Math.PI), arc = Math.sin(Math.PI * swing) ** 1.2 * reach
  return {
    x: from.x + t * (to.x - from.x), z: from.z + t * (to.z - from.z),
    y: from.y + t * (to.y - from.y) + high * arc + .5 * Math.abs(to.y - from.y) * arc,
    // The toe leaves last, trails through the swing and is level again before it lands.
    tip: (1 - t) * slope(from) + t * slope(to) + reach * (.35 * (1 - smooth(clamp(swing / .2))) + (hind ? .7 : 1.05) * Math.sin(Math.PI * clamp(swing / .85)) ** 1.5),
    fold: reach * (hind ? .25 : 1) * Math.sin(Math.PI * clamp(swing / .9)) ** 1.4, load: .15,
  }
}

/** How a deer stands or goes, before it does anything with its head: `nod` is what the neck has of its steps. */
export type Stand = Pick<DeerPose, 'x' | 'y' | 'z' | 'heading' | 'rise' | 'pitch' | 'roll' | 'bend' | 'feet'> & { sway: readonly [left: number, ahead: number]; hips: number; shoulders: number; nod: number }

/** The deer after some way along its path: hooves, trunk and head of a walk.
 * With nothing gone it stands square. */
export function walk(deer: Deer, path: Path, gone: number): Stand {
  const { ground, size, placed = size, stance: pose } = deer, withers = rigOf(deer.animal).at.bladeL[1], stride = strideOf(deer), square = squareOf({ ...deer, size: placed }), tall = size * withers, grown = size / placed
  const { strides, metres, count } = measure(path.length, stride), walks = gone > 0 && gone < path.length, phase = walks ? count(gone) : 0
  const { x, z, heading } = path.at(gone)
  /** Where a hoof stands when the body is some way along. */
  const hold = (along: number, [side, fore]: readonly [number, number]) => {
    const p = path.at(along), sin = Math.sin(p.heading), cos = Math.cos(p.heading)
    const at = holdAt(ground, p.x + fore * sin + side * cos, p.z + fore * cos - side * sin, placed * withers)
    if (grown === 1) return at
    const x = p.x + grown * (at.x - p.x), z = p.z + grown * (at.z - p.z)
    return { x, y: ground(x, z), z }
  }
  const slope = slopeUnder(ground, heading)
  const heights: number[] = [], feet = square.map((rest, i): Foot => {
    if (!walks) {
      const at = hold(gone > 0 ? path.length : 0, rest)
      heights.push(at.y)
      return { x: at.x, y: at.y, z: at.z, tip: slope(at), fold: 0, load: .5 }
    }
    const { bears, along, to, swing, stance, reach } = step(firsts[i]!, phase, strides), from = hold(metres(along), rest)
    heights.push((1 - bears.share) * hold(metres(bears.from), rest).y + bears.share * hold(metres(bears.to), rest).y)
    if (to === undefined) return { x: from.x, y: from.y, z: from.z, tip: slope(from) + .35 * smooth(clamp((stance - .82) / .18)), fold: 0, load: .5 + .35 * Math.sin(Math.PI * stance) }
    return swinging(from, hold(metres(to), rest), swing, i > 1, reach, stride * (i > 1 ? .067 : .095), slope)
  }) as unknown as DeerPose['feet']
  const { y, pitch, roll } = settleOver(heights, tall, pose === 'Lying down')
  const pace = walks ? clamp(Math.min(phase, strides - phase) / .4) : 0, turn = 2 * Math.PI * (phase - .235)
  return {
    x, y, z, heading, feet, sway: [0, 0],
    rise: stride / size * (-.013 + pace * .013 * Math.cos(2 * turn)), pitch: pitch + pace * .012 * Math.sin(2 * turn),
    roll: roll + pace * .02 * Math.sin(turn), bend: pace * .07 * Math.sin(turn + .6), nod: pace * .075 * Math.sin(2 * turn - .9),
    // Hip and shoulder sink on the side whose hoof is in the air. The shoulder is a quarter of a stride late.
    hips: pace * .06 * Math.sin(turn), shoulders: -pace * .04 * Math.cos(turn),
  }
}
