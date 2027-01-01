import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import type { Handle } from '@waterfallsim/studio/ui/world-space'

/** Position, normal, colour and how much of the colour ignores the light. */
const stride = 10
type Corner = readonly [x: number, y: number, z: number, ink: Color]
const inkOf = (hex: string) => new Color().setStyle(hex, '')
const blend = (a: Color, b: Color, t: number) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))

/** A coarse coloured mesh with every triangle on its own corners. Facets keep
 * one shade each. Smooth water shares its shades between neighbours. */
function sheet(nx: number, ny: number, glow: number, at: (u: number, v: number, i: number) => Corner) {
  const corners: Corner[] = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) corners.push(at(i / nx, j / ny, i))
  const points: number[] = [], inks: Color[] = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    for (const k of (i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c]) {
      const [x, y, z, ink] = corners[k]!
      points.push(x, y, z)
      inks.push(ink)
    }
  }
  return coat(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)), i => inks[i]!, glow)
}
function coat(mesh: BufferGeometry, ink: (i: number) => Color, glow: number) {
  if (!mesh.getAttribute('normal')) mesh.computeVertexNormals()
  const p = mesh.getAttribute('position'), n = mesh.getAttribute('normal'), out = new Float32Array(p.count * stride)
  for (let i = 0; i < p.count; i++) {
    const { r, g, b } = ink(i)
    out.set([p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), r, g, b, glow], i * stride)
  }
  mesh.dispose()
  return out
}
function join(parts: readonly Float32Array[]) {
  const all = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

/** Rock, falls, foam and pool. The same valley every time. */
export function backdrop() {
  let seed = 11
  const random = () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  const [moss, leaf, shade, rock, blue, pale, white, spume, deep, near] =
    ['#5d9648', '#8dbb52', '#6e5a78', '#b08e8c', '#5fa8ee', '#d9f2ff', '#ffffff', '#cfe8ff', '#1c4d8c', '#4fa6d2'].map(inkOf) as [Color, Color, Color, Color, Color, Color, Color, Color, Color, Color]
  const gap = (x: number) => Math.max(0, 1 - Math.abs(x) / 2.9)
  const cliffs = sheet(40, 11, 0, (u, v) => {
    const x = (u - .5) * 52, up = v * (8.6 + 1.7 * Math.sin(x * .62) + 1.1 * Math.sin(x * 1.7 + 2)) * (1 - .17 * gap(x))
    const z = -4.4 - v * 2.1 - 1.7 * gap(x) * (1 - v * .5) + (random() - .5) * 1.5 + Math.abs(x) * .13
    return [x + (random() - .5) * .8, up - .4, z, v > .86 ? blend(moss, leaf, random()) : blend(shade, rock, v * .55 + random() * .42)]
  })
  const falls = sheet(13, 10, .45, (u, v, i) => {
    const x = (u - .5) * 4.7 * (1 + .16 * (1 - v))
    return [x, 7.5 * v, -3.6 - 1.5 * v ** 3 + .16 * Math.sin(i * 2.1), blend(i % 2 ? blue : pale, white, (1 - v) * .72 + .12 * random())]
  })
  const foam = Array.from({ length: 34 }, () => {
    const size = .24 + random() * .42, x = (random() - .5) * 5.6, y = .04 + random() * .2, z = -3.1 + random() * 1.3
    return sheet(6, 4, .45, (u, v) => {
      const a = u * Math.PI * 2, b = (v - .5) * Math.PI
      return [x + Math.cos(a) * Math.cos(b) * size, y + Math.sin(b) * size, z + Math.sin(a) * Math.cos(b) * size, blend(spume, white, v)]
    })
  })
  const pool = sheet(56, 44, .45, (u, v) => {
    const x = (u - .5) * 56, z = -4.4 + v * 34, r = Math.hypot(x * .9, z + 3.2), wave = Math.sin(r * 2.3)
    return [x, .05 * wave * Math.max(0, 1 - r / 16) + (random() - .5) * .02, z,
      blend(deep, near, .42 + .36 * wave * Math.exp(-r * .13) + .55 * Math.exp(-r * .55))]
  })
  return { land: cliffs, water: join([falls, ...foam, pool]) }
}

const yellow = inkOf('#ffe23c'), green = inkOf('#46f070'), up = new Vector3(0, 1, 0)
/** A solid shape turned to face along a line and set down at a point. */
function solid(mesh: BufferGeometry, ink: Color, at: Vector3, along: Vector3, size: number) {
  mesh.applyMatrix4(new Matrix4().compose(at, new Quaternion().setFromUnitVectors(up, along.clone().normalize()), new Vector3(size, size, size)))
  return coat(mesh.index ? mesh.toNonIndexed() : mesh, () => ink, .3)
}
const rod = (a: Vector3, b: Vector3, thick: number, ink: Color) =>
  solid(new CylinderGeometry(thick, thick, a.distanceTo(b), 5), ink, a.clone().add(b).multiplyScalar(.5), b.clone().sub(a), 1)

/** The ring, its cube and the arrows that stand on the chosen model. They
 * keep one size on screen however far away the model is. */
export function handleMesh({ kind, guide, path }: Handle, value: number, settings: Parameters<Handle['path']>[1], span: number, size: number) {
  const at = path(value, settings), parts: Float32Array[] = []
  const ahead = path(value + span, settings).sub(path(value - span, settings))
  if (ahead.lengthSq() < 1e-9) ahead.copy(up)
  ahead.normalize()
  if (kind === 'arrow') {
    const tail = at.clone().addScaledVector(ahead, -.34 * size)
    parts.push(rod(tail, at.clone().addScaledVector(ahead, .3 * size), .09 * size, green),
      solid(new ConeGeometry(.28, .64, 8), green, at.clone().addScaledVector(ahead, .62 * size), ahead, size))
  } else {
    const line = guide?.(settings) ?? []
    for (let i = 1; i < line.length; i++) parts.push(rod(line[i - 1]!, line[i]!, .035 * size, yellow))
    parts.push(solid(new BoxGeometry(.48, .48, .48), yellow, at, ahead, size))
    for (const side of [-1, 1])
      parts.push(solid(new ConeGeometry(.17, .46, 6), yellow, at.clone().addScaledVector(ahead, side * .62 * size), ahead.clone().multiplyScalar(side), size))
  }
  return join(parts)
}
