import { developed, falling, lamp, reflected, step, type Finish } from '@waterfallsim/studio/ui/hardware/light'

/** One ring of a turned part, from the ring inside it to `to`. */
export interface Ring {
  /** Its outer radius, in CSS pixels. */
  readonly to: number
  /** What it is made of. A ring without a finish is the bare panel. */
  readonly finish?: Finish
  /** How steeply the surface climbs outwards at `to`. Below 0 it falls away. */
  readonly slope?: number
  /** Start at this slope instead of running on from the ring inside. */
  readonly edge?: boolean
  /** Grooves cut while it turned, which gather light into wedges. */
  readonly spun?: boolean
  /** Ribs for the fingers: how many, and how deep. */
  readonly ribs?: readonly [count: number, depth: number]
  /** Light that never reaches it, from 0 to 1. */
  readonly shade?: number
}

export interface Part {
  readonly rings: readonly Ring[]
  /** Raised shapes that throw a shadow on whatever lies below: radius and height. */
  readonly steps: readonly (readonly [radius: number, height: number])[]
}

export interface Picture {
  /** Its side in device pixels. */
  readonly size: number
  readonly data: Uint8ClampedArray<ArrayBuffer>
}

/** Samples of the profile in each CSS pixel, and of a full turn. */
const fine = 40
const turns = 1024

/** Noise that is the same for the same number on every machine. */
export const grit = (n: number) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x = Math.imul(x ^ x >>> 13, 0xc2b2ae35)
  return ((x ^ x >>> 16) >>> 0) / 4294967296
}

/** Light on a flat face with grooves around its centre, by angle. A groove
 * leans in and out, so it mirrors a whole line across the room. */
const wedges = new Map<number, Float32Array>()
function wedge(rough: number) {
  const known = wedges.get(rough)
  if (known) return known
  const table = new Float32Array(turns)
  let low = Infinity, high = 0
  for (let i = 0; i < turns; i++) {
    const a = i / turns * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a)
    let sum = 0
    for (let k = -14; k <= 14; k++) {
      const lean = k * 0.05, z = 1 / Math.sqrt(1 + lean * lean), side = lean * z
      sum += Math.exp(-0.5 * (lean / 0.3) ** 2) * reflected(2 * z * side * c, 2 * z * side * s, 2 * z * z - 1, rough)
    }
    table[i] = sum
    low = Math.min(low, sum)
    high = Math.max(high, sum)
  }
  // A camera would be set for the metal: nearly white at its brightest.
  for (let i = 0; i < turns; i++) {
    const hair = grit(i >> 2) * (1 - (i & 3) / 4) + grit((i >> 2) + 1 & turns / 4 - 1) * (i & 3) / 4
    table[i] = (0.3 + 1.25 * ((table[i]! - low) / (high - low)) ** 1.35) * (0.93 + 0.14 * hair)
  }
  wedges.set(rough, table)
  return table
}

/** Slope and ring for every radius, and where one sample is not enough. */
function profile({ rings }: Part, density: number) {
  const reach = rings.at(-1)!.to
  const count = Math.ceil(reach * fine) + 2
  const slope = new Float32Array(count), ring = new Uint8Array(count), busy = new Uint8Array(count + fine * 3)
  let at = 0
  for (let i = 0; i < count; i++) {
    const r = i / fine
    while (at < rings.length - 1 && r > rings[at]!.to) at++
    const here = rings[at]!, inner = rings[at - 1]
    const from = inner?.to ?? 0, end = here.slope ?? 0, start = here.edge ? end : inner?.slope ?? 0
    const t = Math.min(1, (r - from) / (here.to - from))
    slope[i] = start + (end - start) * t * t * (3 - 2 * t)
    ring[i] = at
    if (here.ribs) busy[i] = 1
  }
  const near = Math.ceil((0.75 / density + 0.35) * fine)
  for (const { to } of rings) busy.fill(1, Math.max(0, Math.round(to * fine) - near), Math.round(to * fine) + near)
  return { slope, ring, busy, reach }
}

