import { masonry, type Triangle } from './architecture'

// Stationary finishes occupy the fourth transit bank. The tower stands
// well behind the weir so the upper storeys clear the station skylight.
const concrete = 210,
  rib = 211,
  recess = 212,
  windows = 213,
  strip = 214,
  beacon = 215

export function citadel(tri: Triangle, x: number, floors: number, preview: boolean) {
  const { block } = masonry(tri)
  const pitch = 2.64
  const baseHeight = 10.52
  const top = baseHeight + pitch * floors
  const sides = [-1, 1]

  // Each tier sets back from the previous one. The narrow shaft rises
  // through a cantilevered operations room, leaving a slot open to sky.
  function shaft(cx: number, y: number, z: number, width: number, depth: number, bottom: number) {
    const mid = (y + bottom) * 0.5
    const h = y - bottom
    const front = z + depth * 0.5
    block(cx, mid, z, width, h, depth, concrete)
    block(cx, mid, front + 0.02, width * 0.46, h - 0.21, 0.08, recess)
    for (const side of sides) {
      block(cx + side * width * 0.31, mid, front + 0.1, width * 0.14, h + 0.05, 0.42, rib)
      block(cx + side * width * 0.19, mid, front + 0.07, 0.043, h - 0.28, 0.04, strip)
    }
  }

  function office(cx: number, y: number, z: number, w: number, d: number, h: number) {
    const front = z + d * 0.5
    block(cx, y, z, w, h, d, concrete)
    block(cx, y + h * 0.11, front, w - 0.47, h * 0.37, 0.076, windows)
    block(cx, y + h * 0.34, front + 0.06, w + 0.08, h * 0.11, 0.39, rib)
    block(cx, y - h * 0.36, front + 0.01, w - 0.11, h * 0.09, 0.03, recess)
    if (!preview) {
      for (const side of sides)
        block(cx + side * w * 0.5, y + h * 0.11, z, 0.044, h * 0.37, d - 0.48, windows)
    }
  }

  const upper = top + 2.2
  const lower = top - Math.max(1, Math.ceil(floors * 0.22)) * pitch
  shaft(x - 2.54, upper, -15.4, 3.96, 6.52, -2.75)
  shaft(x + 1.82, top + 0.45, -14.68, 2.25, 6.37, -3.3)
  block(x + 3.29, (lower - 3) * 0.5, -16.24, 2.12, lower + 3, 6.52, rib)
  block(x + 0.05, top - 0.16, -14.78, 3.57, 0.47, 1.86, rib)
  office(x - 0.31, top - 1.67, -15.04, 10.41, 9.03, 2.12)
  block(x - 0.31, top - 2.75, -10.64, 9.86, 0.062, 0.073, strip)
  for (let i = 0; i < floors - 1; i++) {
    const y = baseHeight + (i + 0.5) * pitch
    office(x - 3.85, y, -16.38, 4.4, 6.1, 2.43)
    if (y < lower) office(x + 3.88, y, -15.17, 3.86, 6.82, 2.48)
  }
  for (const offset of [-0.91, 0.61]) {
    const h = offset > 0 ? 2.92 : 1.52
    block(x - 2.54 + offset, upper + h / 2, -15.2, 0.088, h, 0.088, recess)
    block(x - 2.54 + offset, upper + h, -15.2, 0.16, 0.24, 0.16, beacon)
  }

  // Two low abutments carry the intake out to the face of the dam.
  // They keep the upstream opening at the same elevation as the lip.
  block(x, 1.69, -9.78, 4.8, 9.2, 7.12, concrete)
  for (const side of sides) {
    const levels = Math.max(1, Math.floor(floors * (side > 0 ? 0.44 : 0.31)))
    const h = baseHeight + levels * pitch
    const cx = x + side * 7.56
    block(cx, 3.41, -13.6, 10.38, 13.32, 8.16, rib)
    for (let i = 0; i < levels; i++)
      office(cx, baseHeight + (i + 0.5) * pitch, -13.6 - i * 0.48, 9.36 - i * 0.45, 7.81, pitch - 0.075)
    shaft(cx - side * 2.65, h + 1.48, -11.97, 2.5, 4.92, 8.68)
    block(x + side * 2.63, 5.72, -8.15, 0.51, 3.63, 8.16, rib)
    block(x + side * 2.6, 7.57, -8.15, 0.49, 0.079, 8.17, strip)
  }
  office(x, 9.42, -11.93, 11.81, 6.94, 2.24)
  block(x, 7.98, -7.35, 6.35, 1.06, 5.21, concrete)
  block(x, 7.49, -4.74, 5.57, 0.077, 0.093, strip)
}
