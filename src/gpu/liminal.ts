import type { Settings } from '../sim/settings'
import { masonry, type Triangle } from './architecture'
import { rod, rotor, type Point } from './meridian-parts'

const tile = 100,
  concrete = 101,
  metal = 102,
  frame = 103,
  light = 104,
  arrow = 105,
  stripe = 106,
  glazed = 107,
  sluice = 108,
  tunnel = 109,
  cove = 110,
  sill = 111,
  bench = 112,
  door = 113
// Coordinates of the main waterfall at release. The weir sits just below
// the stream. An open hall keeps the real channel available behind it.
const axis = -0.72,
  start = -3.26

// Recess the spillway between two real passages. The water and the
// underground train both need room to run behind the front plane.
function headworks(s: Settings, tri: Triangle, wing: number, preview: boolean) {
  const { block, face } = masonry(tri)
  const { hallHeight: roof, hallDeck: deck, hallWidth: width, hallLength: span } = s
  const length = span * s.hallPassages
  const pier = Math.min(s.hallBeam, wing * 0.36)
  const opening = Math.min(wing - pier * 1.5, span - pier)
  const lintel = deck + Math.min(roof - deck - 0.48, 3.35 + s.hallArch * 1.62)
  const rise = Math.min(s.hallArch * opening * 0.51, lintel - deck - 1.9)
  const feed = s.hallBack && !s.riverEnabled
  const rails = s.trolleyCars && Math.abs(s.trolleyX) < width + 0.1 && Math.abs(s.trolleyX) > 3.2
  const half = rails ? Math.abs(s.trolleyX) - 1.39 : width
  const mouth = Math.min(2.85, half - 0.1)

  if (feed) {
    // The tray reaches under the turning sheet at y=6.48. Leave a
    // visible throat behind the lip, including under a low ceiling.
    block(axis, -1.32, start - 1.78, half * 2, 15.32, 2.78, tile, true)
    block(axis, 2.6, start - 0.335, half * 2 - 0.04, 7.12, 0.14, sluice)
    block(axis, 6.356, start - 0.93, mouth * 2, 0.115, 2.06, metal)
    block(axis, 6.216, start + 0.001, mouth * 2 + 0.08, 0.179, 0.16, frame)
    block(axis, 6.128, start + 0.025, mouth * 2 - 0.04, 0.036, 0.127, sill)
    block(axis, 6.84, start - 2.22, half * 2, 1.17, 0.26, tunnel)
    block(axis, 6.72, start - 2.06, mouth * 2 - 0.21, 0.056, 0.07, cove)
    const height = Math.min(roof, 7.26)
    block(axis, height + 0.19, start - 1.31, half * 2, 0.38, 2.82, concrete)
    block(axis, height + 0.02, start + 0.04, half * 2 + 0.03, 0.064, 0.16, glazed)
    if (s.hallCeiling === 1)
      block(axis, (roof + height) / 2, start - 0.64, half * 2, roof - height, 1.31, tile)
    for (const side of [-1, 1]) {
      const p = axis + side * half
      const w = half - mouth
      block(p - side * w * 0.5, 6.49, start - 0.87, w, 0.31, 1.85, tile)
      block(p - side * 0.12, 2.9, start - 0.19, 0.24, 6.74, 0.38, glazed)
      block(p - side * 0.12, 2.9, start + 0.02, 0.05, 6.67, 0.056, metal)
      if (w > 0.48) block(p - side * w * 0.5, (height + 6.4) * 0.5, start - 0.96, w, height - 6.4, 1.82, tile)
    }
  }
  for (const side of [-1, 1]) {
    const edge = axis + side * width
    const left = edge + side * pier * 0.5
    const x = left + side * opening * 0.5
    const wall = wing - opening - pier * 0.5
    const z = start - length * 0.5
    const midpoint = (roof + deck) * 0.5
    // Low piers and a repeated arch expose the whole depth of the
    // passage in reflection. Each vault also has an inner soffit.
    block(edge + side * wing * 0.5, (deck - 9) / 2, z, wing, deck + 9, length, tile, true)
    block(x, roof - 0.11, z, opening + 0.04, 0.24, length, tunnel)
    block(edge, (roof - 9) / 2, z, pier - 0.025, roof + 9, length, tunnel)
    block(left + side * (opening + wall * 0.5), midpoint, z, wall, roof - deck, length, tunnel)
    block(x, midpoint, start - length, opening + 0.18, roof - deck, 0.25, frame)
    for (let i = 0; i < s.hallPassages; i++) {
      const front = start - i * span + 0.018
      const rear = front - 0.48
      const y = lintel - 0.002
      block(x, (roof + lintel) / 2, (front + rear) * 0.5, opening + 0.02, roof - lintel, 0.48, tile)
      if (rise > 0.01) {
        const steps = preview ? 6 : 14
        for (let k = 0; k < steps; k++) {
          const a = (Math.PI * k) / steps,
            b = (Math.PI * (k + 1)) / steps
          const l = x - opening * 0.5 * Math.cos(a),
            r = x - opening * 0.5 * Math.cos(b)
          const yl = y - rise * (1 - Math.sin(a)),
            yr = y - rise * (1 - Math.sin(b))
          const top = lintel + 0.008
          face([l, yl, front], [r, yr, front], [r, top, front], [l, top, front], tile)
          face([l, yl, rear], [l, top, rear], [r, top, rear], [r, yr, rear], tunnel)
          face([l, yl, rear], [r, yr, rear], [r, yr, front], [l, yl, front], glazed)
        }
      }
      const shade = front - 0.36 * span
      block(x, lintel + 0.1, shade, opening + 0.064, 0.25, 0.28, frame)
      block(x, lintel - 0.06, shade, opening * 0.56, 0.08, 0.152, cove)
      for (const sign of [-1, 1]) {
        block(
          x + sign * (opening * 0.5 - 0.038),
          deck + 0.15,
          front - span * 0.5,
          0.095,
          0.29,
          span - 0.035,
          glazed,
        )
        if (!preview)
          block(
            x + sign * (opening * 0.5 - 0.025),
            deck + 1.09,
            front - span * 0.5,
            0.084,
            0.046,
            span - 0.022,
            metal,
          )
      }
    }
    if (feed && rails) {
      // Black reveals and a strip of warning light mark the rail tunnel.
      const w = width - half
      const center = edge - side * w * 0.5
      const depth = Math.max(length, 15)
      block(center, (roof - 9) / 2, start - depth, w, roof + 9, 0.32, tunnel)
      block(center, roof - 0.12, start - depth * 0.5, w, 0.24, depth, tunnel)
      block(axis + side * (half - 0.07), midpoint, start - depth * 0.5, 0.14, roof - deck, depth, tunnel)
      const track = side === Math.sign(s.trolleyX)
      const inverted = track === !!s.trolleyOverhead
      const h = track ? s.trolleyY : roof + deck - s.trolleyY
      const above = inverted ? h + 0.29 : h + 4.04
      const below = inverted ? h - 4.04 : h - 0.29
      if (!track && !s.trolleyTwin) {
        block(center, (roof - 9) / 2, start - 0.81, w, roof + 9, 0.56, tile, true)
      } else {
        block(center, (roof + above) * 0.5, start - 0.63, w, roof - above, 1.26, tile)
        block(center, (below - 9) * 0.5, start - 0.59, w, below + 9, 1.18, tile, true)
        block(center, above - 0.115, start - 0.03, w, 0.21, 0.19, glazed)
        block(center, above - 0.118, start + 0.07, w * 0.47, 0.055, 0.047, sill)
      }
    }
  }
}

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
  // The inner tubes can sit directly in the curved soffit when it
  // drops past both ends of the housing. Shallower arches need brackets.
  const tubeLength = span * 0.48
  const drop = arc * (1 - Math.sqrt(1 - Math.min(1, tubeLength / (span - pier)) ** 2))
  const recessed = drop > 0.21
  const depth = 9
  function grounded(x: number, top: number, z: number, w: number, d: number, finish: number) {
    block(x, (top - depth) / 2, z, w, top + depth, d, finish, true)
  }
  // Seat the tile's recessed contact cap on the basin floor. Coplanar
  // tile and rock faces otherwise flash through the moving water.
  grounded(axis, -s.depth + 0.014, middle, extent * 2 + 0.2, length + 0.2, tile)
  if (s.hallPassages) headworks(s, tri, wing, preview)
  if (s.hallBack && !s.hallPassages) {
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
  } else if (!s.hallBack) {
    // The falling water emerges from a suspended supply header.
    block(axis, 6.63, start - 0.2, 2 * width, 0.23, 0.57, metal)
    block(axis, (roof + 6.69) / 2, start - 0.37, 2 * width, roof - 6.69, 0.15, concrete)
  }
  // A dark end gallery makes reverse views legible from the pool.
  block(axis, (roof - depth) / 2, end + 0.75, extent * 2, roof + depth, 0.2, concrete)
  const coverage = s.hallCeiling * extent
  const aperture = extent - coverage
  if (s.hallSlats && aperture > 0.12) {
    // An open, double-depth skylight casts the rhythm of the building
    // onto the receiving pool. The curb closes the top of the weir.
    const sillHeight = Math.min(1.31, aperture * 0.39)
    const edge = roof + sillHeight
    block(axis, roof + sillHeight * 0.5, start, aperture * 2 + 0.51, sillHeight, 0.79, tile)
    if (s.hallBack && s.hallPassages && !s.riverEnabled) {
      const h = roof - 7.5
      block(axis, roof - h * 0.5, start - 0.22, width * 2, h, 0.61, tile)
    }
    for (const side of [-1, 1])
      block(axis + side * aperture, roof + sillHeight * 0.5, middle, 0.32, sillHeight, length + 0.45, tile)
    const cells = Math.min(s.hallSlats, Math.ceil(aperture / 0.45))
    for (let j = 1; j < cells; j++) {
      const x = axis + aperture * ((2 * j) / cells - 1)
      block(x, edge - 0.123, middle, 0.112, 0.23, length, metal)
      block(x, edge - 0.268, middle, 0.155, 0.061, length, frame)
    }
    for (let i = 0; i <= bays; i++) {
      const z = start + i * span
      block(axis, edge - 0.26, z, aperture * 2 + 0.36, 0.56, 0.22, concrete)
      block(axis, edge - 0.54, z, aperture * 2 + 0.28, 0.052, 0.31, glazed)
    }
  }
  for (const side of [-1, 1]) {
    const tank = axis + side * (width + wing / 2)
    grounded(tank, deck, middle, wing, length, tile)
    block(axis + side * (width + 0.018), deck - 0.046, middle, 0.097, 0.105, length, glazed)
    if (s.hallPassages) {
      // Drain grille and a narrow strip of tactile paving, both set back
      // from the coping rather than printed over its leading edge.
      block(axis + side * (width + 0.14), deck + 0.003, middle, 0.083, 0.017, length - 0.06, frame)
      block(
        axis + side * (width + 0.32),
        deck + 0.004,
        middle,
        0.18,
        0.016,
        length - 0.08,
        s.hallSigns || s.trolleyCars ? stripe : glazed,
      )
    }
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
        if (Math.abs(lamp - axis) > extent - coverage || j === 0) {
          const tx = j === 0 ? x - side * (pier * 0.5 + 0.065) : lamp
          const ty = roof - (j === 0 ? 0.68 : 0.132)
          block(tx, ty, zc, 0.36, 0.13, tubeLength + 0.12, frame)
          for (const sign of [-1, 1]) {
            block(tx + sign * 0.077, ty - 0.072, zc, 0.069, 0.047, tubeLength, light)
            const rail = zc + sign * tubeLength * 0.37
            if (j > 0) block(tx, roof - 0.034, rail, 0.21, 0.11, 0.074, metal)
            else if (!recessed) block(tx + side * 0.102, roof - 0.508, rail, 0.17, 0.285, 0.071, metal)
          }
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
        const draw = rotor(tri, 5.125)
        let point: Point = [x, deck - 1.53, p]
        const steps = preview ? 4 : 12
        for (let k = 0; k <= steps; k++) {
          const a = (Math.PI * k) / steps
          const next: Point = [x + side * 0.313 * (1 - Math.cos(a)), deck + 0.36 + Math.sin(a) * 0.313, p]
          rod(draw, point, next, 0.034, metal)
          point = next
        }
        rod(draw, point, [point[0], deck, p], 0.034, metal)
        block(point[0], deck + 0.027, p, 0.14, 0.055, 0.14, frame)
      }
      for (let rung = 0; rung < 5; rung++) block(x, deck - 0.17 - rung * 0.287, z, 0.1, 0.048, 0.676, metal)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const z = start + i * span
    if (coverage < extent && s.hallPassages) {
      for (const side of [-1, 1]) {
        const reach = Math.max(coverage, wing + 0.1)
        block(axis + side * (extent - reach * 0.5), roof - 0.15, z, reach, 0.3, 0.27, concrete)
      }
    } else block(axis, roof - 0.15, z, extent * 2, 0.3, 0.27, concrete)
    if (i < s.hallSigns) {
      const x = axis + (i % 2 ? 1 : -1) * (width - 1.12),
        height = roof - 1.24
      block(x, height, z, 1.29, 0.53, 0.137, frame)
      block(x, height, z, 1.17, 0.434, 0.182, arrow)
      for (const dx of [-0.48, 0.48]) block(x + dx, height + 0.61, z, 0.025, 0.83, 0.025, metal)
      if (s.hallPassages && s.hallCeiling < 1) block(x, roof - 0.16, z, 2.92, 0.24, 0.19, concrete)
      if (!s.hallStairs && i < bays) {
        const side = i % 2 ? 1 : -1
        const bx = axis + side * (width + 1.09),
          bz = z + span * 0.5
        const size = Math.min(2.47, span - pier - 0.24)
        for (const dir of [-1, 1]) {
          block(bx, deck + 0.198, bz + dir * size * 0.34, 0.44, 0.39, 0.087, frame)
          block(bx, deck + 0.019, bz + dir * size * 0.34, 0.57, 0.055, 0.14, metal)
          block(bx + side * 0.207, deck + 0.58, bz + dir * size * 0.34, 0.067, 0.51, 0.054, metal)
        }
        for (let j = 0; j < 3; j++)
          block(bx + side * (j - 1) * 0.165, deck + 0.419, bz, 0.153, 0.061, size, bench)
        block(bx + side * 0.193, deck + 0.75, bz, 0.076, 0.24, size, bench)
      }
    }
  }
  for (let i = 0; i < Math.min(bays * 2, s.hallStairs); i++) {
    const side = i % 2 ? 1 : -1
    const thread = Math.floor(i / 2)
    const z0 = start + (thread + 0.16) * span
    const aisle = Math.min(span, wing - 0.24)
    const x = axis + side * (width + 0.24 + aisle * 0.5)
    const w = Math.min(2.24, aisle * 0.68, aisle - pier),
      h = Math.min(s.hallStep, roof - deck - 2.32)
    const steps = Math.ceil(h / 0.179),
      d = (span * 0.72) / steps
    for (let step = 0; step < steps; step++) {
      const y = deck + (h * (step + 1)) / steps,
        z = z0 + (steps - step - 0.5) * d
      block(x, (deck + y) / 2, z, w, y - deck, d, tile, true)
      block(x, y - 0.016, z + d * 0.47, w, 0.033, 0.042, stripe)
    }
    const landing = deck + h
    block(x, deck + h * 0.5, z0 - 0.37, w, h, 0.74, tile, true)
    // The door sits inside a masonry return, with continuous stringers
    // at both sides of the flight and the lowest tread in the flood.
    block(x, (roof + deck) * 0.5, z0 - 0.752, w + 0.14, roof - deck, 0.34, tile)
    block(x, landing + 0.97, z0 - 0.541, w * 0.66, 1.94, 0.092, frame)
    for (const sign of [-1, 1]) {
      block(x + sign * w * 0.149, landing + 0.93, z0 - 0.489, w * 0.292, 1.85, 0.017, door)
      const post = x + sign * (w * 0.5 - 0.081)
      const draw = rotor(tri, 5.125)
      const p: Point = [post, landing + 0.85, z0 + d * 0.47]
      const q: Point = [post, deck + 0.85 + h / steps, z0 + (steps - 0.53) * d]
      rod(draw, p, q, 0.037, metal)
      rod(draw, [post, p[1], z0 - 0.58], p, 0.037, metal)
      for (const j of steps === 2 ? [0, 1] : [0, Math.floor(steps * 0.5), steps - 1]) {
        const z = z0 + (j + 0.47) * d
        const y = landing - (h * j) / steps
        rod(draw, [post, y, z], [post, y + 0.85, z], 0.029, metal)
      }
    }
    block(x, landing + 1.984, z0 - 0.52, w * 0.7, 0.098, 0.23, frame)
    block(x, landing + 1.987, z0 - 0.391, w * 0.62, 0.06, 0.047, light)
  }
}
