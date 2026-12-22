import { hostShade, type MoonState } from '../sim/moonlight'

// The near side of the Moon, computed once from its geography. Longitude,
// latitude and radius are in degrees, with north up and Crisium on the right.
const seas = [
  // Imbrium, Serenitatis, Tranquillitatis, Crisium, Fecunditatis, Nectaris
  [-16, 34, 19, 1], [18, 28, 11.5, 1], [31, 8, 13.5, 1.06], [59, 17, 7, 1.05], [51, -6, 11, .84], [35, -15, 5.5, .82],
  // Nubium, Cognitum, Humorum, Insularum, Vaporum, Sinus Medii
  [-16, -21, 11.5, .84], [-23, -10, 6, .82], [-39, -24, 6.6, 1], [-31, 6, 8, .72], [4, 13, 5, .8], [1, 2, 4, .62],
  // Procellarum in three parts, then Frigoris as a chain along the north
  [-55, 17, 19, 1], [-45, -2, 16, .92], [-57, 39, 12, .86], [-37, 20, 9, .8], [-46, 30, 9, .8], [-32, 57, 6, .7], [-12, 58, 6, .66], [8, 57, 6, .66], [27, 55, 5.5, .62],
] as const
// Longitude, latitude, radius, depth and ray length of the named craters:
// Tycho, Copernicus, Kepler, Aristarchus, Proclus, Langrenus, Petavius...
const craters = [
  [-11.4, -43.3, 1.7, 1.2, 46], [-20, 9.6, 1.8, 1.1, 17], [-38, 8.1, .8, 1, 11], [-47.5, 23.7, .9, 1.3, 9], [46.8, 16.1, .7, 1, 9],
  [61, -8.9, 2.3, 1, 5], [60.4, -25.3, 3, .9, 0], [26.4, -11.4, 1.8, 1, 0], [24, -13.4, 1.7, .7, 0], [-14.4, -58.4, 3.9, .8, 0],
  [-9.3, 51.6, 1.8, .5, 0], [-68.3, -5.2, 3, .4, 0], [-1.9, -9.3, 2.6, .6, 0], [-2.8, -13.4, 2, .7, 0], [-1.9, -18.2, 1.7, .8, 0],
  [-4, 29.7, 1.4, .8, 0], [44.4, 46.7, 1.6, .8, 0], [17.4, 50.2, 1.5, .9, 0], [-39.9, -17.6, 1.9, .7, 0], [-54, -44, 3.7, .6, 0],
  [-21.6, -49.6, 2.4, .7, 0], [14, -41.1, 2, .8, 0], [6, -33, 2.3, .7, 0], [-6, -33, 2.4, .7, 0], [30.1, 31.8, 1, .8, 0], [39, 7.2, .9, .9, 8],
] as const
const rad = Math.PI / 180
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export function sequence(seed: number) {
  let n = seed
  return () => {
    n = Math.imul(n, 1664525) + 1013904223 >>> 0
    return n / 4294967296
  }
}

/** Smooth noise from a repeating table. The same picture on every device. */
export function grain(seed: number) {
  const random = sequence(seed)
  const table = Float32Array.from({ length: 65536 }, () => random() - .5)
  const at = (x: number, y: number) => table[(x & 255) + ((y & 255) << 8)] ?? 0
  const one = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), a = x - ix, b = y - iy
    const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b)
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * u
    const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * u
    return top + (low - top) * v
  }
  return (x: number, y: number, octaves = 1) => {
    let sum = 0, scale = 1
    for (let i = 0; i < octaves; i++) {
      sum += one(x * scale + i * 37, y * scale + i * 91) / scale
      scale *= 2.03
    }
    return sum
  }
}

interface LunarMap { size: number; normal: Float32Array; tone: Float32Array }
let cached: LunarMap | undefined

