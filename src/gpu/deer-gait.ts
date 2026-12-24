import { feetOf, type DeerPose, type Foot } from './deer-pose'
import { rigOf } from './deer-rig'
import type { Deer } from './deer-sites'

/** A way over the ground. It starts and ends with all four feet square. */
export interface Path { length: number; at: (distance: number) => { x: number; z: number; heading: number } }

/** Left fore, right fore, left hind, right hind: when in a stride each hoof
 * comes down. A hind hoof lands first, the fore hoof of its side follows. */
const beats = [.25, .75, 0, .5]
/** The share of a stride that a hoof stays on the ground. */
const duty = .63
const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

/** Metres from one step of a hoof to its next. */
export const strideOf = (deer: Deer) => 1.04 * deer.size * rigOf(deer.animal).at.bladeL[1]

/** Where one hoof is when the body has gone some way along its path. The
 * hoof depends on that distance alone, so on the ground it never slides. */
function step(beat: number, gone: number, length: number, stride: number) {
  const n = Math.floor(gone / stride - beat), lands = (k: number) => (k + beat) * stride
  /** How far along the path the hoof stands after landing k, ahead of the body at first and behind it in the end. */
  const print = (k: number) => lands(k) <= 0 ? 0 : lands(k) >= length ? length : clamp(lands(k) + .5 * duty * stride, 0, length)
  const lift = Math.max(0, lands(n) + duty * stride), next = Math.min(length, lands(n + 1)), from = print(n), to = print(n + 1)
  const stance = clamp((gone - lands(n)) / (duty * stride))
  if (gone <= lift || from === to || next <= lift) return { along: from, swing: 0, stance, reach: 0 }
  return { along: from, to, swing: clamp((gone - lift) / (next - lift)), stance: 1, reach: clamp((to - from) / (.6 * stride)) }
}

/** The deer after some way along its path: hooves, trunk and head of a walk.
 * With nothing gone it stands square. */
export function walk(deer: Deer, path: Path, gone: number): Pick<DeerPose, 'x' | 'y' | 'z' | 'heading' | 'rise' | 'pitch' | 'roll' | 'bend' | 'feet'> & { nod: number } {
  const { size, seed, ground } = deer, stride = strideOf(deer), rests = feetOf(rigOf(deer.animal)), tall = stride / size
  const { x, z, heading } = path.at(gone)
  /** A spot beside the path, in the modelled animal's own measures. */
  const spot = (along: number, [a, , b]: readonly number[], shift = 0) => {
    const p = path.at(along), sin = Math.sin(p.heading), cos = Math.cos(p.heading), side = size * a!, fore = size * (b! + shift)
    return { x: p.x + fore * sin + side * cos, z: p.z + fore * cos - side * sin }
  }
  const feet = rests.map((rest, i): Foot => {
    // No animal stands perfectly square.
    const shift = .05 * tall * Math.sin(40 * seed + 2.4 * i), { along, to, swing, stance, reach } = step(beats[i]!, gone, path.length, stride)
    const from = spot(along, rest, shift), low = ground(from.x, from.z)
    if (!swing || to === undefined) {
      const leaving = reach || path.length ? smooth(clamp((stance - .82) / .18)) : 0
      return { ...from, y: low, tip: gone > 0 && gone < path.length ? .35 * leaving : 0, fold: 0, load: .5 + (gone > 0 && gone < path.length ? .35 * Math.sin(Math.PI * stance) : 0) }
    }
    const goal = spot(to, rest, shift), t = swing - Math.sin(2 * Math.PI * swing) / (2 * Math.PI), high = ground(goal.x, goal.z)
    const arc = Math.sin(Math.PI * swing) ** 1.2 * reach, hind = i > 1
    return {
      x: from.x + t * (goal.x - from.x), z: from.z + t * (goal.z - from.z),
      y: low + t * (high - low) + stride * arc * (hind ? .067 : .095) + .5 * Math.abs(high - low) * arc,
      // The toe leaves last, trails through the swing and is level again before it lands.
      tip: reach * (.35 * (1 - smooth(clamp(swing / .2))) + (hind ? .7 : 1.05) * Math.sin(Math.PI * clamp(swing / .85)) ** 1.5),
      fold: reach * (hind ? .25 : 1) * Math.sin(Math.PI * clamp(swing / .9)) ** 1.4, load: .15,
    }
  }) as unknown as DeerPose['feet']
  const under = rests.map((rest) => { const p = spot(gone, rest); return ground(p.x, p.z) })
  const front = (under[0]! + under[1]!) / 2, rear = (under[2]! + under[3]!) / 2, left = (under[0]! + under[2]!) / 2, right = (under[1]! + under[3]!) / 2
  const pace = clamp(Math.min(gone, path.length - gone) / (.4 * stride)), turn = 2 * Math.PI * gone / stride
  return {
    x, z, y: (front + rear) / 2 - .25 * Math.abs(front - rear), heading, feet,
    rise: tall * (-.013 + pace * .008 * Math.cos(2 * turn)), pitch: .7 * Math.atan((front - rear) / (.7 * stride)) + pace * .012 * Math.sin(2 * turn),
    roll: .2 * Math.atan((left - right) / (.19 * stride)) + pace * .02 * Math.sin(turn), bend: pace * .05 * Math.sin(turn + .6), nod: pace * .045 * Math.sin(2 * turn - .9),
  }
}
