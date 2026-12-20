import { skyService } from '../sim/foundry'
import type { Settings } from '../sim/settings'
import type { Point } from './architecture'
import type { Yard } from './foundry'

// The waterline and the centre of the hydraulic model stay at world y=0
// and x=-.72. Only the floors on each side of the channel are suspended.
const axis = -0.72
const sides = [-1, 1] as const
const tau = 2 * Math.PI
const footing = 0,
  masonry = 32,
  grate = 34,
  iron = 35,
  rail = 37,
  cable = 39
const amber = 46,
  beacon = 48,
  vent = 53
const porcelain = 56,
  copper = 57,
  enamel = 58,
  oxide = 59,
  patina = 60
const glass = 61,
  canal = 62,
  lantern = 63
const train = 88,
  carriage = 89,
  roof = 90,
  headlamp = 91,
  crate = 92,
  strap = 93,
  rope = 94
const channel = 95,
  portLight = 96,
  liner = 97,
  mesh = 98,
  flat = 99

// Revolved cross sections are shared by the piers, domed lanterns and
// tapered islands. The finish on a row belongs to the belt above it.
type Profile = [height: number, radius: number, material: number][]
function turn(yard: Yard, x: number, y: number, z: number, n: number, profile: Profile) {
  const at = (i: number, [h, r]: Profile[number]): Point => [
    x + r * Math.sin((i * tau) / n),
    y + h,
    z + r * Math.cos((i * tau) / n),
  ]
  for (const [j, a] of profile.entries()) {
    const b = profile[j + 1]
    if (!b) break
    for (let i = 0; i < n; i++) yard.face(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), a[2])
  }
}

// A four-centre tank with two semicircular shoulders. The interior face
// and the matching collision cap meet just inside the coping. The bottom
// is closed even when the player looks up from below the cloud deck.
function tank(yard: Yard, s: Settings) {
  const { box, face, rod, preview } = yard
  const front = skyService(s, 0)[0]
  const back = -3.9,
    half = s.cityChannel + 0.63,
    curve = 2.35
  const floor = -s.depth,
    n = preview ? 6 : 12
  // Coordinates on a common offset curve let a thin brass rim follow the
  // full perimeter, including the transitions to the straight sections.
  const rim = (i: number, y: number, offset: number): Point => {
    const corner = Math.floor(i / (n + 1)) % 4
    const a = (corner + (i % (n + 1)) / n) * Math.PI * 0.5
    const cx = axis + (corner < 2 ? 1 : -1) * (half - curve)
    const cz = corner === 0 || corner === 3 ? front - curve : back + curve
    return [cx + (curve + offset) * Math.sin(a), y, cz + (curve + offset) * Math.cos(a)]
  }
  const profile: Profile = [
    [floor, 0, liner],
    [0.18, 0, copper],
    [0.24, -0.046, porcelain],
    [0.32, -0.052, porcelain],
    [0.32, 0.45, copper],
    [0.22, 0.53, enamel],
    [-0.07, 0.52, copper],
    [-0.12, 0.53, porcelain],
    [-0.26, 0.46, enamel],
    [floor + 0.14, 0.04, copper],
    [floor - 0.22, -0.88, enamel],
  ]
  for (let i = 0; i < (n + 1) * 4; i++) {
    for (const [j, [h, a, f]] of profile.entries()) {
      const next = profile[j + 1]
      if (!next) break
      const [top, b] = next
      face(rim(i, h, a), rim(i, top, b), rim(i + 1, top, b), rim(i + 1, h, a), f)
    }
    face(rim(i, 0.15, 0.02), rim(i + 1, 0.15, 0.02), rim(i + 1, 0.15, 0.41), rim(i, 0.15, 0.41), footing)
    const center: Point = [axis, floor, 0]
    const keel: Point = [axis, floor - 0.22, 0]
    yard.cap(center, rim(i, floor, 0), rim(i + 1, floor, 0), liner)
    yard.cap(keel, rim(i + 1, floor - 0.22, -0.88), rim(i, floor - 0.22, -0.88), enamel)
    if ((i % (n + 1)) % (n / 3) === 0) {
      rod(rim(i, -0.07, 0.54), rim(i, floor + 0.12, 0.08), 0.1, porcelain, 6)
      rod(rim(i, 0.32, 0.23), rim(i, 0.43, 0.23), 0.083, portLight, 6, true)
    }
  }
  // Leave the walkway low. Box-section ribs continue the curve of the
  // inner wall under the keel and isolate the bolted inspection panels.
  const flatWidth = half - curve
  const step = flatWidth / 3.5
  for (let j = -3; j <= 3; j++) {
    const x = axis + j * step
    const tone = j === 2 ? patina : iron
    box(x, -0.47, front + 0.467, step * 0.43, 0.179, 0.039, tone)
    box(x, -0.47, front + 0.514, step * 0.34, 0.064, 0.031, j === 0 ? portLight : vent)
    if (!preview)
      for (const edge of sides) {
        rod(
          [x + edge * step * 0.433, -0.14, front + 0.537],
          [x + edge * step * 0.405, floor + 0.11, front + 0.066],
          0.046,
          copper,
          5,
        )
        box(x + edge * step * 0.382, -0.45, front + 0.54, 0.031, 0.039, 0.032, rail)
      }
  }
  // Low return grilles on the right draw the surface current along the rim.
  const inlet = axis + half - 0.13
  const z = front - 2.7
  box(inlet, 0.14, z, 0.18, 0.36, 0.92, enamel)
  box(inlet - 0.06, 0.52, z, 0.27, 0.039, 0.98, copper)
  for (let j = -5; j <= 5; j++) box(inlet - 0.197, 0.12, z + j * 0.157, 0.03, 0.23, 0.018, rail)
  for (const sign of sides) {
    const x = axis + sign * (half + 0.4)
    const steps = sign === 1 ? 6 : 4
    const length = Math.min(3.36, front - 0.89)
    for (let i = 0; i < steps; i++) {
      const z = -1.55 + (length * i) / steps
      box(x, 0.27 + i * 0.105, z, 0.53, 0.078, (0.5 * length) / steps, porcelain)
      box(x + sign * 0.45, 0.54 + i * 0.105, z, 0.026, 0.27, 0.026, patina)
      if (i)
        rod(
          [x + sign * 0.45, 0.698 + i * 0.105, z - length / steps],
          [x + sign * 0.45, 0.803 + i * 0.105, z],
          0.035,
          copper,
          5,
        )
    }
    box(x, 0.23, -1.55 + 0.5 * length, 0.5, 0.23, 0.47 * length, enamel)
    for (let k = 0; k < 3; k++) {
      const t = -0.94 + (k * (front - 1.74)) / 2
      box(x, 0.37, t, 0.15, 0.056, 0.23, copper)
      box(x, 0.54, t, 0.075, 0.14, 0.085, enamel)
      box(x, 0.68, t, 0.14, 0.036, 0.14, copper)
    }
  }
}

