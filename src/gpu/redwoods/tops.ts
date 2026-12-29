// The tops of trunks and the trunks that grow on them, without a shader:
// what asks where trees stand, as the map of HUSH does, needs no more than this.
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { dice, trunkAt, type Land, type Redwood } from '@waterfallsim/studio/graphics/redwoods/sites'

/** How much of a trunk still stands, and whether its top has snapped off. */
export function redwoodTop(chance: number, whole: boolean) {
  return !whole && chance < 0.28
    ? { share: 0.74 + 0.55 * chance, broken: true }
    : { share: 0.985, broken: false }
}

/** An old limb whose elbow has grown into a second trunk. */
interface Elder {
  h: number
  turn: number
  out: number
  rise: number
  curve: number
  thick: number
  lean: number
  radius: number
  tall: number
  seed: number
}
/** The elders of one tree, the same whoever asks. */
export function elders(tree: Redwood, first: number): Elder[] {
  if (tree.wood !== 'tree' || tree.radius < 1.15) return []
  const random = dice(Math.round(tree.seed * 1e6) + 991)
  return Array.from({ length: Math.floor(1 + 2.6 * random()) }, (_, i) => {
    const share = Math.min(0.8, first + 0.04 + 0.34 * random() + 0.06 * i),
      h = share * tree.height
    const at = trunkAt(tree, h),
      radius = Math.min(0.42 * at.radius, 0.16 + 0.17 * random())
    return {
      h,
      turn: 2 * Math.PI * random(),
      out: at.radius + 1.1 + 1.7 * random(),
      rise: -0.12 + 0.3 * random(),
      curve: 0.25 + 0.3 * random(),
      thick: radius * (1.15 + 0.3 * random()),
      lean: 0.02 + 0.05 * random(),
      radius,
      tall: tree.height * (0.09 + 0.12 * random()),
      seed: random(),
    }
  }).filter(({ h }) => h < tree.length - 4)
}
/** Rows in the grove that second tops may take, so that logs and stumps still find room. */
const mostTops = 34

/** Second tops and other trunks that rise from the standing ones. */
export function crownWood(s: Settings, standing: readonly Redwood[], _land: Land): Redwood[] {
  const first = s.redwoodLimbs / 100,
    tops: Redwood[] = []
  // The lowest wood of the new trunk is at y, so its foot is a little above.
  const rise = (
    x: number,
    y: number,
    z: number,
    turn: number,
    lean: number,
    radius: number,
    height: number,
    seed: number,
  ) => {
    const norm = Math.hypot(lean, 1),
      deep = Math.min(0.6, radius)
    tops.push({
      wood: 'leader',
      x,
      y: y + deep,
      z,
      deep,
      axis: [(Math.cos(turn) * lean) / norm, 1 / norm, (Math.sin(turn) * lean) / norm],
      radius,
      height,
      length: 0.985 * height,
      broken: false,
      seed,
      folds: 3,
      scar: 0,
      hollow: 0,
      bend: 0.12 + 0.2 * seed,
      ground: Array(8).fill(0),
    })
  }
  for (const tree of standing) {
    if (tree.broken) {
      const random = dice(Math.round(tree.seed * 1e6) + 313),
        start = 2 * Math.PI * random(),
        count = tree.radius < 0.7 ? 1 : 1 + Math.floor(2.6 * random())
      for (let i = 0; i < count; i++) {
        const h = tree.length - 0.6 - 3.4 * random(),
          at = trunkAt(tree, h),
          turn = start + 2.4 * i,
          radius = at.radius * (0.26 + 0.2 * random())
        const out = at.radius - 0.3 * radius
        rise(
          at.x + Math.cos(turn) * out,
          at.y - 1.2,
          at.z + Math.sin(turn) * out,
          turn,
          0.03 + 0.05 * random(),
          radius,
          (tree.height - h) * (0.75 + 0.5 * random()),
          random(),
        )
      }
    }
    for (const elder of elders(tree, first)) {
      const at = trunkAt(tree, elder.h)
      rise(
        at.x + Math.cos(elder.turn) * elder.out,
        at.y + elder.out * (elder.rise + elder.curve),
        at.z + Math.sin(elder.turn) * elder.out,
        elder.turn,
        elder.lean,
        elder.radius,
        elder.tall,
        elder.seed,
      )
    }
  }
  return tops.slice(0, mostTops)
}
