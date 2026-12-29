import { holdAt, settleOver, squareOf, type Hold } from '@waterfallsim/studio/graphics/deer-footing'
import type { DeerPose, Foot } from '@waterfallsim/studio/graphics/deer-pose'
import { rigOf } from '@waterfallsim/studio/graphics/deer-rig'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'

/** A way over the ground. It starts and ends with all four feet square. */
export interface Path {
  length: number
  at: (distance: number) => { x: number; z: number; heading: number }
}

/** Left fore, right fore, left hind, right hind: how far into the walk, in
 * strides, each hoof is in the middle of its first swing. A hind hoof goes
 * first, the fore hoof of its side follows. */
const firsts = [0.3, 0.8, 0.05, 0.55]
/** The share of a stride that a hoof is in the air. */
const flight = 0.37
const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const ease = (a: number, b: number, t: number) => smooth(clamp((t - a) / (b - a)))

/** Metres from one step of a hoof to its next. It stays the same while an LFO
 * changes the size, or else a deer would jump along its way. */
export const strideOf = ({ animal, size, placed = size }: Deer) => 1.04 * placed * rigOf(animal).at.bladeL[1]

/** How much shorter the very first and the very last stride are. */
const short = 0.42
/** A walk of so many metres. Strides grow over the first of them and shrink
 * again over the last. They come out so that the last hoof stands square just
 * as the body stops. */
function measure(length: number, stride: number) {
  const strides = 0.1 + 0.25 * Math.max(6, Math.round((length / stride + short - 0.1) * 4))
  const held = (n: number) => {
    const t = clamp(n)
    return short * (t - t ** 3 + t ** 4 / 2)
  }
  const reached = (n: number) => n - held(n) - held(1) + held(strides - n),
    long = length / reached(strides)
  return {
    strides,
    // There is still a complete sequence of beats on a very short patch.
    // A half-length stride calls for a smaller fold and a gentler step.
    reach: Math.min(1, long / stride),
    /** Metres that the body has come after so many strides. */
    metres: (n: number) => long * reached(n),
    /** And the strides for so many metres. */
    count: (metres: number) => {
      let low = 0,
        high = strides
      for (let i = 0; i < 26; i++) {
        const n = (low + high) / 2
        if (long * reached(n) < metres) low = n
        else high = n
      }
      return high
    },
  }
}

/** Where one hoof is after `gone` strides of a walk. It depends on that
 * alone, so on the ground it never slides. Between two prints it swings past
 * the body. The first step from square and the last one back to it are longer
 * and take as much longer, so no hoof ever hurries. */
function step(first: number, gone: number, strides: number) {
  const last = Math.floor(strides - 0.05 - first + 1e-6),
    n = clamp(Math.round(gone - first), 0, last)
  const print = (k: number) => (k < 0 ? 0 : k >= last ? strides : first + k + 0.5)
  const swing = (k: number) => {
    const wide = flight * Math.max(1, print(k) - print(k - 1)),
      more = wide - flight,
      before = k ? 0 : k < last ? more : more / 2
    const lifts = first + k - flight / 2 - before
    return { lifts: Math.max(0, lifts), lands: Math.min(strides, lifts + wide) }
  }
  const { lifts, lands } = swing(n),
    from = print(n - 1),
    to = print(n)
  // The trunk goes over from one print to the next in most of a stride.
  const early = Math.max(0, first + n - 0.36),
    bears = { from, to, share: smooth(clamp((gone - early) / (Math.min(strides, first + n + 0.36) - early))) }
  const reach = clamp((to - from) / 0.6)
  // A hoof already lifting on the first beat starts flat. The last settles
  // square. Both must meet the still pose even on a very short walk.
  if (gone > lifts && gone < lands) {
    const t = (gone - lifts) / (lands - lifts)
    const load =
      0.15 + 0.35 * ((lifts === 0 ? ease(0.35, 0, t) : 0) + (lands === strides ? ease(0.7, 1, t) : 0))
    return { bears, along: from, to, swing: t, reach, toe: lifts === 0 ? 0 : 0.32 * reach, load }
  }
  // The fetlock takes the weight after contact and releases it before
  // toe-off. Measure the same stance from either neighbouring swing.
  const next = gone >= lands ? n + 1 : n
  const begins = next ? swing(next - 1).lands : 0,
    ends = next > last ? strides : swing(next).lifts
  if (ends <= begins) return { bears, along: print(next - 1), swing: 0, reach: 0, toe: 0, load: 0.5 }
  const contact = next ? ease(begins, Math.min(ends, begins + 0.16), gone) : 1
  const release = next > last ? 0 : ease(Math.max(begins, ends - 0.15), ends, gone)
  const bearsWeight =
    next > 0 && next <= last ? Math.sin((Math.PI * (gone - begins)) / (ends - begins)) ** 2 : 0
  const load = 0.15 + contact * (1 - release) * (0.35 + 0.31 * bearsWeight)
  const toe = 0.32 * clamp((print(next) - print(next - 1)) / 0.6) * release
  return { bears, along: print(next - 1), swing: 0, reach: 0, toe, load }
}

/** The toe goes up with rising ground. */
export function slopeUnder(ground: Deer['ground'], heading: number) {
  const sin = 0.06 * Math.sin(heading),
    cos = 0.06 * Math.cos(heading)
  return ({ x, z }: Pick<Hold, 'x' | 'z'>) =>
    -0.8 * Math.atan((ground(x + sin, z + cos) - ground(x - sin, z - cos)) / 0.12)
}
type Place = Pick<Hold, 'x' | 'y' | 'z'>
/** A hoof on its way from one print to the next. `reach` is 1 for a whole
 * step, and `high` how far it is lifted then. */