// A seed for each bay, independent of roof tessellation, preview and the
// number of islands in the skyline.
function randomAt(seed: number, bay: number) {
  let a = Math.imul(bay + 13, 0x9e3779b1) ^ Math.imul(seed + 37, 0x85ebca6b)
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0
    return a / 4294967296
  }
}

function crown(yard: Yard, x: number, y: number, z: number, w: number, f: number) {
  turn(yard, x, y, z, yard.preview ? 10 : 18, [
    [0, w, porcelain],
    [0.08 * w, w, lantern],
    [0.23 * w, 0.92 * w, copper],
    [0.29 * w, 1.06 * w, f],
    [0.55 * w, 0.91 * w, f],
    [0.78 * w, 0.63 * w, f],
    [0.92 * w, 0.24 * w, copper],
    [0.98 * w, 0.17 * w, copper],
    [1.4 * w, 0.02 * w, copper],
  ])
  yard.box(x, y + 1.42 * w, z, 0.047, 0.069, 0.047, beacon)
}

function islands(yard: Yard, s: Settings) {
  const { box, rod, preview } = yard
  for (let i = 0; i < Math.round(s.cityTowers); i++) {
    const rand = randomAt(s.citySeed, i)
    const row = Math.floor(i / 8),
      bay = Math.floor((i % 8) / 2),
      side = i % 2 ? 1 : -1
    const near = row === 0
    const spacing = 8.2 * s.citySpread
    const cross = near ? 0.5 * s.cityOpenSpan + 5.1 : (row % 2 ? 1.4 : 4.5) - (row > 1 ? 4 : 0)
    const x = axis + side * (cross + (bay + 0.34 * rand()) * spacing) * (1 + 0.18 * row)
    const z = -11.5 - s.citySetback - row * 11.1 - rand() * 5.4
    const r = (1.42 + 1.35 * rand()) * Math.sqrt(s.citySpread)
    const y = -0.83 + s.cityLift * (0.46 + 0.88 * rand()) - 0.87 * row
    const h = (6 + rand() * 13 + row * 1.21) * s.cityHeight
    const tw = r * (0.67 + 0.21 * rand())
    const n = near && !preview ? 20 : row < 2 ? 12 : 7
    const tone = i % 3 === 1 ? copper : patina
    // A tapered nacelle and deep rim throw a shadow across the hanging
    // struts. The lift ring remains visible between the keels.
    turn(yard, x, y, z, n, [
      [-1.38 * r, 0.07 * r, copper],
      [-1.13 * r, 0.23 * r, enamel],
      [-0.87 * r, 0.34 * r, portLight],
      [-0.82 * r, 0.41 * r, enamel],
      [-0.42 * r, r, porcelain],
      [-0.18 * r, 1.29 * r, copper],
      [-0.14 * r, 1.36 * r, enamel],
      [0, 1.36 * r, porcelain],
      [0.06 * r, 1.33 * r, porcelain],
      [0.06 * r, 0.03, porcelain],
    ])
    if (near || (!preview && row < 3)) {
      for (let j = 0; j < 8; j++) {
        const dx = Math.sin((tau * j) / 8) * r,
          dz = Math.cos((tau * j) / 8) * r
        rod(
          [x + dx * 0.24, y - 1.13 * r, z + dz * 0.24],
          [x + dx * 1.28, y - 0.17 * r, z + dz * 1.28],
          0.08,
          porcelain,
          5,
        )
      }
      const annex = x + side * 0.83 * r
      box(annex, y + h * 0.18, z, r * 0.29, h * 0.18, r * 0.32, flat)
      box(annex, y + h * 0.36, z, r * 0.34, 0.12, r * 0.35, porcelain)
      box(annex, y + h * 0.36 + 0.39, z, r * 0.19, 0.32, r * 0.18, patina, 0.04, 0.05)
    }
    // Alternate terraced office blocks and fluted round observation towers.
    if (i % 4 === 3 || i % 5 === 2) {
      box(x, y + h * 0.35, z, tw, h * 0.35, tw * 0.71, flat)
      box(x, y + h * 0.7, z, tw + 0.17, 0.18, tw * 0.74, porcelain)
      box(x, y + h * 0.845, z, tw * 0.75, h * 0.155, tw * 0.64, glass)
      box(x, y + h, z, tw * 0.76, 0.13, tw * 0.7, tone)
      box(x, y + h + 0.67, z, 0.045, 0.67, 0.044, rail)
      for (const edge of sides)
        box(x + edge * tw * 0.85, y + h * 0.38, z + tw * 0.71, 0.11, h * 0.38, 0.14, porcelain)
    } else {
      turn(yard, x, y, z, n, [
        [0, tw, glass],
        [0.54 * h, tw * 0.88, porcelain],
        [0.54 * h + 0.22, tw, enamel],
        [0.54 * h + 0.44, tw * 0.94, glass],
        [h - 0.7, tw * 0.66, porcelain],
        [h - 0.53, tw * 0.82, lantern],
        [h - 0.19, tw * 0.82, copper],
        [h, tw * 0.84, porcelain],
        [h, 0.03, porcelain],
      ])
      if (near || (!preview && row < 3)) {
        for (let j = 0; j < 7; j++) {
          const dx = Math.sin((tau * j) / 7) * tw,
            dz = Math.cos((tau * j) / 7) * tw
          rod([x + dx, y, z + dz], [x + dx * 0.69, y + h - 0.43, z + dz * 0.69], 0.092, porcelain, 5)
        }
      }
      if (i % 3 !== 0) crown(yard, x, y + h, z, 0.68 * tw, tone)
      else {
        box(x, y + h + 0.54 * tw, z, 0.42 * tw, 0.54 * tw, 0.42 * tw, patina, 0.14, 0.14)
        box(x, y + h + 1.09 * tw + 1, z, 0.043, 1, 0.043, copper)
      }
    }
    if ((near || row === 1) && i % 3 !== 1) {
      // A cluster shares one island and its perimeter catwalk. Vary
      // service-turret heights independently of the main spire.
      for (const sign of sides) {
        const tx = x + sign * 0.81 * r,
          tz = z + 0.54 * r
        const height = h * (0.25 + 0.34 * rand())
        const radius = r * (0.16 + 0.18 * rand())
        turn(yard, tx, y, tz, preview ? 6 : 9, [
          [0, radius, flat],
          [height * 0.77, radius, porcelain],
          [height * 0.78 + 0.09, radius * 1.15, glass],
          [height, radius * 0.96, patina],
          [height + radius * 0.43, radius * 0.84, copper],
          [height + 1.1 * radius, 0.034, copper],
        ])
        if (!preview) {
          box(tx, y + height + radius + 0.61, tz, 0.035, 0.64, 0.039, iron)
          box(tx, y + height + radius + 1.31, tz, 0.051, 0.069, 0.05, beacon)
        }
      }
    }
    if (!preview && near) {
      const u = x - side * 1.12 * r
      box(u, y - 1.1, z, 0.096, 1.11, 0.088, iron)
      box(u, y - 2.26, z, 0.072, 0.108, 0.076, amber)
    }
  }
}