function survey(size: number): LunarMap {
  const noise = grain(1972), random = sequence(4711)
  const cells = size * size
  const height = new Float32Array(cells), tone = new Float32Array(cells), mare = new Float32Array(cells)
  const half = size / 2
  const vector = (longitude: number, latitude: number) => [
    Math.sin(longitude * rad) * Math.cos(latitude * rad), Math.sin(latitude * rad), Math.cos(longitude * rad) * Math.cos(latitude * rad),
  ] as const
  const basins = seas.map(([a, b, r, depth]) => ({ at: vector(a, b), r: r * rad, depth }))
  for (let i = 0; i < cells; i++) {
    const x = ((i % size) + .5) / half - 1, y = 1 - (Math.floor(i / size) + .5) / half
    const rr = x * x + y * y
    if (rr >= 1.02) continue
    const z = Math.sqrt(Math.max(.0004, 1 - rr))
    // Stereographic coordinates keep texture from bunching at the limb.
    const u = 60 + 26 * x / (1 + z), v = 60 + 26 * y / (1 + z)
    const coast = noise(u * .55, v * .55, 4)
    let sea = 0
    for (const { at, r, depth } of basins) {
      const angle = Math.acos(clamp(x * at[0] + y * at[1] + z * at[2], -1, 1))
      sea = Math.max(sea, depth * smooth(1.16, .84, angle / r + coast * .46))
    }
    mare[i] = sea
    const rough = noise(u * 2.4, v * 2.4, 4)
    height[i] = rough * (.021 - .017 * Math.min(1, sea)) - .012 * sea
    tone[i] = (.7 + .2 * noise(u * .8 + 9, v * .8, 3) + .13 * rough) * (1 - .5 * Math.min(1.06, sea)) + .05 * sea * noise(u * 1.4, v * 1.4, 3)
  }
  // Stamp each crater in the plane that touches the sphere at its center,
  // so it narrows by itself toward the limb.
  const stamp = (longitude: number, latitude: number, degrees: number, depth: number, rays: number) => {
    const c = vector(longitude, latitude), r = degrees * rad
    const reach = Math.max(1.75 * r, rays * rad), box = Math.ceil(Math.min(1, reach) * half) + 1
    const cx = Math.round((c[0] + 1) * half), cy = Math.round((1 - c[1]) * half)
    const phase = random() * 9
    const east = [c[2], 0, -c[0]] as const
    for (let py = Math.max(0, cy - box); py < Math.min(size, cy + box); py++) {
      for (let px = Math.max(0, cx - box); px < Math.min(size, cx + box); px++) {
        const x = (px + .5) / half - 1, y = 1 - (py + .5) / half, rr = x * x + y * y
        if (rr >= 1) continue
        const z = Math.sqrt(1 - rr), i = py * size + px
        const chord = Math.hypot(x - c[0], y - c[1], z - c[2]), d = chord / r
        if (d < 1.75) {
          const wall = d < 1 ? -depth * (1 - Math.max(.16, d * d)) * 1.15 : 0
          const rim = .42 * depth * Math.exp(-((d - 1) ** 2) * 24)
          height[i] = (height[i] ?? 0) + (wall + rim) * r * .42
          tone[i] = (tone[i] ?? 0) * (1 + .1 * rim) + (rays ? .22 * Math.exp(-d * d * .8) : 0)
        }
        if (rays && d >= .9) {
          const angle = Math.atan2(y - c[1], (x - c[0]) * east[0] + (z - c[2]) * east[2])
          const along = chord / (rays * rad)
          // Fine streaks of unequal length, broken up along the way.
          const spoke = noise(40 + 13 * Math.cos(angle) + phase, 40 + 13 * Math.sin(angle), 3)
          const broken = .55 + .9 * noise(x * 24 + phase, y * 24, 2)
          const apron = .13 * (1 - smooth(1, 4.5, d))
          tone[i] = (tone[i] ?? 0) + apron + smooth(.06, .5, spoke) * broken * .3 * (1 - smooth(.2, .72 + spoke * .5, along)) * smooth(1, 3, d)
        }
      }
    }
  }
  for (let i = 0; i < 2300; i++) {
    const longitude = (random() * 2 - 1) * 88, latitude = Math.asin(random() * 1.96 - .98) / rad
    const p = vector(longitude, latitude)
    const cell = Math.round((1 - p[1]) * half) * size + Math.round((p[0] + 1) * half)
    const smoothSea = (mare[cell] ?? 0) > .35
    // Lava buried most of the older craters in the seas.
    if (smoothSea && random() > .16) continue
    stamp(longitude, latitude, .34 + random() ** 7 * (smoothSea ? .9 : 3), .5 + random() * .6, 0)
  }
  for (const [longitude, latitude, size, depth, rays] of craters) stamp(longitude, latitude, size, depth, rays)
  const normal = new Float32Array(cells * 3)
  for (let i = 0; i < cells; i++) {
    const x = ((i % size) + .5) / half - 1, y = 1 - (Math.floor(i / size) + .5) / half, rr = x * x + y * y
    if (rr >= 1.02) continue
    const z = Math.sqrt(Math.max(.0004, 1 - rr)), h = height[i] ?? 0
    // Foreshortened slopes would explode at the limb. Fade them there.
    const relief = half * .9 * smooth(0, .32, z)
    const dx = ((height[i + 1] ?? h) - (height[i - 1] ?? h)) * .5 * relief
    const dy = ((height[i - size] ?? h) - (height[i + size] ?? h)) * .5 * relief
    const nx = x - dx, ny = y - dy, scale = 1 / Math.hypot(nx, ny, z)
    normal[i * 3] = nx * scale
    normal[i * 3 + 1] = ny * scale
    normal[i * 3 + 2] = z * scale
  }
  return { size, normal, tone }
}