export function swinging(
  from: Place,
  to: Place,
  swing: number,
  hind: boolean,
  reach: number,
  high: number,
  slope: (at: Place) => number,
  toe: number,
  load: number,
): Foot {
  // The knee folds while the hoof is still behind the body. It unfolds
  // into a long, low reach, then the toe comes level just before contact.
  const t = swing ** 3 * (10 + swing * (6 * swing - 15))
  const crest = hind ? 0.45 : 0.38,
    lift = ease(0, crest, swing),
    lower = ease(crest, 1, swing)
  const arc = lift * (1 - lower) * reach
  // Unfold early, but keep a little flex until contact. The route planner
  // tests the reach of a weight-bearing leg when the fold reaches zero.
  const fold = lift * ease(1, crest, swing) ** 1.45
  const trail = toe + ((hind ? 0.74 : 1.08) * reach - toe) * lift
  const extend = ease(crest, 0.82, swing),
    level = ease(0.82, 1, swing)
  return {
    x: from.x + t * (to.x - from.x),
    z: from.z + t * (to.z - from.z),
    y: from.y + t * (to.y - from.y) + high * arc + 0.5 * Math.abs(to.y - from.y) * arc,
    tip:
      (1 - t) * slope(from) +
      t * slope(to) +
      trail * (1 - extend) -
      (hind ? 0.035 : 0.1) * reach * extend * (1 - level),
    fold: reach * (hind ? 0.28 : 1) * fold,
    load,
  }
}

/** How a deer stands or goes, before it does anything with its head: `nod` is what the neck has of its steps. */
export type Stand = Pick<
  DeerPose,
  'x' | 'y' | 'z' | 'heading' | 'rise' | 'pitch' | 'roll' | 'bend' | 'feet'
> & { sway: readonly [left: number, ahead: number]; hips: number; shoulders: number; nod: number }

/** The deer after some way along its path: hooves, trunk and head of a walk.
 * With nothing gone it stands square. */
export function walk(deer: Deer, path: Path, gone: number): Stand {
  const { ground, size, placed = size, stance: pose } = deer,
    withers = rigOf(deer.animal).at.bladeL[1],
    stride = strideOf(deer),
    square = squareOf({ ...deer, size: placed }),
    tall = size * withers,
    grown = size / placed
  const { strides, metres, count, reach: length } = measure(path.length, stride),
    walks = gone > 0 && gone < path.length,
    phase = walks ? count(gone) : 0
  const { x, z, heading } = path.at(gone)
  /** Where a hoof stands when the body is some way along. */
  const hold = (along: number, [side, fore]: readonly [number, number]) => {
    const p = path.at(along),
      sin = Math.sin(p.heading),
      cos = Math.cos(p.heading)
    const at = holdAt(ground, p.x + fore * sin + side * cos, p.z + fore * cos - side * sin, placed * withers)
    if (grown === 1) return at
    const x = p.x + grown * (at.x - p.x),
      z = p.z + grown * (at.z - p.z)
    return { x, y: ground(x, z), z }
  }
  const slope = slopeUnder(ground, heading)
  const heights: number[] = [],
    feet = square.map((rest, i): Foot => {
      if (!walks) {
        const at = hold(gone > 0 ? path.length : 0, rest)
        heights.push(at.y)
        return { x: at.x, y: at.y, z: at.z, tip: slope(at), fold: 0, load: 0.5 }
      }
      const { bears, along, to, swing, reach, toe, load } = step(firsts[i]!, phase, strides),
        from = hold(metres(along), rest)
      const weight = 0.5 + length * (load - 0.5)
      heights.push(
        (1 - bears.share) * hold(metres(bears.from), rest).y + bears.share * hold(metres(bears.to), rest).y,
      )
      if (to === undefined)
        return { x: from.x, y: from.y, z: from.z, tip: slope(from) + length * toe, fold: 0, load: weight }
      return swinging(
        from,
        hold(metres(to), rest),
        swing,
        i > 1,
        length * reach,
        tall * (i > 1 ? 0.07 : 0.099),
        slope,
        length * toe,
        weight,
      )
    }) as unknown as DeerPose['feet']
  const { y, pitch, roll } = settleOver(heights, tall, pose === 'Lying down')
  // Keep the pitch and roll used to check routes over uneven ground.
  const footing = walks ? clamp(Math.min(phase, strides - phase) / 0.4) : 0
  const pace = length * smooth(footing),
    turn = 2 * Math.PI * (phase - 0.235)
  // Carry the trunk toward the supporting pair. The back rises twice in a
  // stride, but the neck takes up part of that movement to steady the eyes.
  const sway = -0.014 * withers * pace * Math.cos(turn + 0.38)
  const beat = Math.cos(2 * turn),
    rollOver = Math.sin(2 * turn)
  return {
    x,
    y,
    z,
    heading,
    feet,
    sway: [sway, 0.005 * withers * pace * rollOver],
    rise: withers * 1.04 * (-0.013 + pace * 0.011 * beat),
    pitch: pitch + footing * 0.012 * rollOver,
    roll: roll + footing * 0.02 * Math.sin(turn),
    bend: pace * 0.07 * Math.sin(turn + 0.6),
    nod: pace * (0.019 * rollOver - 0.038 * beat),
    // Hip and shoulder sink on the side whose hoof is in the air. The shoulder is a quarter of a stride late.
    hips: pace * 0.06 * Math.sin(turn),
    shoulders: -pace * 0.04 * Math.cos(turn),
  }
}