// Split, shallow copper vaults admit a strip of low sun along the stairs.
function canopy(yard: Yard, x: number, y: number, z: number, w: number, d: number) {
  const { box, rod, face } = yard
  for (const side of sides) {
    const l = x + side * 0.39,
      r = x + side * w
    const point = (u: number, t: number, dy = 0): Point => [
      l + (r - l) * u,
      y + dy + 0.57 * Math.sin(Math.PI * u) + 0.22 * (1 - u),
      z + d * t,
    ]
    for (let i = 0; i < 9; i++) {
      const a = i / 9,
        b = (i + 1) / 9
      const left = side > 0 ? a : b,
        right = side > 0 ? b : a
      face(point(left, 1), point(right, 1), point(right, -1), point(left, -1), copper)
      face(
        point(left, -1, -0.12),
        point(right, -1, -0.12),
        point(right, 1, -0.12),
        point(left, 1, -0.12),
        enamel,
      )
      for (const t of sides) {
        face(point(a, t, -0.13), point(b, t, -0.13), point(b, t), point(a, t), porcelain)
        if (!yard.preview) rod(point(a, t, -0.14), point(b, t, -0.14), 0.026, copper, 4)
      }
      if (i % 3 === 0) rod(point(a, 1), point(a, -1), 0.047, patina, 5)
    }
    for (const t of sides) {
      const u = x + side * (w - 0.49),
        v = z + t * (d - 0.45)
      box(u, y - 1.14, v, 0.075, 1.29, 0.078, patina)
      rod([u, y - 0.62, v], [u - side * 0.81, y + 0.24, v], 0.057, copper, 5)
      rod([u, y + 0.08, v], [l, y + 0.14, v], 0.07, iron, 5)
      box(u, y - 0.76, v, 0.105, 0.18, 0.11, lantern)
    }
  }
}

function porter(yard: Yard, x: number, y: number, z: number) {
  const { box, rod } = yard
  for (const k of sides) {
    rod([x + 0.16 * k, y + 0.05, z + 0.08 * k], [x + 0.089 * k, y + 0.79, z], 0.079, enamel, 5)
    rod([x + 0.18 * k, y + 1.25, z], [x + 0.24 * k, y + 0.88, z + 0.11], 0.063, oxide, 5)
  }
  box(x, y + 1, z, 0.16, 0.31, 0.118, oxide, 0.205, 0.127)
  box(x, y + 1.12, z, 0.205, 0.044, 0.133, porcelain)
  box(x, y + 1.47, z, 0.123, 0.147, 0.11, copper)
  box(x, y + 1.62, z, 0.17, 0.054, 0.149, oxide, 0.117, 0.128)
}

