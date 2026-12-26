import { Box3, Color, Mesh, Vector3 } from 'three'
import { reefGroups, reefKeys, reefNames, sites, type Site } from '../sim/intertidal'
import { softBodies } from './tidepool-shapes'
import { shells } from './tidepool-shells'
import type { SceneProp } from './props'

export const studies = { ...softBodies, ...shells }

const { sin, cos, PI } = Math
const channel = (n: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, n))))
const pigment = (r: number, g: number, b: number) => channel(r) + channel(g) * 256 + channel(b) * 65536

// Pack the normalized animal and its home together so every colony can
// share one pipeline. Motion never requires a mesh upload.
function colony(name: typeof reefNames[number], id: number, detail: number) {
  const make = studies[name]
  if (!make) throw new Error(`Missing reef animal: ${name}`)
  const animal = make(detail)
  const [x, y, z, width] = sites[name]
  const bounds = new Box3().setFromObject(animal)
  const center = bounds.getCenter(new Vector3()), size = bounds.getSize(new Vector3())
  const scale = width / Math.max(size.x, size.y, size.z)
  const vertices: number[] = [], indices: number[] = []
  const p = new Vector3(), n = new Vector3()
  animal.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return
    const geo = mesh.geometry, base = vertices.length / 12
    const { position, normal, color, part } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      n.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld)
      vertices.push((p.x - center.x) * scale, (p.y - bounds.min.y) * scale, (p.z - center.z) * scale, id,
        n.x, n.y, n.z, part?.getX(i) ?? 0, x, y, z, pigment(color.getX(i), color.getY(i), color.getZ(i)))
    }
    for (const index of geo.index.array) indices.push(base + index)
    geo.dispose()
    mesh.material.dispose()
  })
  outcrop(vertices, indices, sites[name], id)
  // All vertices, including the shelter and kelp, follow this slot.
  for (let i = 9; i < vertices.length; i += 12) vertices[i] = id
  return { vertices: Float32Array.from(vertices), indices: Uint32Array.from(indices) }
}

// Project the lower body into a little contact field. Softening in world
// space lets the animals take small steps without a hard painted outline.
function contact(vertices: number[], radius: number) {
  const field = new Float32Array(48 * 48)
  const tap = (values: Float32Array, index: number) => values[index] ?? 0
  const coord = (p: number) => Math.max(0, Math.min(47, Math.round(23.5 + p * 23 / radius)))
  for (let i = 0; i < vertices.length; i += 12) {
    const x = coord(vertices[i] ?? 0), z = coord(vertices[i + 2] ?? 0), y = vertices[i + 1] ?? 0
    const index = x + 48 * z
    field[index] = Math.max(tap(field, index), Math.exp(-y * 9))
  }
  const row = new Float32Array(field.length)
  for (let i = 0; i < 7; i++) {
    for (let j = 1; j < field.length - 1; j++) row[j] = (tap(field, j - 1) + tap(field, j) * 2 + tap(field, j + 1)) / 4
    for (let j = 48; j < field.length - 48; j++) field[j] = (tap(row, j - 48) + 2 * tap(row, j) + tap(row, j + 48)) / 4
  }
  return (x: number, z: number) => Math.max(.34, 1 - 1.75 * tap(field, coord(x) + 48 * coord(z)))
}

