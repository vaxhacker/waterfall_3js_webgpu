import { hostShade, type MoonState } from '../../../simulation/sky/moon/moonlight'

// The near side of the Moon, computed once from its geography: dark seas as
// tilted ellipses, craters stamped in the plane that touches the sphere, and
// the ray systems of the young ones. Coordinates run from -1 to 1 with south
// at the bottom, so y is down as in the picture.
type Sea = readonly [x: number, y: number, width: number, height: number, turn: number]
const seas: readonly Sea[] = [
  [-.239, -.532, .302, .23, -.16], [-.29, -.45, .315, .208, .52], [-.41, -.59, .147, .114, 0], [-.56, -.316, .196, .28, -.76], [-.668, -.2, .147, .326, .33],
  [-.72, -.092, .155, .314, -.29], [-.58, .09, .258, .126, .43], [-.41, .09, .137, .145, .34], [-.481, -.156, .199, .096, .18], [-.237, .025, .131, .152, -.34],
  [-.29, .307, .173, .17, .57], [-.215, .396, .14, .135, 0], [-.105, .251, .055, .14, .7], [-.526, .366, .14, .131, 0], [-.64, .432, .08, .078, 0],
  [.041, -.198, .14, .106, -.51], [.264, -.435, .2, .178, -.29], [.4, -.237, .136, .124, 0], [.515, -.115, .203, .182, -.58], [.403, -.178, .176, .152, .87],
  [.517, .239, .119, .117, 0], [.587, .1, .073, .141, .33], [.758, .074, .117, .205, -.27], [.775, .034, .139, .103, 0], [.831, -.288, .092, .144, -.25],
  [.363, -.724, .189, .085, .44], [.041, -.824, .263, .063, .07], [-.336, -.795, .187, .044, -.23], [-.739, .553, .044, .035, 0],
]
/** Position, radius, ray length and brightness: Tycho, Copernicus, Kepler... */
const young = [
  [-.127, .684, .024, .99, 1.08], [-.315, -.162, .028, .435, 1.35], [-.593, -.12, .012, .298, 1.21],
  [-.7075, -.347, .012, .169, 1.18], [.537, -.654, .012, .313, .76], [.748, .431, .019, .402, .92],
] as const
const old = [
  [-.13, -.773, .031, 1.02, 0], [.346, .217, .031, .99, .07], [-.12, .85, .052, .78, 0], [.608, .588, .054, .93, 0],
] as const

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

interface LunarMap { size: number, height: Float32Array, tone: Float32Array }
let cached: LunarMap | undefined

/** Yields wherever the drawing may pause. */
type Steps<T> = Generator<undefined, T>

