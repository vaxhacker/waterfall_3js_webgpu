/**
 * The way of the water through the Basalt gorge: a thin upper fall that slides
 * out over leaning slabs, and a broader lower one that drops from the pool
 * between them. Measured off photographs of Multnomah Falls.
 *
 * gorge-water.wgsl draws from the same tables and formulas. Change both
 * together: tests/gorge-flow.test.mjs compares them.
 */
import { gorgeSlab, landingZ, leaning, lowerDrop, lowerLipZ, upperLevel } from '@waterfallsim/studio/scene/basalt-gorge'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The upper fall by height, from the lip down: the middle of the water and its
 * width in metres, between the narrow one of late summer and that of spring. */
const upperPlan = [
  [6.48, -0.72, 0.15], [5.9, -0.71, 0.14], [5.4, -0.69, 0.19], [4.9, -0.675, 0.23], [4.4, -0.665, 0.26],
  [4.15, -0.66, 0.28], [3.7, -0.67, 0.32], [3, -0.7, 0.46], [2.6, -0.72, 0.54], [1.75, -0.77, 0.72], [1, -0.8, 0.85],
] as const
/** The lower fall by its share of the drop: how far the water reaches to the
 * left and to the right of the middle of its lip. It steps out to the left over
 * a ledge, and its right edge drifts inward. */
const lowerPlan = [
  [0, 0.18, 0.18], [0.1, 0.27, 0.17], [0.25, 0.3, 0.18], [0.4, 0.34, 0.18], [0.55, 0.34, 0.15], [0.75, 0.33, 0.12], [1, 0.34, 0.1],
] as const
const lowerLipX = -0.64, lipY = 6.48, lipZ = -3.26
/** The falling thread meets the slabs here and slides on. */
const slabsY = 4.15, slabsZ = -3
/** How thick the water lies on the slabs. */
const film = 0.05

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** A row of a plan at a place in between. */
function between(plan: readonly (readonly number[])[], at: number) {
  const down = plan[0]![0]! > plan[1]![0]!, before = (row: readonly number[]) => down ? row[0]! > at : row[0]! < at
  let i = 0
  while (i < plan.length - 2 && before(plan[i + 1]!)) i++
  const a = plan[i]!, b = plan[i + 1]!, t = clamp((at - a[0]!) / (b[0]! - a[0]!), 0, 1)
  return a.map((v, k) => mix(v, b[k]!, t))
}

/** Even steps of both plans, as the shader reads them. */
export const upperSteps = 32, lowerSteps = 10, upperFoot = 1
/** The middle, the width and the depth of the water on the stone, from the lip down to `upperFoot`. */
export const upperTable = Array.from({ length: upperSteps + 1 }, (_, i) => {
  const y = mix(lipY, upperFoot, i / upperSteps), [, middle, wide] = between(upperPlan, y)
  return [middle!, wide!, gorgeSlab(y) + film] as const
})
/** The left and the right edge from the lip to the foot. */
export const lowerTable = Array.from({ length: lowerSteps + 1 }, (_, i) => {
  const [, left, right] = between(lowerPlan, i / lowerSteps)
  return [left!, right!] as const
})
const row = (table: readonly (readonly number[])[], at: number) => {
  const u = clamp(at, 0, 1) * (table.length - 1), i = Math.min(table.length - 2, Math.floor(u))
  return table[i]!.map((v, k) => mix(v, table[i + 1]![k]!, u - i))
}
/** The width of the plans belongs to this lip, and to this much of the flow. */
export const plannedLip = 0.35, plannedFeed = 0.93
/** The soft edge of the sheet takes this share of its width. */
export const softEdge = 0.86

/** How much wider than the plan the water is. `flow` is the root of the feed, 1 for ordinary falls. */
export const courseWidth = (s: Pick<Settings, 'lip'>, flow: number) => {
  const width = ((0.13 + 0.87 * flow) / plannedFeed) * (0.2 + (0.8 * s.lip) / plannedLip)
  // The banks constrain the sheet at high flow. Ease out to 1⅛ of the
  // reference width so even the outer threads clear the rock at the foot.
  const extra = Math.max(0, width - 1)
  return Math.min(width, 1) + extra / (1 + 8 * extra)
}

export interface CoursePoint { x: number; y: number; z: number; half: number }
/** The mean path of the upper (0) or the lower (1) fall. `x` runs from -.5 to
 * .5 across the water and `t` from 0 to 1 over its flight. */
export function coursePoint(s: Settings, course: 0 | 1, x: number, t: number, flow: number): CoursePoint {
  const h = t * t, wide = courseWidth(s, flow) / softEdge
  if (course) {
    const z = mix(lowerLipZ, landingZ, t), [left, right] = row(lowerTable, h)
    return { x: lowerLipX + leaning(z) + 2 * x * wide * (x < 0 ? left! : right!), y: lowerDrop * (1 - h), z, half: wide * 0.5 * (left! + right!) }
  }
  const y = lipY - (lipY - upperLevel) * h
  const [middle, width, stone] = row(upperTable, (lipY - y) / (lipY - upperFoot))
  const free = lipZ + ((slabsZ - lipZ) * t) / Math.sqrt((lipY - slabsY) / (lipY - upperLevel)), z = Math.max(free, stone!)
  const half = 0.5 * width! * wide
  return { x: middle! + leaning(z) + 2 * x * half, y, z, half }
}

/** Both falls after one another, as a section drawing shows them: across from
 * -.5 to .5, and t from 0 at the upper lip to 1 at the lower foot. */
export function gorgePath(s: Settings, discharge: number) {
  const seconds = [1, poolFlights, lowerPace(s)], whole = seconds.reduce((sum, v) => sum + v), flow = Math.sqrt(discharge / 10.5)
  return (across: number, t: number) => {
    let at = clamp(t, 0, 1) * whole
    if (at <= 1) return coursePoint(s, 0, across, at, flow)
    at -= 1
    if (at > poolFlights) return coursePoint(s, 1, across, Math.min(1, (at - poolFlights) / seconds[2]!), flow)
    // Invert the travel time used by the pool shader. The water gathers
    // speed as the channel narrows under the bridge.
    const u = at / poolFlights, k = 1 + poolGather
    const d = 2 * u / (k + Math.sqrt(k * k - 4 * poolGather * u))
    const a = coursePoint(s, 0, across, 1, flow), b = coursePoint(s, 1, across, 0, flow)
    const brink = clamp((d - .9) / .1, 0, 1)
    const fall = .4 * d + .6 * brink * brink * (3 - 2 * brink)
    return { x: mix(a.x, b.x, d), y: mix(a.y, b.y, fall), z: mix(a.z, b.z, d), half: mix(a.half, b.half, d) }
  }
}

/** The lower fall takes this share of the time that the upper one takes. The
 * suggested height is that of both, 189 metres at Multnomah, and the more true
 * the pace is meant to be, the more it counts. */
export const lowerPace = (s: Pick<Settings, 'realPace'>) =>
  (lowerDrop / 6.4) ** ((1 - s.realPace) / 2) * (21 / 165) ** (s.realPace / 2)
/** The water needs this many flights of the upper fall to cross the pool. */
export const poolFlights = 0.6
/** Elapsed fraction at distance d is d + gather × d × (1 − d).
 * Keep gather below one so the speed at the outlet stays finite. */
export const poolGather = 0.56

/** Half the width of the water where it lands, and how far out that is, for landingShape(). */
export const gorgeImpact = (s: Settings) =>
  [0.5 * (lowerTable.at(-1)![0] + lowerTable.at(-1)![1]) * courseWidth(s, 1), (landingZ + 3.14) / 3.02] as const
