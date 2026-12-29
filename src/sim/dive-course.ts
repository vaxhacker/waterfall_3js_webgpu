import { settingGroup } from './setting-group'
import type { Terrain } from './terrain'

export const routes = ['West spur', 'West ledge', 'West chute', 'East chute', 'East ledge', 'East spur']
export const colours = ['Coral', 'Pacific', 'Marigold', 'Orchid']

/** One suit digit per ledge. Empty positions have no effect on the other starts. */
export function readDivers(value: unknown) {
  if (typeof value !== 'string' || (value && !/^[0-4]{6}$/.test(value)) || value === '000000')
    throw Error('Invalid diving party')
  return value
}

export const diveSettings = settingGroup({
  lock: 'Wildlife',
  texts: {
    divers: [
      '',
      'Place swimmers at the waterfall. Each lit route has one swimmer and ends on a low bank.',
      readDivers,
    ],
  },
  words: 'plunge people human diver swimmer jump cliff walk shore',
})

export interface Course {
  x: number
  z: number
  dx: number
  dz: number
  height: number
  shore: number
  distance: number
  bend?: number
  approach: number[]
  // One height sample per 5 cm for each foot, including the toes and heel.
  soles?: number[][]
  landing?: number[]
  holds?: number[]
}

// In the motion lab the same swimmer crosses a dimensioned section of the pool.
export const specimen: Course = {
  x: 0,
  z: 0,
  dx: 1,
  dz: 0,
  height: 6.4,
  distance: 11,
  shore: 0.24,
  approach: Array(23).fill(6.4),
}

// Arc length stays in metres. The swimmer turns during the submerged glide,
// then follows the tangent at the end of the arc for every stroke.
export function siteAt(c: Course, along: number, side = 0) {
  let dx = c.dx,
    dz = c.dz,
    x = c.x,
    z = c.z
  if (c.bend && along > 4.45) {
    const radius = 1.29 / c.bend
    const arc = Math.min(1.29, along - 4.45)
    const yaw = arc / radius
    const sn = Math.sin(yaw),
      co = Math.cos(yaw)
    dx = c.dx * co + c.dz * sn
    dz = c.dz * co - c.dx * sn
    x += 4.45 * c.dx + radius * (c.dz - dz)
    z += 4.45 * c.dz + radius * (dx - c.dx)
    along -= 4.45 + arc
  }
  return { x: x + along * dx - side * dz, z: z + along * dz + side * dx, dx, dz }
}

const courses = new WeakMap<Terrain, (Course | null)[]>()

/** Search upstream from the pool, testing the actual final height field, including placed rocks.
 * A gap in the list stays a gap. Never move a saved swimmer to a different route. */
export function diveCourses(t: Terrain) {
  let found = courses.get(t)
  if (!found) {
    found = routes.map((_, i) => findCourse(t, i))
    courses.set(t, found)
  }
  return found
}

function findCourse(t: Terrain, index: number): Course | null {
  const side = index < 3 ? -1 : 1,
    lane = Math.floor(Math.abs(index - 2.5))
  // Offset the foot position slightly within a slot before giving up a ledge.
  for (const offset of [0, -0.21, 0.21]) {
    for (let ray = 0; ray < 29; ray++) {
      const turn = Math.ceil(ray / 2) * (ray % 2 ? 0.033 : -0.033)
      const angle = side * (0.2 + lane * 0.076 + turn)
      const dx = Math.sin(angle),
        dz = Math.cos(angle)
      const x = side * (0.46 + 0.69 * lane + offset)
      for (let k = 0; k < 4; k++) {
        const z = -3.26 - k * 0.12
        const height = t.at(x, z)
        if (height < 3 || height > 13) continue
        const c: Course = { x, z, dx, dz, height, distance: 0, shore: 0, approach: [] }
        const ground = (at: number, across = 0) => {
          const q = siteAt(c, at, across)
          const cell = t.cell(q.x, q.z)
          if (cell < 0 || (t.solid && t.footprint(q.x, q.z, 0.09, 0.09) === Infinity)) return Infinity
          return t.heights[cell]!
        }
        // First reject a dry pool or a wall under the entry point.
        const hit = siteAt(c, 4.07)
        if (t.footprint(hit.x, hit.z, 0.24, 0.24) > -1.55) continue
        for (let j = 0; j <= 22; j++) {
          const y = ground(-j / 10)
          if (
            Math.max(
              Math.abs(y - height) * 0.5,
              Math.abs(ground(-j / 10, 0.14) - y),
              Math.abs(ground(-j / 10, -0.14) - y),
            ) > 0.35 ||
            Math.abs((c.approach[j - 1] ?? y) - y) > 0.18
          )
            break
          c.approach.push(y)
        }
        if (c.approach.length < 23) continue
        let clear = true
        for (let j = 1; j <= 44; j++) {
          const d = j / 10
          const limit = d < 3.4 ? height + 0.24 - (Math.max(0, d - 0.85) * height) / 2.7 : -1.55
          if (Math.max(ground(d), ground(d, 0.23), ground(d, -0.23)) > limit) {
            clear = false
            break
          }
        }
        if (!clear) continue
        for (const yaw of [0, -0.26, 0.26, -0.52, 0.52, -0.78, 0.78, -1, 1]) {
          c.bend = side * yaw
          if (finishCourse(t, c, ground)) return c
        }
        break
      }
    }
  }
  return null
}