function* survey(size: number): Steps<LunarMap> {
  const radius = (size - 4) / 2, middle = size / 2, cells = size * size
  const height = new Float32Array(cells), tone = new Float32Array(cells), relief = new Float32Array(cells)
  const random = sequence(23593)
  const table = Float32Array.from({ length: 65536 }, () => random() - .5)
  const noise = (px: number, py: number) => {
    const i = Math.floor(px), j = Math.floor(py), p = i + (j << 8) & 65535
    let x = px - i, y = py - j
    x = x * x * (3 - 2 * x)
    y = y * y * (3 - 2 * y)
    const top = table[p]! * (1 - x) + table[p + 1 & 65535]! * x
    return top * (1 - y) + (table[p + 256 & 65535]! * (1 - x) + table[p + 257 & 65535]! * x) * y
  }
  const basins = seas.map(([x, y, w, h, turn]) => ({ x, y, w: 1 / w, h: 1 / h, cos: Math.cos(turn), sin: Math.sin(turn) }))
  const row = (j: number) => { for (let i = 0; i < size; i++) {
    const x = (i - middle) / radius, y = (j - middle) / radius, k = j * size + i
    if (x * x + y * y > 1.022) continue
    const a = noise(x * 4.5, y * 4.5), b = noise(x * 11, y * 11), c = noise(x * 28, y * 28), d = noise(x * 68, y * 68)
    const e = noise(x * 145, y * 145), f = noise(x * 290, y * 290), g = random() - .5
    const u = x + .147 * a + .063 * b + .033 * c + .018 * d + .01 * e + .005 * f
    const v = y + .142 * noise(x * 6 + 14, y * 6) + .069 * noise(x * 15 + 13, y * 15) + .04 * noise(x * 32 + 13, y * 32) +
      .019 * noise(x * 74 + 6, y * 74) + .012 * f + .006 * g
    let shore = 4
    for (const s of basins) {
      const mx = u - s.x, my = v - s.y
      if (mx * mx + my * my > .16) continue
      shore = Math.min(shore, ((mx * s.cos + my * s.sin) * s.w) ** 2 + ((my * s.cos - mx * s.sin) * s.h) ** 2)
    }
    const sea = smooth(1.31, .64, shore - .32 * c - .24 * d - .21 * f - .12 * g), hills = 1 - sea * .83
    tone[k] = .913 - .346 * sea + a * .08 + noise(9 * y + 2.3 * x, 8 * x - 2 * y) * .135 + b * .112 + c * .118 + d * .068 +
      (.086 * e + .087 * f + .1 * g) * (.98 - sea * .51)
    height[k] = (.96 * a + .56 * b + .49 * c + .35 * d + .26 * e + .213 * f + .164 * g) * hills - .19 * sea
    relief[k] = hills
  } }
  for (let j = 0; j < size; j++) {
    row(j)
    yield
  }
  const stamp = (cx: number, cy: number, r: number, power: number, fresh: number) => {
    const out = Math.hypot(cx, cy) || .001, z = Math.sqrt(Math.max(.012, 1 - out * out)), sx = cx / out, sy = cy / out
    const px = r * radius, x0 = cx * radius + middle, y0 = cy * radius + middle, reach = px * 1.6 + 1
    for (let j = Math.max(0, Math.floor(y0 - reach)); j <= Math.min(size - 1, y0 + reach); j++) {
      for (let i = Math.max(0, Math.floor(x0 - reach)); i <= Math.min(size - 1, x0 + reach); i++) {
        const a = (i - x0) / px, b = (j - y0) / px, k = j * size + i
        const t = Math.hypot((a * sx + b * sy) / z, a * sy - b * sx) + noise(i * .173, j * .173) * .093
        if (t > 1.6) continue
        const taper = smooth(1.48, 1, t), inside = smooth(1, .66, t)
        const wall = -inside * .45 + .36 * Math.exp(-((t - .96) ** 2) / .025) + (px > 4 ? .24 * smooth(.23, .031, t) : 0)
        height[k] = height[k]! * (1 - inside * power * .38) + wall * power * Math.min(2.1, .32 * px)
        tone[k]! += (taper * .09 - inside * .18) * power + fresh * (.177 * taper + .23 * smooth(.33, .03, t))
      }
    }
  }
  for (let i = 0; i < 15800; i++) {
    if (i % 100 === 99) yield
    const a = random() * 6.283, d = Math.sqrt(1 - random() ** 2), x = d * Math.cos(a), y = d * Math.sin(a)
    const r = .00165 / (random() + .003) ** .57
    // Lava buried most of the older craters in the seas.
    if (random() > relief[Math.round(x * radius + middle) + Math.round(y * radius + middle) * size]! + .011) continue
    stamp(x, y, r, .31 + random() * .68, random() * .25)
  }
  for (const [x, y, r, reach, bright] of young) {
    const spokes = new Float32Array(512)
    for (let i = 0; i < 72; i++) {
      const at = Math.floor(random() * 512), power = random() ** 1.5, width = random() * 4 + .54
      for (let l = -13; l <= 13; l++) spokes[at + l + 512 & 511]! += Math.exp(-l * l / width / width) * power
    }
    const rays = (j: number) => { for (let i = 0; i < size; i++) {
      const dx = (i - middle) / radius - x, dy = (j - middle) / radius - y, d = Math.sqrt(dx * dx + dy * dy)
      if (d > reach * 1.75) continue
      const t = Math.atan2(dy, dx) * 81.487 + 256 + noise(i * .13, j * .13) * 1.54 + noise(i * .055, j * .055) * 2.54
      const f = Math.floor(t), m = t - f, edge = spokes[f & 511]! * (1 - m) + spokes[f + 1 & 511]! * m
      tone[j * size + i]! += bright * (.158 * Math.exp(-d / r / 2.8) + .257 * edge * Math.exp(-d / reach * 2.54)) *
        (1 + noise(i * .23, j * .23) + noise(i * .05, j * .05) * .65)
    } }
    for (let j = 0; j < size; j++) {
      rays(j)
      if (j % 4 === 3) yield
    }
    stamp(x, y, r, 1.16, 1)
  }
  for (const [x, y, r, power, fresh] of old) stamp(x, y, r, power, fresh)
  return { size, height, tone }
}