function outcrop(vertices: number[], indices: number[], site: Site, id: number) {
  const [x, y, z, width] = site
  const radius = width * .57 + .08
  const shade = contact(vertices, radius)
  const rock = new Color(0x675c52), algae = new Color(0x455224)
  const sides = 54
  const base = vertices.length / 12
  // A shallow top breaks into sloping facets. The skirt widens below
  // the neighbouring ledges until it intersects the existing basin.
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, edge = Math.max(0, (t - .62) / .38)
    for (let j = 0; j < sides; j++) {
      const a = 2 * PI * j / sides
      const fold = .48 * sin(5 * a + id) + .32 * sin(9 * a + 3 * t) + .22 * cos(a * 17 + id)
      const r = radius * (Math.min(t * 1.51, .95) + .22 * fold * t) + edge * (.34 + .15 * fold + .061 * cos(id + a * 3))
      const high = -.003 + t * (.034 * fold + .011 * sin(78 * t + 13 * a)) - .62 * edge ** 1.52 - (i === 28 ? 10 : 0)
      const normal = new Vector3(edge * cos(a), .35, edge * sin(a)).normalize()
      const u = r * cos(a), v = r * sin(a)
      const tint = rock.clone().lerp(algae, .48 * (1 + sin(7 * a + id + t * 8)))
        .multiplyScalar(shade(u, v) * (.63 + .27 * fold) * (1 - .72 * edge))
      vertices.push(u, high, v, -1, normal.x, normal.y, normal.z, 0, x, y, z, pigment(tint.r, tint.g, tint.b))
      if (i === 28) continue
      const k = base + i * sides, l = k + j, m = k + (j + 1) % sides
      indices.push(l, m, l + sides, m, m + sides, l + sides)
    }
  }
  // Weathered cobbles, small growths and shell fragments in the cracks.
  for (let j = 0; j < 62; j++) {
    const a = j * 2.4 + id, start = vertices.length / 12
    const big = j < 11
    const r = radius * (.82 + .12 * sin(j * 17 + id)) + (big ? .12 : 0)
    const wide = (big ? .135 : .031) * (.76 + .38 * sin(j * 11 + id))
    // Three rocks form the roof and sides of the shore crab shelter.
    const shelter = id === 10 && j < 3
    const cx = shelter ? (j - 1) * .17 : r * cos(a)
    const cz = shelter ? -.193 : r * sin(a)
    const lift = shelter ? (j === 1 ? .167 : .052) : big ? -.12 + .037 * cos(9 * a) : -.006
    const tint = new Color(big ? 0x605853 : j % 4 ? 0x76614a : 0xcca68c)
    for (let i = 0; i <= 6; i++) for (let m = 0; m < 10; m++) {
      const angle = m * PI / 5, h = i * PI / 6
      const w = (shelter ? .114 : wide) * (1 + .14 * sin(a * 75 + m * 9 + i))
      const nx = cos(angle) * sin(h), nz = sin(angle) * sin(h), ny = cos(h)
      const c = tint.clone().multiplyScalar((.61 + .41 * ny) * (.87 + .23 * sin(8 * a)))
      vertices.push(cx + w * nx * (shelter && j === 1 ? 2 : 1), lift + w * ny * (shelter && j === 1 ? .52 : .91), cz + w * nz * .84, -1,
        nx, ny, nz, 0, x, y, z, pigment(c.r, c.g, c.b))
      const k = start + 10 * i + m, next = start + 10 * i + (m + 1) % 10
      if (i < 6) indices.push(k, next, k + 10, next, next + 10, k + 10)
    }
  }
  // Holdfasts grow in tufts. Vary the curl, length and blade width
  // within each tuft, leaving the animal's approach to the rock clear.
  for (let blade = 0; blade < 32; blade++) {
    const tuft = Math.floor(blade / 8)
    const a = id * 3.1 + 2.38 * tuft + blade * .021
    const length = .074 + .055 * (1 + sin(32 * a)) + .049 * (1 + cos(7 * id + tuft))
    const start = vertices.length / 12, r = radius * (.78 + .087 * cos(9 * a))
    const green = new Color(tuft === 1 ? 0x8b4431 : 0x658334)
    for (let j = 0; j <= 11; j++) {
      const t = j / 11, turn = a + t * 2.69 + blade
      const lean = .11 * t * t, twist = a + sin(47 * blade) * 1.58
      for (const side of [-1, 1]) {
        const w = side * (.006 + .004 * sin(6 * a)) * sin(PI * t) ** .64
        vertices.push(r * cos(a) + lean * cos(twist) + w * cos(turn), t * length - .056,
          r * sin(a) + lean * sin(twist) + w * sin(turn), -2, -sin(turn), .23, cos(turn), t, x, y, z,
          pigment(green.r * t, green.g * t, green.b * t))
      }
      const k = start + j * 2
      if (j) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
}

export const reefResidents: SceneProp[] = reefKeys.flatMap(key => reefGroups[key].map((name, i): SceneProp => ({
  id: `reef-${key}-${i}`,
  module: 'cascade',
  vertex: 'residentVS',
  fragment: 'residentFS',
  rows: 3,
  submerged: true,
  instances: s => !s.hardFloor && Math.round(s[key]) > i ? 1 : 0,
  meshLevel: s => s.quality === 'Ultra' ? 1 : 0,
  geometry: { generate: level => colony(name, reefNames.indexOf(name), level ? .56 : .27) },
})))
