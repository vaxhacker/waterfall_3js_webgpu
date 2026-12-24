import type { Settings } from '../sim/settings'
import { feetOf, type DeerPose, type Foot } from './deer-pose'
import { rigOf } from './deer-rig'
import type { Deer } from './deer-sites'

/** What a deer does at a moment. MOVEMENT's part: this is a stand-in that
 * stands and breathes. It must depend on its arguments alone, so that pause,
 * reverse, photos and tours agree. */
export function deerMotion(deer: Deer, _s: Settings, time: number): DeerPose {
  const { x, y, z, heading, seed, size, ground } = deer, sin = Math.sin(heading), cos = Math.cos(heading)
  const feet = feetOf(rigOf(deer.animal)).map(([a, , b], i): Foot => {
    const step = size * (b + .05 * Math.sin(seed * 40 + 2.4 * i)), side = size * a
    const fx = x + step * sin + side * cos, fz = z + step * cos - side * sin
    return { x: fx, y: ground(fx, fz), z: fz, tip: 0, fold: 0, load: .5 }
  }) as unknown as DeerPose['feet']
  const front = (feet[0].y + feet[1].y) / 2, back = (feet[2].y + feet[3].y) / 2
  const breath = .5 - .5 * Math.cos(time * (1.9 + .5 * seed) + 9 * seed)
  return {
    x, z, y: Math.min(y, (front + back) / 2 + .02), heading, rise: -.012, pitch: .7 * Math.atan((front - back) / (.75 * size)), roll: 0, bend: 0,
    neck: [-.12 * seed, .3 * (seed - .5)], head: [-.42, .5 * (seed - .5), 0], jaw: 0, ears: [[.2, 0], [.2, 0]],
    gaze: [0, 0], blink: 0, tail: [0, .1 * Math.sin(time)], breath, feet,
  }
}
