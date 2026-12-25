/** Small, axis-aligned construction kit for batched scenery. Footings
 * enter the shared depth raster, suspended ceilings and catwalks do not. */
export type Point = [number, number, number]
/** An interpolated finish can mark the depth of a recess in a carving. */
export type Finish = number | readonly [number, number, number]
export type Triangle<T extends Finish = number> = (
  a: Point,
  b: Point,
  c: Point,
  material: number,
  shade: T,
  normal?: Point,
  nw?: Point,
  nu?: Point,
) => void
export function masonry(tri: Triangle) {
  function face(a: Point, b: Point, c: Point, d: Point, finish: number) {
    tri(a, b, c, 5.125, finish)
    tri(a, c, d, 5.125, finish)
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    finish: number,
    contact = false,
  ) {
    if (w <= 0 || h <= 0 || d <= 0) return
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      k = z - d / 2
    face([l, b, f], [r, b, f], [r, t, f], [l, t, f], finish)
    face([r, b, k], [l, b, k], [l, t, k], [r, t, k], finish)
    face([l, b, k], [l, b, f], [l, t, f], [l, t, k], finish)
    face([r, b, f], [r, b, k], [r, t, k], [r, t, f], finish)
    face([l, t, f], [r, t, f], [r, t, k], [l, t, k], finish)
    face([l, b, k], [r, b, k], [r, b, f], [l, b, f], finish)
    if (contact) {
      // Invisible contact cap just inside the top face. It must not cast a
      // second shadow at a grazing angle or intersect the glazed surface.
      const cap = t - 0.014
      tri([l + 0.004, cap, f - 0.004], [r - 0.004, cap, f - 0.004], [r - 0.004, cap, k + 0.004], 4, 0.74)
      tri([l + 0.004, cap, f - 0.004], [r - 0.004, cap, k + 0.004], [l + 0.004, cap, k + 0.004], 4, 0.74)
    }
  }
  return { face, block }
}
