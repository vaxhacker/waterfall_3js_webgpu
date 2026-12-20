import type { Settings } from '../sim/settings'
import { masonry, type Triangle } from './architecture'

const tile = 100,
  concrete = 101,
  metal = 102,
  frame = 103,
  light = 104,
  arrow = 105,
  stripe = 106,
  glazed = 107
// Coordinates of the main waterfall at release. The weir sits just below
// the stream. An open hall keeps the real channel available behind it.
const axis = -0.72,
  start = -3.26
export function poolHall(s: Settings, tri: Triangle, preview = false) {
  if (!s.hallBays) return
  const { face, block } = masonry(tri)
  const bays = Math.round(s.hallBays),
    span = s.hallLength,
    roof = s.hallHeight,
    deck = s.hallDeck
  const width = s.hallWidth,
    pier = s.hallBeam,
    arc = Math.min((span - pier) * 0.63 * s.hallArch, roof - deck - 0.82)
  const aisles = Math.round(s.hallAisles)
  const wing = 2.5 + aisles * span,
    end = start + bays * span,
    middle = (start + end) / 2
  const extent = width + wing,
    length = bays * span
  const depth = 9
  function grounded(x: number, top: number, z: number, w: number, d: number, finish: number) {
    block(x, (top - depth) / 2, z, w, top + depth, d, finish, true)
  }
  // Seat the tile's recessed contact cap on the basin floor. Coplanar
  // tile and rock faces otherwise flash through the moving water.
  grounded(axis, -s.depth + 0.014, middle, extent * 2 + 0.2, length + 0.2, tile)
  if (s.hallBack) {
    if (!s.riverEnabled) {
      grounded(axis, 6.36, start - 1.22, extent * 2, 2.37, tile)
      block(axis, 6.354, start - 0.23, Math.min(width * 2, 8), 0.083, 0.65, metal)
      block(axis, 6.23, start - 0.004, Math.min(width * 2, 8), 0.17, 0.085, frame)
      block(axis, roof - 0.1, start - 1.5, extent * 2, 0.23, 3, concrete)
      block(axis, (roof + 6.2) / 2, start - 2.71, extent * 2, roof - 6.17, 0.32, frame)
      for (const side of [-1, 1]) {
        block(axis + side * (width + wing / 2), 6.46, start - 0.93, wing, 0.24, 1.8, concrete)
        block(axis + side * (width + wing / 2), roof - 0.28, start - 2.34, wing, 0.032, 0.1, light)
      }
    }
  } else {
    // The falling water emerges from a suspended supply header.
    block(axis, 6.63, start - 0.2, 2 * width, 0.23, 0.57, metal)
    block(axis, (roof + 6.69) / 2, start - 0.37, 2 * width, roof - 6.69, 0.15, concrete)
  }
  // A dark end gallery makes reverse views legible from the pool.
  block(axis, (roof - depth) / 2, end + 0.75, extent * 2, roof + depth, 0.2, concrete)
  const coverage = s.hallCeiling * extent
  for (const side of [-1, 1]) {
    const tank = axis + side * (width + wing / 2)
    grounded(tank, deck, middle, wing, length, tile)
    block(axis + side * (width + 0.018), deck - 0.046, middle, 0.097, 0.105, length, glazed)
    block(axis + side * extent, (roof - depth) / 2, middle, 0.26, roof + depth, length + 0.71, tile)
    block(axis + side * (extent - coverage / 2), roof + 0.17, middle, coverage, 0.34, length + 0.48, concrete)
    for (let j = 0; j <= aisles; j++) {
      const x = axis + side * (width + 0.24 + j * span)
      for (let i = 0; i <= bays; i++) {
        const z = start + i * span
        grounded(x, roof + 0.03, z, pier, pier, tile)
        block(x, deck + 0.13, z, pier + 0.113, 0.27, pier + 0.113, glazed)
        block(x, roof - 0.34, z, pier + 0.21, 0.36, pier + 0.18, concrete)
        if (i === bays) continue
        const zc = z + span / 2
        block(x, roof - 0.22, zc, pier, 0.44, span, concrete)
        if (arc > 0) {
          const steps = preview ? 6 : 16
          const radius = (span - pier) / 2
          const l = x - pier / 2,
            r = x + pier / 2
          const y = roof - 0.431,
            top = y + 0.006
          for (let step = 0; step < steps; step++) {
            const a = (Math.PI * step) / steps,
              b = (Math.PI * (step + 1)) / steps
            const za = zc - radius * Math.cos(a),
              zb = zc - radius * Math.cos(b)
            const ya = y - arc * (1 - Math.sin(a)),
              yb = y - arc * (1 - Math.sin(b))
            face([l, ya, za], [l, yb, zb], [l, top, zb], [l, top, za], tile)
            face([r, ya, za], [r, top, za], [r, top, zb], [r, yb, zb], tile)
            face([l, ya, za], [r, ya, za], [r, yb, zb], [l, yb, zb], tile)
          }
        }
        // A pair of inset tubes beneath a diffuser and a dark housing.
        const lamp = x + side * (j === aisles ? 1.07 : span * 0.5)
        const size = span * 0.48
        if (Math.abs(lamp - axis) > extent - coverage || j === 0) {
          const tx = j === 0 ? x - side * (pier * 0.5 + 0.065) : lamp
          const ty = roof - (j === 0 ? 0.68 : 0.132)
          block(tx, ty, zc, 0.36, 0.13, size + 0.12, frame)
          for (const sign of [-1, 1]) block(tx + sign * 0.077, ty - 0.072, zc, 0.069, 0.047, size, light)
        }
      }
    }
    for (let j = 0; j < s.hallRails; j++) {
      if ((j % 2 ? 1 : -1) !== side) continue
      const z = start + span * (0.53 + Math.floor(j / 2))
      if (z > end - 0.56) break
      const x = axis + side * (width - 0.25)
      for (const edge of [-1, 1]) {
        const p = z + edge * 0.334
        block(x, deck - 0.47, p, 0.062, 2.06, 0.062, metal)
        block(x + side * 0.26, deck + 0.56, p, 0.58, 0.062, 0.062, metal)
        block(x + side * 0.51, deck + 0.264, p, 0.062, 0.59, 0.062, metal)
      }
      for (let rung = 0; rung < 5; rung++) block(x, deck - 0.17 - rung * 0.287, z, 0.1, 0.048, 0.676, metal)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const z = start + i * span
    block(axis, roof - 0.15, z, extent * 2, 0.3, 0.27, concrete)
    if (i < s.hallSigns) {
      const x = axis + (i % 2 ? 1 : -1) * (width - 1.12),
        height = roof - 1.24
      block(x, height, z, 1.29, 0.53, 0.137, frame)
      block(x, height, z, 1.17, 0.434, 0.182, arrow)
      for (const dx of [-0.48, 0.48]) block(x + dx, height + 0.61, z, 0.025, 0.83, 0.025, metal)
    }
  }
  for (let i = 0; i < Math.min(bays * 2, s.hallStairs); i++) {
    const side = i % 2 ? 1 : -1
    const thread = Math.floor(i / 2)
    const z0 = start + (thread + 0.09) * span
    const x = axis + side * (width + Math.min(2.31, wing * 0.58))
    const w = Math.min(2.14, wing * 0.61),
      h = Math.min(s.hallStep, roof - deck - 0.8)
    const steps = Math.ceil(h / 0.179),
      d = (span * 0.72) / steps
    for (let step = 0; step < steps; step++) {
      const y = deck + (h * (step + 1)) / steps,
        z = z0 + (steps - step - 0.5) * d
      block(x, (deck + y) / 2, z, w, y - deck, d + 0.001, tile, true)
      block(x, y - 0.016, z + d * 0.47, w, 0.033, 0.042, stripe)
    }
    block(x, deck + h / 2, z0 - 0.27, w, h, 0.54, tile, true)
    block(x, deck + h + 0.91, z0 - 0.34, w * 0.57, 1.82, 0.085, frame)
    block(x, deck + h + 1.85, z0 - 0.275, w * 0.58, 0.04, 0.075, light)
  }
}