const flat = Math.sqrt(lamp[0] ** 2 + lamp[1] ** 2)
const away = [-lamp[0] / flat, -lamp[1] / flat] as const
/** Shadow under a raised disc, from a light as wide as a window. */
function shadow(x: number, y: number, radius: number, height: number) {
  let sum = 0
  for (let i = 0; i < 4; i++) {
    const far = height * (0.28 + i * 0.3), side = (i & 1 ? 0.12 : -0.12) * height * i * 0.5, blur = 0.45 + far * 0.3
    const dx = x - away[0] * far + away[1] * side, dy = y - away[1] * far - away[0] * side
    sum += 1 - step(radius - blur, radius + blur, Math.sqrt(dx * dx + dy * dy))
  }
  return sum / 4
}

/** Shades a part seen from straight above, once, at the screen's own
 * density. Around it the picture holds only its shadow, so it can lie on any
 * panel. `turn` moves the ribs, in radians. */
export function turned(part: Part, side: number, density: number, turn = 0): Picture {
  const { rings, steps } = part
  const { slope, ring, busy, reach } = profile(part, density)
  const size = Math.round(side * density)
  const data = new Uint8ClampedArray(size * size * 4)
  const middle = side / 2, last = ring.length - 1
  const grid = density > 2 ? 3 : 4
  // Nothing falls further than this from the highest step.
  const limit = Math.max(...steps.map(([radius, height]) => radius + height * 1.6 + 1))
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const cx = (column + 0.5) / density - middle, cy = middle - (row + 0.5) / density
      const centre = Math.sqrt(cx * cx + cy * cy)
      if (centre > limit && centre > reach + 1) continue
      const n = busy[Math.round(centre * fine)] ? grid : 1
      let r = 0, g = 0, b = 0, solid = 0, dim = 0
      for (let k = 0; k < n * n; k++) {
        const x = cx + ((k % n + 0.5) / n - 0.5) / density, y = cy + ((Math.floor(k / n) + 0.5) / n - 0.5) / density
        const d = Math.sqrt(x * x + y * y)
        const index = Math.round(d * fine)
        const here = index > last ? undefined : rings[ring[index]!]
        const finish = here?.finish
        let lit = 1 - (here?.shade ?? 0)
        for (let i = 0; i < steps.length; i++) {
          const radius = steps[i]![0]
          if (d <= radius) continue
          lit *= (1 - (finish ? 0.66 : 0.6) * shadow(x, y, radius, steps[i]![1])) * (1 - 0.5 * Math.exp((radius - d) / 0.8))
        }
        if (!here || !finish) {
          dim += 1 - lit
          continue
        }
        const c = d > 1e-4 ? x / d : 1, s = d > 1e-4 ? y / d : 0
        let nx = -slope[index]! * c, ny = -slope[index]! * s
        if (here.ribs) {
          const phase = (Math.atan2(y, x) + turn) * here.ribs[0]
          const rib = Math.sin(phase) * here.ribs[1]
          nx -= s * rib
          ny += c * rib
          lit *= 0.7 + 0.3 * Math.cos(phase)
        }
        const z = 1 / Math.sqrt(1 + nx * nx + ny * ny)
        nx *= z
        ny *= z
        let mirror: number
        if (here.spun) {
          const groove = Math.round(d * density * 1.6)
          const a = Math.atan2(y, x) / (2 * Math.PI) + 1 + (grit(groove) - 0.5) * 0.022
          mirror = wedge(finish.rough)[Math.floor(a * turns) % turns]! * (0.95 + 0.1 * grit(groove + 977))
        } else mirror = reflected(2 * z * nx, 2 * z * ny, 2 * z * z - 1, finish.rough)
        const graze = (1 - z) ** 5 * (1 - finish.rough), matt = falling(nx, ny, z)
        const { body, gloss } = finish
        r += lit * (body[0] * matt + (gloss[0] + (1 - gloss[0]) * graze) * mirror)
        g += lit * (body[1] * matt + (gloss[1] + (1 - gloss[1]) * graze) * mirror)
        b += lit * (body[2] * matt + (gloss[2] + (1 - gloss[2]) * graze) * mirror)
        solid++
      }
      const at = (row * size + column) * 4
      // A pixel shared with the panel mixes the part's colour with the shadow.
      const cover = solid + dim
      if (!cover) continue
      data[at] = developed(r / Math.max(solid, 1)) * solid / cover
      data[at + 1] = developed(g / Math.max(solid, 1)) * solid / cover
      data[at + 2] = developed(b / Math.max(solid, 1)) * solid / cover
      data[at + 3] = 255 * cover / (n * n)
    }
  }
  return { size, data }
}
