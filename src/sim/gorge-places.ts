/**
 * Where things stand in the Basalt gorge: the footbridge over the V, the firs
 * and maples of the shoulders, the rim and the near shore, and which rock the falls keep wet.
 * All of it in places of the scene, on the ground that basalt-gorge.ts lays.
 */
import { archRise, crossing, gorgeForm, leaning, lowerDrop, type GorgeForm, type Spot } from '@waterfallsim/studio/scene/basalt-gorge'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The footbridge. It runs straight along x, and its arch springs from inside the rock. */
export interface BridgePlace {
  /** The middle of the deck, on top of its slab. */
  middle: Spot
  /** The deck between the two approaches, along x and across z. */
  length: number
  depth: number
  /** The lower edge of the arch in its middle and where it meets the rock, on
   * its face. From the pool its dark belly shows below, 4 cm farther down. */
  crown: number
  spring: number
  /** Half of the opening in sight, and half of the span between the anchors. */
  open: number
  half: number
  /** The rock at both ends of the deck, left and right. */
  ends: readonly [Spot, Spot]
}

/** A big tree, by the place of its foot. `spread` is the width of its crown. */
export interface TreePlace extends Spot {
  kind: 'fir' | 'maple'
  height: number
  spread: number
  /** 0 to 1, for the turn and the shape of this one. */
  seed: number
  /** Which way it leans, from -1 for the left to 1 for the right. */
  toward?: number
}

/** One real foot at the bridge's scale in the compressed gorge. The Forest
 * Service's Identifying and Preserving Historic Bridges, figures 9–10, gives
 * a 52 by 7 ft deck. HAER OR-36-I, p. 11 gives the 45 ft barrel arch. */
export const bridgeFoot = 1.16 / 52

function bridgePlace(form: GorgeForm, rise: number): BridgePlace {
  const { x, y, z, open } = crossing, length = 52 * bridgeFoot
  const end = (side: number): Spot => ({ x: x + side * length / 2, y: form.top(x + side * length / 2, z), z })
  // From below the deck-to-crown depth projects to about 57% of the rail
  // height in the May 2015 Forest Service view. The spring meets the rock.
  const crown = y + crossing.crown
  return { middle: { x, y, z }, length, depth: 7 * bridgeFoot, crown, spring: crown - rise, open, half: 45 * bridgeFoot / 2, ends: [end(-1), end(1)] }
}

/** The trees that make the picture, in places of the layout.
 * The maples frame the falls from both sides and lean in over the gap. */
const framing: readonly (readonly [kind: TreePlace['kind'], x: number, z: number, height: number, spread: number, toward?: number])[] = [
  ['fir', -2.1, 0.5, 2.6, 1.05], ['fir', -2.75, 1.2, 2.8, 1.05], ['fir', -1.75, -0.3, 2.1, 0.8], ['fir', -3.5, 0.2, 2.7, 1.1], ['fir', -4.4, 0.9, 2.8, 1.15],
  ['maple', -1.97, 1.6, 1.6, 1.2, 0.8], ['maple', -3.35, 2.05, 1.5, 1.25, 0.6], ['maple', 0.62, 1.6, 1.85, 1.3, -0.6], ['maple', 1.5, 2.1, 1.5, 1.2, -0.5],
  ['fir', 1.15, 0.4, 2.3, 0.95], ['fir', 1.9, 1.1, 2.7, 1.05], ['fir', 2.7, 0.3, 2.6, 1.1], ['fir', 3.4, 1.4, 2.8, 1.1], ['maple', 2.85, 2.3, 1.5, 1.2, -0.5],
]

/** Chances from 0 to 1 that stay the same for one land. */
const chances = (form: GorgeForm) => (n: number) => {
  const v = Math.sin(n * 12.9898 + form.seed * 0.37) * 43758.5453
  return v - Math.floor(v)
}
/** A fir on the hill, so far behind the rim. */
function onHill(form: GorgeForm, x: number, deep: number, height: number, spread: number, seed: number): TreePlace {
  const z = form.wallAt(x, form.rim(x)) - deep
  return { kind: 'fir', x: x + leaning(z), y: form.hill(x, deep), z, height, spread, seed }
}

/** The trees that stand against the sky or in front of the wall. */
export function gorgeTreePlaces(s: Settings) {
  const form = gorgeForm(s), chance = chances(form)
  const shoulders = framing.map(([kind, x, z, height, spread, toward], i): TreePlace => {
    const at = x + leaning(z)
    return { kind, x: at, y: form.top(at, z), z, height, spread, seed: chance(i + 0.5), toward: toward ?? 0 }
  })
  const rim: TreePlace[] = []
  // Three rows close the sky behind the rim. The stream keeps a gap in each.
  for (const [row, back] of [0.16, 0.55, 1.15].entries()) for (let x = -8.4 + 0.13 * row, n = 0; x < 7.4; n++) {
    const a = chance(100 * row + n + 40), b = chance(100 * row + n + 70.3)
    x += 0.2 + 0.24 * a
    if (Math.abs(x + 0.72) < 0.24 + 0.1 * row) continue
    const height = 0.78 + 0.42 * b + 0.1 * row
    rim.push(onHill(form, x, back + 0.16 * b, height, height * (0.3 + 0.1 * a), a))
  }
  return { shoulders, rim }
}

