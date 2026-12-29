import { chance, seepage, type RockEdge } from '@waterfallsim/studio/scene/ice-shape'
import { capFoot, cliffForm } from '@waterfallsim/studio/scene/lake-cliff'
import { rockOut, type RockProfile } from '@waterfallsim/studio/scene/rock-profile'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const step = .05
/** Beds lower than this stand in the hollow's way, so nothing hangs from them. */
const lowest = Math.round(2.4 / step)
/** Drier stone has no icicles, however many are asked for. */
const driest = .28

/** The edges of a lake cliff that icicles hang from. Its wall leans back, so
 * it is not in the raster of the rock. Its own form says where stone steps
 * back: under the cap, and under the beds that stand out above the hollow. */
export function cliffEdges(s: Settings): RockEdge[] {
  const form = cliffForm(s), edges: RockEdge[] = []
  for (let i = 0, along = -13; along < 13; i++, along += .085) {
    const wet = seepage(along), damp = seepage(along + 40, 72)
    if (Math.max(wet, damp) < driest) continue
    const { x, z, nx, nz } = form.spot(along)
    const hang = (i: number, y: number, out: number, free: number, wet: number) => {
      if (free > .5 && wet > driest) edges.push({ i, x: x + nx * (out - .06), y, z: z + nz * (out - .06), free, wet })
    }
    const outs: number[] = []
    for (let k = lowest - 2; k * step < capFoot + .3; k++) outs[k] = form.out(along, k * step)
    // Far down a coarse look is enough: no icicle grows that long.
    const free = (k: number) => {
      let below = k - 2
      while (below > 0 && (outs[below] ?? form.out(along, below * step)) < outs[k]! - .03) below -= below < lowest ? 5 : 1
      return (k - 2 - Math.max(0, below)) * step
    }
    let cap = Math.round((capFoot + .1) / step)
    while (cap > lowest && outs[cap - 1]! > outs[cap]! - .12) cap--
    if (form.notch(along) < .02) hang(i, cap * step, outs[cap]!, free(cap), wet)
    // One bed below the cap at most, and only where anyone can see it stand out.
    let bed = 0, most = 0
    for (let k = lowest; k < (capFoot - .5) / step; k++) {
      const out = outs[k]! - outs[k - 2]!, stands = out * (.6 + .8 * chance(Math.floor(k / 3), 17))
      if (out > .13 && stands > most) { most = stands; bed = k }
    }
    if (bed) hang(1000 + i, bed * step, outs[bed]!, free(bed), damp)
  }
  return edges
}

/** The undercut ledges of a slide. Rock that only slopes has no edge to drip from. */
export function slideEdges(rock: RockProfile): RockEdge[] {
  const edges: RockEdge[] = [], from = rock.x - rock.half + .2
  for (let i = 0; from + .085 * i < rock.x + rock.half - .2; i++) {
    const x = from + .085 * i
    let most = 0, best = 0
    for (let y = rock.top - .1; y > .9; y -= step) {
      const over = rockOut(rock, x, y) - rockOut(rock, x, y - .1), stands = over * (.6 + .8 * chance(Math.floor(1.5 * y), 19))
      if (over > .1 && stands > most) { most = stands; best = y }
    }
    if (best) edges.push({ i: 2000 + i, x, y: best, z: rockOut(rock, x, best) - .06, free: .6, wet: seepage(x + 80, 73) })
  }
  return edges
}
