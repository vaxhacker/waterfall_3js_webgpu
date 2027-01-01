import { type DeerMesh, loft, mirrorJoint, skins } from '@waterfallsim/studio/graphics/deer-form'
import {
  jointIndex,
  rigOf,
  type Animal,
  type Joint,
  type Point3,
} from '@waterfallsim/studio/graphics/deer-rig'

/** Rows of one claw from the crown to the ground: how far down, how far it has
 * run forward, and how wide it is. */
const wall = [
  [0, 0, 0.93],
  [0.08, 0.05, 0.98],
  [0.3, 0.24, 0.97],
  [0.62, 0.58, 0.98],
  [0.93, 0.95, 1],
  [1, 1, 0.98],
] as const
const sides = [18, 12, 8, 6] as const

/** The cloven hooves and the two small claws behind each fetlock. They have
 * points of their own, so that the edge on the ground stays sharp. */
export function hooves(animal: Animal, level: number, mesh: DeerMesh) {
  const {
      at,
      build: { bone },
    } = rigOf(animal),
    count = sides[level]!
  const ring = Array.from({ length: count }, (_, i) => (2 * Math.PI * i) / count)
  const rows = level > 1 ? wall.filter((_, i) => i !== 1 && i !== 3) : wall
  const both = (joint: Joint, points: readonly (readonly Point3[])[], flat = false) => {
    for (const side of [1, -1] as const) {
      const own = side > 0 ? points : points.map(row => row.map(([x, y, z]): Point3 => [-x, y, z]).reverse())
      const joints = [side > 0 ? jointIndex[joint] : mirrorJoint[jointIndex[joint]]!]
      loft(mesh, own, row => ({
        joints,
        weights: [1],
        skin: skins.horn,
        lay: [0, -1, 0],
        shade: flat ? 0.3 : 0.55 + 0.45 * Math.min(1, row / 2),
      }))
    }
  }
  for (const [hoof, joint, long] of [
    ['hoofL', 'pasternL', 1],
    ['clawL', 'fetlockL', 0.94],
  ] as const) {
    const [hx, hy, hz] = at[hoof],
      [jx, jy, jz] = at[joint],
      b = bone * long
    for (const toe of [-1, 1]) {
      /** One ring of the claw. The side at the cleft is flat, the tip bends toward the other toe. */
      const outline = (y: number, run: number, wide: number): Point3[] =>
        ring.map(a => {
          // Seen from above it turns from the outer side past the heel, so the wall faces outward.
          const c = Math.cos(a),
            s = -Math.sin(a),
            tip = Math.max(0, c),
            front = 0.013 + 0.029 * run,
            rear = 0.0225 - 0.003 * run
          const across = s * toe > 0 ? 0.0112 : 0.0082,
            sharp = 1 - (0.12 + 0.4 * run) * tip * tip
          return [
            hx + b * (0.0108 * toe + across * wide * s * sharp - 0.0034 * toe * run * tip ** 2),
            y,
            hz + b * (-0.001 + (c > 0 ? front : -rear) * Math.abs(c) ** 0.86),
          ]
        })
      const crown = hy - 0.001 * b
      both(
        hoof,
        rows.map(([fall, run, wide]) => outline(crown * (1 - fall), run, wide)),
      )
      const edge = outline(0, 1, 0.98),
        middle: Point3 = [hx + 0.0108 * b * toe, 0.0025 * b, hz + 0.004 * b]
      both(
        hoof,
        [
          edge,
          edge.map(
            (p): Point3 => [0, 1, 2].map(i => p[i]! + 0.55 * (middle[i]! - p[i]!)) as unknown as Point3,
          ),
          edge.map(() => middle),
        ],
        true,
      )
      if (level > 2) continue
      // The dew claw hangs behind the fetlock and points down and out.
      const claw = [
        [0, 0.0062],
        [0.35, 0.0066],
        [0.7, 0.0046],
        [0.92, 0.0022],
        [1, 0.0003],
      ] as const
      both(
        joint,
        claw.map(([t, r]) =>
          ring
            .filter((_, i) => level < 1 || i % 2 === 0)
            .map(
              (a): Point3 => [
                jx + b * (toe * (0.0105 + 0.004 * t) + r * -Math.sin(a) * 0.85),
                jy + b * (0.004 - 0.021 * t + 0.35 * r * Math.cos(a)),
                jz + b * (-0.0195 - 0.009 * t + r * Math.cos(a)),
              ],
            ),
        ),
      )
    }
  }
}
