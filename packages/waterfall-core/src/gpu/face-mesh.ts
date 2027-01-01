import { maskTerrain } from '@waterfallsim/studio/scene/mask'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'
import { gargoyle } from '@waterfallsim/studio/graphics/mask'
import { ribs } from '@waterfallsim/studio/graphics/mask-bones'
import { carving } from '@waterfallsim/studio/graphics/mask-loft'

/** The settings that change the shape of the face by itself. Its size and its
 * place in the scene leave the shape alone. */
export const faceShape = maskTerrain.filter(key => !['maskScale', 'maskX', 'maskY', 'maskZ'].includes(key))

/** The same face at one size and around the origin, whatever the scene does
 * with it. A scene without one gets the face its settings would carve. */
export const faceAlone = (s: Settings): Settings =>
  Object.create(s, { maskScale: { value: 1 }, maskX: { value: 0 }, maskY: { value: 0 }, maskZ: { value: 0 } })

/** Numbers for one corner: its place, its normal and its material. */
export const faceStride = 7
export interface FaceMesh {
  /** Corners of the triangles, first those of the face and then those of its ribs. */
  readonly corners: Float32Array<ArrayBuffer>
  readonly face: number
  readonly ribs: number
}

let room = new Float32Array(20_000 * 3 * faceStride)
const flat: Point = [0, 1, 0]

let last: { shape: string; made: FaceMesh } | undefined

/** The triangles of the scene's own carving, for a window. They stay valid
 * until the next call. */
export function faceMesh(s: Settings): FaceMesh {
  // The lamp and the film ask for the same face one after the other.
  const shape = faceShape.map(key => s[key]).join()
  if (last?.shape === shape) return last.made
  const own = faceAlone(s)
  let used = 0
  const corner = (place: Point, normal: Point, finish: number) => {
    room.set(place, used)
    room.set(normal, used + 3)
    room[used + 6] = finish
    used += faceStride
  }
  const tri: Triangle<Finish> = (a, b, c, _, finish, na = flat, nb = na, nc = na) => {
    if (used + 3 * faceStride > room.length) {
      const wider = new Float32Array(2 * room.length)
      wider.set(room)
      room = wider
    }
    const plain = typeof finish === 'number'
    corner(a, na, plain ? finish : finish[0])
    corner(b, nb, plain ? finish : finish[1])
    corner(c, nc, plain ? finish : finish[2])
  }
  // The ribs come last, because only one of the two pictures shows them.
  gargoyle(Object.create(own, { maskRibs: { value: 0 } }) as Settings, tri, true)
  const face = used / faceStride
  for (const side of [-1, 1]) ribs(own, tri, carving(own), side, true)
  last = { shape, made: { corners: room.subarray(0, used), face, ribs: used / faceStride - face } }
  return last.made
}