function customs(yard: Yard, pier: number) {
  const { box, rod, preview } = yard
  const z = -4.12,
    x = axis - pier - 2.91,
    deck = 6.77
  // Recess the hoist between two shuttered freight bays and the open gate.
  box(x, deck - 0.28, z, 3.15, 0.26, 2.5, enamel)
  box(x, deck - 0.09, z, 3.23, 0.09, 2.62, porcelain)
  // The warehouse bears on the pier cap and two cantilevers. Keep the
  // gallery roof clear of the trusses and the hoist cables.
  box(x + 2.03, deck - 0.81, z, 0.89, 0.36, 1.67, patina, 1.09, 2.03)
  for (const edge of sides) {
    const brace = z + 1.42 * edge
    rod([x + 2.03, 4.76, brace], [x - 1.81, deck - 0.49, brace], 0.13, copper, 7)
    box(x + 0.25, deck - 0.56, brace, 2.56, 0.097, 0.14, iron)
  }
  box(x, deck + 1.13, z - 1.46, 3, 1.14, 0.81, enamel, 2.84, 0.76, 0.16)
  for (let j = 0; j < 3; j++) {
    const cx = x + (j - 1) * 1.9
    box(cx, deck + 1.03, z - 0.58, 0.84, 1.04, 0.1, copper)
    box(cx, deck + 0.95, z - 0.43, 0.74, 0.95, 0.07, j === 2 ? lantern : vent)
    box(cx, deck + 2.19, z - 0.41, 0.74, 0.081, 0.11, lantern)
    if (j !== 2) box(cx, deck + 0.26, z - 0.33, 0.27, 0.046, 0.038, porcelain)
    if (!preview) for (const sign of sides) box(cx + 0.74 * sign, deck + 1, z - 0.31, 0.045, 1, 0.057, iron)
  }
  canopy(yard, x, deck + 2.46, z, 3.66, 2.63)
  // A split landing steps down to the old service gallery. The flights
  // start outside the warehouse slab, leaving an actual stair opening.
  const rise = 0.143
  for (let i = 0; i < 12; i++) {
    const dz = z + 2.48 + 0.21 * i
    box(x - 1.63, deck - 0.066 - rise * i, dz, 0.663, 0.074, 0.126, porcelain)
    if (i % 3 === 0)
      for (const edge of sides)
        box(x - 1.63 + edge * 0.61, deck + 0.27 - rise * i, dz, 0.029, 0.31, 0.031, patina)
  }
  for (const edge of sides) {
    const u = x - 1.63 + edge * 0.61
    rod([u, deck + 0.58, z + 2.48], [u, deck + 0.58 - rise * 11, z + 4.79], 0.042, copper, 6)
    rod([u, deck - 0.18, z + 2.44], [u, deck - 0.18 - rise * 11, z + 4.79], 0.097, patina, 5)
  }
  // Return the landing to the balcony below the shuttered bays.
  const landing = deck - 0.27 - 11 * rise
  box(x - 1.63, landing, z + 5.03, 1.23, 0.19, 0.54, enamel)
  box(x - 2.63, landing, z + 3.47, 0.41, 0.19, 1.62, enamel)
  box(x - 2.63, landing + 0.19, z + 3.47, 0.42, 0.038, 1.62, porcelain)
  box(x - 2.63, landing - 0.27, z + 1.8, 0.47, 0.31, 0.39, patina)
  box(x - 2.97, landing + 0.73, z + 3.51, 0.037, 0.041, 1.71, copper)
  for (const dz of [2.02, 3.63, 5.13]) box(x - 2.97, landing + 0.45, z + dz, 0.039, 0.29, 0.039, iron)
  box(x - 1.67, landing + 0.76, z + 5.46, 1.25, 0.041, 0.04, copper)
  for (const end of sides) box(x - 1.67 + end * 1.22, landing + 0.45, z + 5.46, 0.045, 0.31, 0.043, iron)
  rod([x - 1.63, deck - 0.55 - 11 * rise, z + 5.02], [x - 0.7, deck - 2.51, z + 1.24], 0.139, copper)
  box(x - 2.84, deck + 0.37, z + 2.57, 0.4, 0.034, 0.039, patina)
  box(x - 0.19, deck + 0.37, z + 2.57, 0.81, 0.034, 0.039, patina)
  for (const end of [-3.17, -2.48, -0.96, 0.54])
    box(x + end, deck + 0.186, z + 2.57, 0.024, 0.184, 0.022, copper)
  porter(yard, x + 2.03, deck, z + 1.63)
  const hoist = x + 1.19,
    gate = z + 3.14
  box(hoist, deck + 1.46, z + 1.34, 0.105, 1.47, 0.11, patina)
  box(hoist, deck + 2.91, z + 2.24, 0.12, 0.128, 1.4, oxide)
  rod([hoist, deck + 1.64, z + 1.34], [hoist, deck + 2.91, z + 3.23], 0.081, copper)
  rod([hoist - 0.18, deck + 2.76, gate], [hoist + 0.18, deck + 2.76, gate], 0.16, iron, 10, true)
  for (const side of sides) {
    box(hoist + 0.29 * side, 5.6, gate, 0.03, 3.97, 0.03, rope)
    box(hoist + 0.31 * side, 1.27, gate, 0.054, 0.51, 0.544, strap)
  }
  box(hoist, 1.27, gate, 0.586, 0.47, 0.498, crate)
  box(hoist, 1.27, gate + 0.508, 0.16, 0.078, 0.015, strap)
  box(hoist, 1.74, gate, 0.59, 0.059, 0.55, strap)
  box(hoist, 0.62, gate, 0.81, 0.14, 0.74, porcelain)
  // A moored freight scow beside the sheltered berth.
  const berth = x + 3.72
  box(berth, 6.49, -7.7, 0.87, 0.2, 3.48, enamel)
  box(berth, 6.675, -7.7, 0.72, 0.04, 3.21, canal)
  box(berth, 6.76, -7.1, 0.49, 0.18, 1.59, copper, 0.55, 1.25)
  box(berth, 7.06, -7.45, 0.44, 0.21, 0.7, oxide)
  box(berth, 7.31, -7.48, 0.46, 0.07, 0.74, porcelain)
  if (!preview) {
    box(berth, 7.86, -7.46, 0.022, 0.58, 0.031, rail)
    box(berth + 0.26, 8.25, -7.46, 0.23, 0.136, 0.026, oxide)
  }
  // A skyline landmark above the port office.
  const watch = x - 2.17
  turn(yard, watch, deck, -6.48, 12, [
    [0, 1.32, porcelain],
    [3.17, 1.13, glass],
    [4.13, 1.25, copper],
    [4.31, 1.25, copper],
  ])
  crown(yard, watch, deck + 4.31, -6.48, 1.27, patina)
}