function finishCourse(t: Terrain, c: Course, ground: (at: number, across?: number) => number) {
  let d = 0
  // Stop at the first shore. A promising bank behind an island cannot be reached.
  for (let j = 45; j <= 180; j++) {
    const along = j / 10
    const q = siteAt(c, along)
    if (along < 5.8) {
      if (t.footprint(q.x, q.z, 0.28, 0.28) > -1.55) return false
    } else if (ground(along) >= 0.04) {
      d = along
      break
    } else if (j % 2 === 0) {
      const behind = siteAt(c, along - 1.05)
      if (t.footprint(behind.x, behind.z, 0.5, 0.5) > -0.94) return false
    }
  }
  if (d < 7.4 || ground(d) > 0.78 || ground(d + 0.35) < 0.04 || ground(d + 0.35) > 0.86) return false
  // At a bend the hands and feet follow the current tangent, outside the centreline.
  for (let j = 44; j <= 57; j++) {
    const q = siteAt(c, j / 10)
    for (const reach of [-1.02, -0.64, 0.72, 1.23]) {
      const x = q.x + reach * q.dx,
        z = q.z + reach * q.dz
      if (t.footprint(x, z, 0.18, 0.18) < -1.49) continue
      return false
    }
  }
  const bank = ground(d + 0.52)
  if (
    bank < 0.06 ||
    bank > 0.84 ||
    Math.abs(bank - ground(d)) > 0.38 ||
    [0.28, 0.5, 0.68].some(a => [-0.14, 0, 0.14].some(b => Math.abs(ground(d + a, b) - bank) > 0.23)) ||
    [-0.4, -0.22, 0, 0.22, 0.4].some(b => ground(d - 0.45, b) > -0.32 || ground(d - 0.19, b) > 0.15)
  )
    return false
  const feet = [-1, 1]
  const sole = (at: number, offset: number) => {
    let top = -Infinity
    for (let n = -1; n <= 3; n++) {
      const x = at + n * 0.064
      top = Math.max(top, ground(x, offset - 0.04), ground(x, offset + 0.04))
    }
    return top
  }
  c.soles = feet.map(sign => Array.from({ length: 44 }, (_, n) => sole(-n * 0.05, sign * 0.1)))
  c.landing = feet.map(sign => sole(d + 0.49 + 0.049 * sign, sign * 0.114))
  c.holds = feet.map(sign => sole(d + 0.19, sign * 0.21))
  if (
    c.soles.some(row => row.some(h => !Number.isFinite(h))) ||
    c.landing.some(h => Math.abs(bank - h) > 0.19) ||
    c.holds.some(h => Math.abs(bank - h) > 0.29) ||
    [-0.38, 0.38].some(b => ground(d + 0.04, b) > bank + 0.12) ||
    [-0.31, 0.31].some(b => ground(d, b) > bank + 0.06)
  )
    return false
  c.shore = bank
  c.distance = d
  return true
}