/** The forest behind the rows on the rim. A raised camera looks over the rim onto it. */
export function gorgeWoods(s: Settings): TreePlace[] {
  const form = gorgeForm(s), chance = chances(form), woods: TreePlace[] = []
  for (let deep = 1.75, row = 0; deep < 13; deep += 0.62 + 0.09 * row, row++) for (let x = -12, n = 0; x < 11; n++) {
    const a = chance(131 * row + n + 900.1), b = chance(131 * row + n + 1700.9)
    x += (0.45 + 0.4 * a) * (1 + 0.1 * row)
    if (Math.abs(x + 0.72) < 0.5) continue
    const height = 0.9 + 0.5 * b
    woods.push(onHill(form, x, deep + 0.3 * b, height, height * (0.34 + 0.1 * a), b))
  }
  return woods
}

/** The forest behind the viewer, for a camera that turns around. It leaves the
 * way open on which the camera moves back from the falls. */
export function gorgeValley(s: Settings): TreePlace[] {
  const form = gorgeForm(s), chance = chances(form), trees: TreePlace[] = []
  for (const [row, z] of [15.5, 18, 21.5, 26, 33, 38].entries()) {
    const clear = z < 30 ? 1.6 + 0.42 * (z - 11) : 0
    for (let x = -clear - 9 - 0.2 * z, n = 0; x < clear + 9 + 0.2 * z; n++) {
      const a = chance(171 * row + n + 5000.3), b = chance(171 * row + n + 6100.8), deep = z + 2 * (b - 0.5), height = (2.1 + 1.3 * a) * (1 + 0.012 * z)
      x += (0.8 + 1.1 * a) * (1 + 0.03 * z)
      if (Math.abs(x) > clear) trees.push({ kind: 'fir', x, y: form.top(x, deep), z: deep, height, spread: height * (0.32 + 0.1 * b), seed: b })
    }
  }
  return trees
}

/** Maple shoots on the near shore, with their large leaves in the lower edge of
 * the picture. `spread` is half the length of a leaf. The middle stays low, so that the pool is in sight. */
export function gorgeShoots(s: Settings): TreePlace[] {
  const form = gorgeForm(s), chance = chances(form)
  return Array.from({ length: 34 }, (_, i): TreePlace => {
    const a = chance(i + 3000.7), b = chance(i + 3100.2), c = chance(i + 3200.9), own = -1.45 + (2.6 * (i + 0.7 * a)) / 34, z = 9.15 + 0.75 * b
    const aside = smooth(0.2, 1, Math.abs(own + 0.2))
    return { kind: 'maple', x: own, y: form.top(own, z), z, height: 0.1 + 0.26 * aside + 0.07 * c + 0.06 * (z - 9.5), spread: 0.015 + 0.008 * a, seed: c }
  })
}

/** Low plants on the same shore, close enough together to hide most of the ground. */
export function gorgeShoreCover(s: Settings) {
  const form = gorgeForm(s), chance = chances(form)
  return Array.from({ length: 150 }, (_, i) => {
    const a = chance(i + 7000.1), b = chance(i + 7200.6), c = chance(i + 7400.2), x = -2.5 + (4.2 * (i + a)) / 150, z = 8.75 + 1.5 * b + 0.25 * Math.sin(3 * x)
    return { x, y: form.top(x, z), z, height: 0.032 + 0.045 * c * c, seed: (a + 7 * c) % 1 }
  })
}

/** The ground on top at a place, for plants with sites of their own. */
export function gorgeGround(s: Settings) {
  const form = gorgeForm(s)
  return (x: number, z: number): Spot => ({ x, y: form.top(x, z), z })
}
/** Where those plants stand: on both shoulders, `along` metres beside the falls as on
 * a bank and `d` behind the edge. The gorge is narrower than a bank, so they move in. */
export function gorgeSites(s: Settings) {
  const form = gorgeForm(s)
  return (along: number, d: number) => {
    const own = -0.7 + Math.sign(along) * (0.6 + 0.36 * Math.abs(along)), z = form.shoulderZ(own) + 0.12 - 0.5 * d, x = own + leaning(z)
    const slope = (dx: number, dz: number) => (form.top(x + dx, z + dz) - form.top(x - dx, z - dz)) / 0.3
    return { x, y: form.top(x, z), z, dx: slope(0.15, 0), dz: slope(0, 0.15) }
  }
}

export const gorgeBridgePlace = (s: Settings) => bridgePlace(gorgeForm(s), archRise(s))

/** How wet the falls keep the high wall, from 0 to 1, by the x of the layout. */
export function wetByUpperFall(x: number, y: number) {
  const reach = 0.25 + 0.75 * smooth(5.4, 3.2, y)
  return smooth(1.7 * reach, 0.35 * reach, Math.abs(x + 0.74)) * smooth(6.6, 5.2, y)
}
/** The same for the lower wall and the shoulders. The foot is wet all along the pool. */
export const wetByLowerFall = (x: number, y: number) =>
  Math.max(smooth(1.15, 0.3, Math.abs(x + 0.66)) * smooth(lowerDrop + 0.65, lowerDrop - 0.15, y), smooth(0.42, 0.05, y))
/** Whichever of them holds at a place of the scene. Rock below a half is dry. */
export function gorgeWetness(form: GorgeForm, { x, y, z }: Spot) {
  const at = x - leaning(z)
  return y > form.water.foot.y && z < form.wallLine(at) + 1.4 ? wetByUpperFall(at, y) : wetByLowerFall(at, y)
}