function viaduct(yard: Yard, s: Settings, pier: number) {
  const { box, rod, preview } = yard
  const y = s.cityBridge,
    z = -8.36,
    station = axis + pier + 3.05
  box(axis, y - 0.36, z, 45, 0.27, 0.83, porcelain)
  box(axis, y - 0.26, z + 0.87, 45, 0.082, 0.055, copper)
  for (const sign of sides) {
    const x = axis + sign * (pier + 0.65)
    const lower = Math.min(s.outfallHeight - 0.43, y - 1.01)
    box(x, (y + lower) * 0.5, z, 0.51, (y - lower) * 0.5, 0.7, patina, 1.14, 0.92)
    // The bridge shoe has a wet footing in the crescent, a sealing
    // collar at the waterline and a corbel under each rail.
    box(x, y - 0.79, z, 1.24, 0.12, 0.99, copper)
    box(x, s.outfallHeight + 0.29, z, 0.98, 0.12, 0.91, porcelain)
    const base = axis + sign * (pier + 8.43)
    box(base, y + 0.92, z - 0.7, 0.056, 1.82, 0.05, patina)
    box(base, y + 2.71, z - 0.19, 0.058, 0.053, 0.73, copper)
    box(base, y + 2.77, z + 0.52, 0.091, 0.081, 0.08, beacon)
    if (!preview) {
      // Current collectors stand outside the clear span.
      for (let i = 0; i < 8; i++) {
        const c = (t: number): Point => [base + sign * t * 12.75, y + 2.64 - 0.72 * t * (1 - t), z + 0.42]
        rod(c(i / 8), c((i + 1) / 8), 0.062, iron, 5)
      }
      box(base + sign * 12.75, y + 0.92, z + 0.42, 0.061, 1.82, 0.05, patina)
    }
    for (const edge of sides)
      rod([x, y - 2, z + edge * 0.57], [x + sign * 3.26, y - 0.45, z + edge * 0.57], 0.144, porcelain, 6)
    box(axis, y - 0.01, z + 0.46 * sign, 45, 0.061, 0.054, iron)
  }
  for (let j = -9; j <= 9; j++) {
    const x = axis + j * 3.75
    box(x, y - 0.38, z + 0.96, 0.19, 0.19, 0.059, enamel)
    box(x, y - 0.33, z + 1.02, 0.084, 0.083, 0.027, lantern)
  }
  // A perforated girder terminates in a station vestibule. Its stairs
  // bridge the change in height down to the maintenance gallery.
  box(axis, y - 0.79, z, pier + 0.65, 0.056, 0.063, copper)
  for (let i = -5; i <= 5; i++) {
    const x = axis + i * pier * 0.18
    rod([x, y - 0.47, z + 0.52], [x + pier * 0.09, y - 0.92, z + 0.52], 0.049, patina, 5)
    rod([x + pier * 0.09, y - 0.92, z + 0.52], [x + pier * 0.18, y - 0.47, z + 0.52], 0.049, patina, 5)
  }
  box(axis, y - 0.93, z + 0.52, pier + 0.69, 0.061, 0.078, copper)
  box(station, y - 0.12, z, 4.27, 0.16, 2.05, patina)
  box(station, y + 0.03, z + 1.62, 4.26, 0.075, 0.57, porcelain)
  canopy(yard, station, y + 2.67, z, 4.26, 2.48)
  porter(yard, station - 1.56, y + 0.095, z + 1.58)
  box(station + 2.38, y + 1.21, z + 1.68, 0.88, 1.14, 0.37, flat)
  box(station + 2.38, y + 2.36, z + 1.68, 0.99, 0.12, 0.43, copper)
  box(station + 2.38, y + 1.97, z + 2.07, 0.55, 0.094, 0.026, lantern)
  box(station + 1.27, y - 1.12, z + 1.43, 0.63, 1.13, 0.55, enamel)
  rod(
    [station + 1.27, y - 2.18, z + 1.43],
    [axis + pier + 1.83, s.outfallHeight - 0.34, z + 1.51],
    0.22,
    copper,
    6,
  )
  for (let i = 0; i < 12; i++)
    box(station - 0.29, y - 0.168 * i, z + 2.07 + i * 0.19, 0.61, 0.089, 0.11, porcelain)
  const service = station - 0.29
  box(service, y - 2.07, z + 4.27, 0.7, 0.16, 0.37, patina)
  const landing = 0.49 * Math.max(1.64, s.outfallHeight - 0.79) + 1.28
  const rise = Math.max(0.3, y - 2.21 - landing)
  box(service, y - 2.21 - rise * 0.5, z + 4.27, 0.56, rise * 0.5, 0.34, enamel)
  if (!preview) {
    for (const sign of sides)
      box(service + sign * 0.25, y - 2.21 - rise * 0.5, z + 4.63, 0.027, 0.5 * rise, 0.039, copper)
    for (let k = 0; k < 9; k++) box(service, y - 2.3 - k * rise * 0.11, z + 4.63, 0.25, 0.019, 0.03, rail)
  }
  for (const sign of sides) {
    const x = station - 0.29 + sign * 0.56
    rod([x, y + 0.61, z + 2.07], [x, y - 1.24, z + 4.16], 0.037, patina, 5)
    rod([x, y - 0.14, z + 2.07], [x, y - 1.99, z + 4.16], 0.083, iron, 6)
    box(x, y - 1.62, z + 4.09, 0.039, 0.37, 0.039, iron)
  }
  // The local train is a short articulated electric set with a sloping
  // cab and a roof vent on each car. One rigid transform in displace()
  // moves both the shell and the luminous panes on the same timetable.
  for (let j = -1; j <= 1; j++) {
    const cx = station + j * 4.27
    box(cx, y + 0.41, z, 2.04, 0.28, 0.68, roof)
    box(cx, y + 0.86, z, 2.08, 0.35, 0.763, train, 2.04, 0.805)
    box(cx, y + 1.54, z, 2.04, 0.35, 0.803, carriage, j === 1 ? 1.76 : 2, 0.76, j === 1 ? -0.27 : 0)
    box(cx - (j === 1 ? 0.27 : 0), y + 1.95, z, j === 1 ? 1.78 : 2, 0.124, 0.788, roof)
    box(cx, y + 2.13, z, 1.12, 0.088, 0.53, train)
    for (const side of sides) {
      box(cx + 1.31 * side, y + 0.25, z, 0.43, 0.16, 0.692, train)
      box(cx + 0.69 * side, y + 1.51, z + 0.81, 0.056, 0.34, 0.04, train)
      if (!preview) box(cx + side * 1.43, y + 1.21, z + 0.78, 0.063, 0.68, 0.055, roof)
    }
    if (j === 1) {
      box(cx + 2.08, y + 0.84, z, 0.069, 0.14, 0.61, headlamp)
      box(cx + 1.9, y + 0.84, z + 0.809, 0.141, 0.128, 0.054, headlamp)
    } else box(cx + 2.13, y + 1.04, z, 0.118, 0.77, 0.57, train)
  }
}