const detail = 684
let surveying: Steps<LunarMap> | undefined
/** The survey takes a quarter of a second, once. Every picture that waits for
 * it moves the same one on. */
function* surveyDisc(): Steps<LunarMap> {
  while (!cached) {
    surveying ??= survey(detail)
    const step = surveying.next()
    if (step.done) {
      cached = step.value
      surveying = undefined
    } else yield
  }
  return cached
}

export type Tint = readonly [number, number, number]
type Lit = Pick<MoonState, 'sun' | 'shadow' | 'star' | 'radius'>

/** Sunlight and the host's shadow at a point of the disc, right and up. The
 * painting uses it for every pixel, so a test can compare the drawing with
 * the model. */
export function discLight(state: Lit, x: number, y: number, relief = 0) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  const incidence = x * state.sun[0] + y * state.sun[1] + z * state.sun[2]
  return { sunlit: smooth(-.05, .08, incidence + .049 * relief), umbra: hostShade(state, x, y) }
}

/** Paint the disc at its full resolution, a few rows at a time. The canvas
 * changes at the end, all at once. The caller scales it. */
export function* paintDisc(canvas: HTMLCanvasElement, state: Lit, tint: Tint = [1, 1, 1]): Steps<void> {
  const { size, height, tone } = yield* surveyDisc()
  const c = canvas.getContext('2d')
  if (!c) return
  const image = c.createImageData(size, size), { data } = image
  const [lx, up, lz] = state.sun, ly = -up
  const radius = (size - 4) / 2, middle = size / 2, bend = .89
  const row = (j: number) => { for (let i = 1; i < size - 1; i++) {
    const x = (i - middle) / radius, y = (j - middle) / radius, q = x * x + y * y
    if (q > 1.008) continue
    const k = j * size + i, z = Math.sqrt(Math.max(.00001, 1 - q)), h = height[k]!, albedo = tone[k]!
    const a = height[k - 1]! - height[k + 1]!, b = height[k - size]! - height[k + size]!, slope = x * a + y * b
    const nx = x + bend * (a - slope * x), ny = y + bend * (b - slope * y), nz = z * (1 - bend * slope)
    const { sunlit, umbra } = discLight(state, x, -y, h)
    const face = Math.max(0, (lx * nx + ly * ny + lz * nz) / Math.sqrt(nx * nx + ny * ny + nz * nz))
    // Lunar soil returns light toward its source, so a full moon stays
    // bright to the limb and relief stands out along the terminator.
    const scatter = .58 * (2 * face / (face + nz + .047)) ** .7 + .42 * face ** .53
    const v = albedo * sunlit * (.078 + scatter * .922) * 246
    const dark = 1 - smooth(0, .27, lx * x + ly * y + lz * z), earth = dark * (albedo - .6)
    // Sunlight bent through the host's air fills the umbra with copper.
    const deep = umbra * umbra
    data[k * 4] = (9 + v * .997 * tint[0] + earth * 22) * (1 - .28 * umbra - .3 * deep) + 15 * umbra
    data[k * 4 + 1] = (15 + v * tint[1] + earth * 30) * (1 - .62 * umbra - .22 * deep) + 6 * umbra
    data[k * 4 + 2] = (26 + v * .987 * tint[2] + earth * 41) * (1 - .72 * umbra - .2 * deep) + 8 * umbra
    data[k * 4 + 3] = clamp((1 - q) * radius * .54 + .54) * 255
  } }
  for (let j = 1; j < size - 1; j++) {
    row(j)
    if (j % 16 === 0) yield
  }
  canvas.width = canvas.height = size
  c.putImageData(image, 0, 0)
}