export type Tint = readonly [number, number, number]
type Lit = Pick<MoonState, 'sun' | 'shadow' | 'star' | 'radius'>

/** Average light on a coarse grid of the painted disc. The pictures use the
 * same two functions, so a test can compare the drawing with the model. */
export function discLight(state: Lit, x: number, y: number) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  const incidence = x * state.sun[0] + y * state.sun[1] + z * state.sun[2]
  return { sunlit: smooth(-.02, .09, incidence), umbra: hostShade(state, x, y) }
}

const limb = 520
/** Paint the disc at its full resolution. The caller scales the canvas. */
export function paintDisc(canvas: HTMLCanvasElement, state: Lit, tint: Tint) {
  cached ??= survey(limb)
  const { size, normal, tone } = cached
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  if (!c) return
  const image = c.createImageData(size, size), { data } = image
  const [lx, ly, lz] = state.sun
  const half = size / 2
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + .5) / half - 1, y = 1 - (Math.floor(i / size) + .5) / half
    const r = Math.sqrt(x * x + y * y)
    if (r > 1) continue
    const { sunlit, umbra } = discLight(state, x, y)
    const nx = normal[i * 3] ?? 0, ny = normal[i * 3 + 1] ?? 0, nz = normal[i * 3 + 2] ?? 1
    // Lunar soil returns light toward its source, so a full moon stays
    // bright to the limb and relief stands out along the terminator.
    const mu = Math.max(0, nx * lx + ny * ly + nz * lz)
    const flat = Math.max(0, lz)
    const light = sunlit * (mu / (mu + .34 * Math.max(.12, nz))) * (1.24 + .1 * flat)
    const albedo = tone[i] ?? 0
    const direct = albedo * light * (1 - umbra)
    // Sunlight bent through the host's air fills the umbra with copper.
    const copper = albedo * sunlit * umbra * (.32 + .24 * (r * r))
    const earthshine = albedo * .05 * (1 - .4 * r)
    const cover = Math.round(255 * clamp((1 - r) * half))
    const j = i * 4
    data[j] = 255 * clamp(direct * tint[0] + copper * 1.32 + earthshine * .62) ** .86
    data[j + 1] = 255 * clamp(direct * tint[1] + copper * .47 + earthshine * .82) ** .86
    data[j + 2] = 255 * clamp(direct * tint[2] + copper * .23 + earthshine * 1.25) ** .86
    data[j + 3] = cover
  }
  c.putImageData(image, 0, 0)
}