// Fit a solid copper lip and flanking walls to the live channel in
// displace(), using the same station and width as the river mesh.
function lock(yard: Yard, pier: number) {
  const { box, face } = yard
  box(axis, 5.86, -6.92, pier, 0.31, 3.7, enamel)
  box(axis, 6.22, -3.42, pier + 0.06, 0.071, 0.31, copper)
  for (const side of sides) {
    const at = (i: number, offset: number, y: number): Point => [side * (1 + offset), y, i / 24]
    for (let i = 0; i < 24; i++) {
      face(at(i, 0, -0.34), at(i + 1, 0, -0.34), at(i + 1, 0, 0.21), at(i, 0, 0.21), channel)
      face(at(i, 0, 0.21), at(i + 1, 0, 0.21), at(i + 1, 0.31, 0.21), at(i, 0.31, 0.21), channel)
      face(at(i, 0.31, 0.21), at(i + 1, 0.31, 0.21), at(i + 1, 0.31, -0.42), at(i, 0.31, -0.42), channel)
      face(at(i, -1, -0.32), at(i, 0, -0.32), at(i + 1, 0, -0.32), at(i + 1, -1, -0.32), channel)
    }
    // Close the head of the trough wherever the river length control
    // puts it. The raised edge also hides the inlet from an overhead view.
    face(at(24, -1, -0.42), at(24, 0.31, -0.42), at(24, 0.31, 0.24), at(24, -1, 0.24), channel)
    face(at(24, -1, 0.24), at(24, 0.31, 0.24), at(23.63, 0.31, 0.24), at(23.63, -1, 0.24), channel)
    face(at(23.63, -1, 0.24), at(23.63, 0.31, 0.24), at(23.63, 0.31, -0.42), at(23.63, -1, -0.42), channel)
  }
}

function aqueduct(yard: Yard, s: Settings) {
  const { box, face, rod } = yard
  const h = s.outfallHeight,
    r = s.outfallWidth * 0.84,
    offset = s.cityChannel - 0.53
  const edge = offset + r + 0.32
  // A crescent feeding two straight chutes. The surface passes over the
  // back of the landing plate and meets the upper skin of the moving jet.
  const level = h + 0.2 * s.outfallWidth
  const at = (i: number, y: number, v: number): Point => {
    const u = i / 24 - 1
    return [axis + u * edge, y, -5.23 + 1.43 * u * u - 6.13 * v]
  }
  for (let i = 0; i < 48; i++) {
    face(at(i, level, 0), at(i + 1, level, 0), at(i + 1, level, 1), at(i, level, 1), canal)
    face(at(i, h - 0.85, 1), at(i + 1, h - 0.85, 1), at(i + 1, h - 0.85, 0), at(i, h - 0.85, 0), patina)
    for (const k of [0, 1]) {
      const crest = level + (k ? 0.37 : 0)
      face(at(i, h - 0.85, k), at(i + 1, h - 0.85, k), at(i + 1, crest, k), at(i, crest, k), enamel)
      if (k === 1 || (Math.abs(i - 23.5) * edge) / 24 < offset - r) {
        rod(at(i, crest, k), at(i + 1, crest, k), k ? 0.094 : 0.061, copper, 5)
        if (!k) rod(at(i, h - 0.73, k), at(i + 1, h - 0.73, k), 0.058, porcelain, 5)
      }
    }
  }
  for (const side of sides) {
    const x = axis + side * offset
    box(x, h - 0.49, -4.25, r + 0.17, 0.29, 1.87, enamel)
    box(x, h - 0.21, -2.36, r + 0.15, 0.086, 0.081, copper)
    const open = side < 0 || s.outfallCount > 1
    if (open) {
      const a = [x - r, level, -2.32] as Point,
        b = [x + r, level, -2.32] as Point
      face(a, b, [x + r, level + 0.007, -5.5], [x - r, level + 0.007, -5.5], canal)
    } else box(x, level, -4.22, r, 0.049, 1.88, grate)
    for (const sign of sides) {
      const edgeX = x + sign * (r + 0.091)
      box(edgeX, h - 0.16, -3.32, 0.105, 0.62, 1.05, porcelain)
      box(edgeX, h + 0.48, -3.32, 0.12, 0.067, 1.14, copper)
      box(edgeX, h - 0.01, -2.23, 0.083, 0.31, 0.045, portLight)
    }
    box(x + side * (r + 0.18), h - 0.12, -6.87, 0.13, 0.66, 3.08, porcelain)
    box(x + side * (r + 0.18), h + 0.58, -6.87, 0.17, 0.058, 3.14, copper)
    // Landing wall and inlet gate under the return main.
    box(x, h + 0.05, -9.99, r + 0.23, 0.68, 0.32, patina)
    box(x, h + 0.64, -9.99, r + 0.31, 0.089, 0.43, copper)
    box(x, level + 0.23, -9.64, 0.55, 0.153, 0.072, vent)
    if (!yard.preview)
      for (const end of sides) box(x + end * 0.72, level + 0.23, -9.61, 0.028, 0.159, 0.074, portLight)
  }
}

