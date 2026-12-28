/**
 * Where things stand in the picture of TOXIC: two pipes over a basin, in
 * meters. The wall is at z = 0, the water at y = 0, and z comes toward the eye.
 */
export type Place = readonly [x: number, y: number, z: number]

/** The pipes: how far each stands from the middle, the height of its middle, its radius and how far it comes out of the wall. */
export const pipe = { aside: 1.3, height: 1.7, radius: 0.4, reach: 0.36 } as const

/** The eye of the picture and the three directions of its view. */
export interface OutfallView {
  readonly eye: Place
  readonly right: Place
  readonly up: Place
  readonly ahead: Place
  /** Half the width and half the height of the picture, one meter away. */
  readonly wide: number
  readonly high: number
}

const eye: Place = [0, 2.55, 5.7],
  aim: Place = [0, 0.62, 0.35]
const length = Math.hypot(aim[1] - eye[1], aim[2] - eye[2])
const ahead: Place = [0, (aim[1] - eye[1]) / length, (aim[2] - eye[2]) / length]
const up: Place = [0, -ahead[2], ahead[1]]
/** Half of the wall that a narrow picture has to show. */
const least = 0.355

/** The view for a picture of this shape, width over height. Both pipes are always in it. */
export function outfallView(shape: number): OutfallView {
  const high = Math.max(0.31, least / shape)
  return { eye, right: [1, 0, 0], up, ahead, wide: high * shape, high }
}
const dot = (a: Place, b: Place) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Where a place shows in the picture, right and down, each from 0 to 1. */
export function shownAt(view: OutfallView, place: Place): readonly [x: number, y: number] {
  const away: Place = [place[0] - view.eye[0], place[1] - view.eye[1], place[2] - view.eye[2]]
  const deep = dot(away, view.ahead)
  return [0.5 + dot(away, view.right) / deep / view.wide / 2, 0.5 - dot(away, view.up) / deep / view.high / 2]
}

/** The spot on the water under a point of the picture, x and z. Nothing above the far edge of the water. */
export function waterAt(
  view: OutfallView,
  x: number,
  y: number,
): readonly [x: number, z: number] | undefined {
  const across = (2 * x - 1) * view.wide,
    rise = (1 - 2 * y) * view.high
  const down = view.ahead[1] + rise * view.up[1],
    out = view.ahead[2] + rise * view.up[2]
  if (down >= 0) return
  const far = view.eye[1] / -down,
    z = view.eye[2] + far * out
  return z < 0 ? undefined : [far * across, z]
}