// A stepped retaining arch carries the high water between the towers.
// Customs has a recessed steel backplate. The aqueduct leaves a high
// opening through to the cloud sea behind the two landing sites.
function undercroft(yard: Yard, s: Settings, pier: number, h: number) {
  const { box, face, rod, preview } = yard
  const transit = s.outfallCount > 0
  const top = h - 0.51
  const span = pier + 0.72
  const arch = (i: number, y: number, z: number): Point => {
    const a = (i * Math.PI) / 36
    return [axis + span * Math.cos(a), 0.16 + Math.max(0.15, top - 0.46) * Math.sin(a) + y, z]
  }
  const z = transit ? -5.47 : -3.85
  for (let i = 0; i < 36; i++) {
    const a = arch(i, 0, z),
      b = arch(i + 1, 0, z)
    face(b, a, [a[0], top, z], [b[0], top, z], enamel)
    face(arch(i, 0, z - 1.1), arch(i + 1, 0, z - 1.1), b, a, patina)
    for (const j of [0, 0.31])
      rod(arch(i, j, z + 0.03), arch(i + 1, j, z + 0.03), j ? 0.064 : 0.148, j ? copper : porcelain, 6)
    if (i % 3 === 1) {
      const d = arch(i, 0.18, z + 0.08)
      box(...d, 0.065, 0.078, 0.036, lantern)
    }
  }
  box(axis, top - 0.08, z - 0.57, span, 0.096, 0.61, copper)
  box(axis, top - 0.28, z - 0.57, span, 0.12, 0.6, enamel)
  if (!transit) {
    box(axis, top * 0.49, z - 0.84, span, top * 0.53, 0.31, enamel)
    for (let j = -5; j <= 5; j++) {
      const x = axis + (j * span) / 5.6
      box(x, top * 0.48, z - 0.5, 0.137, top * 0.52, 0.11, iron, 0.046, 0.054)
      if (!preview) box(x + 0.047, top * 0.41, z - 0.374, 0.018, top * 0.46, 0.021, copper)
    }
    for (const side of sides) {
      const x = axis + side * span * 0.61
      box(x, 2.16, z - 0.48, 0.32, 1.81, 0.059, patina)
      box(x, 2.57, z - 0.39, 0.047, 1.22, 0.028, lantern)
      box(x, 0.91, z - 0.38, 0.38, 0.34, 0.084, copper)
      box(x, 0.91, z - 0.282, 0.31, 0.23, 0.025, vent)
    }
  }
}

function piers(yard: Yard, s: Settings, pier: number, level: number) {
  const { box, rod, face, preview } = yard
  const h = Math.max(1.64, level - 0.79)
  for (const side of sides) {
    const x = axis + side * (pier + 0.88)
    // An older, stained concrete core behind the new ribbed casing.
    box(x, h * 0.5, -4.21, 0.77, h * 0.5 + 0.29, 1.39, masonry)
    box(x, -0.02, -3.82, 1.02, 0.54, 1.09, footing)
    box(x, 0.45, -3.65, 1.16, 0.23, 1.28, porcelain)
    box(x, h * 0.54, -2.8, 0.72, h * 0.48, 0.39, enamel, 0.86, 0.49)
    for (const edge of sides) {
      const rib = x + edge * 0.74
      box(rib, h * 0.49, -2.53, 0.122, h * 0.5, 0.18, porcelain, 0.21, 0.23, 0.124 * edge)
      box(rib, h - 0.57, -2.42, 0.218, 0.051, 0.26, copper)
    }
    box(x, h - 0.69, -3.2, 0.86, 0.63, 0.78, patina, 1.66, 1.08)
    box(x, h + 0.054, -3.22, 1.72, 0.105, 1.18, porcelain)
    if (s.cityBridge) {
      const p = axis + side * (pier + 0.65)
      box(p, h - 0.45, -6.2, 0.53, 0.54, 2.68, enamel)
      rod([x, h * 0.43, -4.92], [p, h - 0.42, -8.36], 0.24, porcelain, 7)
    }
    // Cantilevered gallery and occupied bays. Each household draws its
    // shade, hanging wash and repair fittings from its own sequence.
    const bays = side > 0 && !s.cityBridge ? 2 : 3
    const width = bays * 0.9
    const annex = x + side * (width + 0.77)
    const gallery = h * (side > 0 && !s.cityBridge ? 0.31 : 0.49)
    const base = 0.51
    // Continuous gallery floor, corbelled underbelly and landing rails.
    box(annex, base - 0.14, -4.14, width + 0.22, 0.18, 1.62, enamel)
    box(annex, base + 0.033, -4.14, width + 0.29, 0.069, 1.73, porcelain)
    box(annex, -0.32, -4.14, width * 0.46, 0.46, 0.67, patina, width + 0.15, 1.51, -side * 0.03)
    box(annex, -0.83, -4.14, width * 0.47, 0.057, 0.69, copper)
    for (const edge of sides) {
      const x = annex + edge * (width - 0.19)
      rod([x - edge * width * 0.46, -0.76, -3.45], [x, base, -2.58], 0.088, copper, 6)
      rod([x - edge * 0.76, -0.42, -3.45], [x, base, -2.58], 0.048, iron, 6)
    }
    box(annex, gallery + 1.1, -4.06, width + 0.33, 0.12, 1.59, enamel)
    box(annex, gallery + 1.25, -4.06, width + 0.33, 0.039, 1.59, copper)
    // Each roof shelters a small lookout and its own glazed stair.
    turn(yard, annex + side * 0.45, gallery + 1.22, -4.1, 12, [
      [0, 0.99, porcelain],
      [0.16, 0.96, glass],
      [0.91, 0.96, porcelain],
      [1, 0.97, porcelain],
    ])
    crown(yard, annex + side * 0.45, gallery + 2.2, -4.1, 1.08, side < 0 ? copper : patina)
    for (let j = 0; j < bays; j++) {
      const u = x + side * (1.65 + j * 1.73)
      const rand = randomAt(s.citySeed, 100 + side * 7 + j)
      const y = gallery
      box(u, (y + 1.05 + base) * 0.5, -4.32, 0.885, (y + 1.05 - base) * 0.5, 1.07, patina)
      box(u, (y + 1 + base) * 0.5, -3.24, 0.85, (y + 1 - base) * 0.5, 0.051, flat)
      box(u - side * 0.81, (y + 1 + base) * 0.5, -3.14, 0.07, (y + 1 - base) * 0.5, 0.11, porcelain)
      box(u, base + 0.39, -2.47, 0.84, 0.021, 0.032, copper)
      box(u - side * 0.84, base + 0.21, -2.47, 0.024, 0.21, 0.025, iron)
      box(u, y - 0.57, -3.03, 0.9, 0.071, 0.57, porcelain)
      box(u, y + 0.98, -3.64, 0.887, 0.091, 1.03, copper)
      box(u, y + 0.84, -2.66, 0.26, 0.037, 0.048, lantern)
      box(u, y + 0.17, -2.53, 0.87, 0.036, 0.038, rail)
      box(u - 0.84 * side, y - 0.19, -2.53, 0.04, 0.39, 0.04, iron)
      if (rand() < 0.61) {
        const shade = rand() < 0.47 ? oxide : patina
        const a: Point = [u - 0.82, y + 0.87, -3.19],
          b: Point = [u + 0.82, y + 0.87, -3.19]
        face([u - 0.82, y + 0.54, -2.42], [u + 0.82, y + 0.54, -2.42], b, a, shade)
        box(u, y + 0.49, -2.42, 0.82, 0.06, 0.047, shade)
        if (!preview) box(u - 0.47, y + 0.46, -2.37, 0.13, 0.054, 0.03, porcelain)
      } else {
        rod([u - 0.83, y + 0.73, -2.74], [u + 0.83, y + 0.73, -2.74], 0.019, cable, 4)
        for (let k = 0; k < 4; k++) {
          const drop = 0.13 + rand() * 0.16
          box(u - 0.58 + 0.37 * k, y + 0.73 - drop, -2.73, 0.13, drop, 0.022, k === 1 ? oxide : porcelain)
        }
      }
    }
    // A return main with brass couplings, inspection lamps and a motor
    // at the intake. The intake and elbow stay on the same vertical axis.
    const pump = axis + side * Math.min(pier + 0.81, s.cityChannel - 0.01)
    // The elbow passes outside the edge of the spout, including at
    // launch. At the bottom the inlet sits inside the wetted perimeter.
    const pipe = axis + side * (s.outfallCount ? s.cityChannel + 0.84 * s.outfallWidth - 0.27 : pier + 0.81)
    const point = (z: number, y: number): Point => [pipe, y, z]
    box(pump, 0.06, -0.98, 0.29, 0.18, 0.29, footing)
    rod([pump, -0.41, -0.98], [pump, 0.77, -0.98], 0.48, enamel, 12, true)
    rod([pump, 0.71, -0.98], point(-1.84, 1.27), 0.28, copper, 12, true)
    rod(point(-1.84, 1.17), point(-1.84, h + 0.19), 0.247, copper, 12, true)
    rod(point(-1.84, h + 0.16), point(-2.23, h + 0.53), 0.251, copper, 12, true)
    rod(point(-2.23, h + 0.53), point(-4.61, h + 0.53), 0.251, copper, 12, true)
    const inlet = s.outfallCount ? s.cityChannel - 0.53 : pier - 0.55
    rod(point(-4.6, h + 0.53), [axis + side * inlet, h + 0.53, -4.6], 0.264, copper, 12, true)
    for (let j = 0; j <= 5; j++) {
      const y = 1.16 + ((h - 1.07) * j) / 5
      rod(point(-1.84, y - 0.067), point(-1.84, y + 0.068), 0.304, j === 3 ? oxide : porcelain, 10, true)
      rod(point(-1.84, y), [x, y, -2.74], 0.058, iron, 5)
    }
    rod([pump, 0.52, -0.98], [pump, 0.64, -0.98], 0.51, portLight, 12, true)
    if (!preview) {
      // Windward mesh, reeled around two tension posts with a catch gutter.
      const l = x + side * 0.6
      for (const end of sides) box(l + end * 1.11, h - 1.37, -5.31, 0.047, 1.56, 0.048, copper)
      box(l, h - 1.29, -5.31, 1.11, 1.29, 0.024, mesh)
      box(l, h - 2.63, -5.31, 1.27, 0.083, 0.16, porcelain)
    }
  }
}

export function skycity(yard: Yard, s: Settings) {
  const pier = 0.5 * s.cityOpenSpan
  const level = s.outfallCount ? s.outfallHeight : 6.48
  tank(yard, s)
  islands(yard, s)
  undercroft(yard, s, pier, Math.max(1.59, level))
  piers(yard, s, pier, level)
  if (s.outfallCount) aqueduct(yard, s)
  if (!s.outfallCount || s.riverEnabled) lock(yard, pier)
  if (s.cityBridge) viaduct(yard, s, pier)
  else customs(yard, pier)
}
