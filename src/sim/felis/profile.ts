import { shift, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import type { Build } from '@waterfallsim/studio/scene/felis/conformation'

export const bodies = ['Domestic', 'Manx'] as const
export const tails = ['Full', 'Stumpy', 'Riser', 'Rumpy'] as const
export const motions = ['Natural', 'Low trail', 'Upright', 'Tip flick'] as const
export type Profile = {
  body: typeof bodies[number]
  tail: typeof tails[number]
  motion: typeof motions[number]
  carry: number
  curl: number
  sweep: number
}

export const standard = (): Profile => ({
  body: 'Domestic', tail: 'Full', motion: 'Natural', carry: 0, curl: 0, sweep: 1,
})

// Profile fit and projected measurements in docs/cats/FIELD-NOTES.md.
// Keep breed and tail length independent, including fully tailed Manx.
export const manx: Build = { length: -1.25, croup: .6, belly: 1.4, head: .055, faceDepth: .935 }
export const buildFor = (p: Profile): Build => p.body === 'Manx' ? manx : {}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export const arcLength = (points: Point[]) =>
  points.reduce((sum, p, i) => i ? sum + distance(points[i - 1]!, p) : sum, 0)

// Angles in degrees above rearward horizontal at the base, bend and tip.
// 4 Hz poses interpreted from the visible silhouette. The final hook is
// the lead-in at 5.75 s, moved here to bridge the loop. See FIELD-NOTES.
const flick = [
  [38, 70, 157], [29, 22, -21], [42, 48, -99], [83, 58, -79],
  [83, 102, 71], [87, 120, 111], [44, 56, 81], [30, 50, 34],
  [32, 48, 36], [31, 45, 33], [31, 91, 185],
]
export const flickPeriod = flick.length / 4
export const sideAngle = (tail: Point[]) => {
  const a = tail[0]!, b = tail.at(-1)!
  return atan2(b.y - a.y, a.x - b.x) * 180 / PI
}
function flickAngle(time: number, u: number) {
  const t = time * 4, k = Math.floor(t), f = t - k
  const fraction = u < .58 ? u / .58 : (u - .58) / .42
  const j = u < .58 ? 0 : 1
  const tangent = (offset: number) => {
    const key = flick[((k + offset) % flick.length + flick.length) % flick.length]!
    return key[j]! + (key[j + 1]! - key[j]!) * fraction
  }
  // Periodic cubic interpolation keeps the velocity continuous at a key.
  const a = tangent(-1), b = tangent(0), c = tangent(1), d = tangent(2)
  return (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d +
    f * (3 * (b - c) + d - a)))) * PI / 180
}

const links = { Full: 22, Stumpy: 7, Riser: 4, Rumpy: 0 }
const { sin, cos, sqrt, max, atan2, hypot, PI } = Math

// Solve from the sacrum every time, even when seeking in reverse. A branch
// changes the tangent, never the span of a link. Short variants sample the
// proximal part of the arc, so a riser cannot wag like a full-length tip.
export function shapeTail(cat: Cat, profile: Profile) {
  const { motion, tail, curl, sweep, carry } = profile
  const count = links[tail]
  const original = cat.tail
  if (original.length < 2) return
  if (tail === 'Full' && motion === 'Natural' && !curl && sweep === 1 && !carry) return
  const chain = [original[0]!]
  const t = cat.time
  for (let i = 1; i <= count; ++i) {
    const u = i / 22, a = original[i - 1]!, b = original[i]!
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
    const length = distance(a, b)
    const phase = t * 2 * PI / 2.5 - .93 * u
    const bend = max(0, (u - .55) / .45) ** 2
    // Keep yaw continuous when an upright tip starts to curl forward.
    const direction = dx > 0 ? -1 : 1
    let pitch = atan2(dy, direction * hypot(dx, dz)), yaw = atan2(dz * direction, Math.abs(dx))
    if (tail === 'Riser' || tail === 'Stumpy') {
      pitch = tail === 'Riser' ? .96 : .16
      pitch += .14 * sweep * sin(phase) + .36 * u
      yaw = -.24 * u * cos(phase) * sweep
    } else if (motion === 'Low trail') {
      pitch = -.97 + .83 * u ** 2 + .096 * sin(phase) * sweep
      yaw = .22 * sin(phase) * u * sweep
    } else if (motion === 'Upright') {
      pitch = 1.45 + .08 * u + .41 * bend + .115 * sweep * sin(phase)
      yaw = .32 * sin(phase) * u * sweep
    } else if (motion === 'Tip flick') {
      const rest = .63 + .25 * u
      pitch = rest + Math.min(1.15, sweep) * (flickAngle(t, (i - .5) / 22) - rest)
      yaw = sweep * (.13 + .36 * u) * sin(t * 2 * PI / flickPeriod - .93 * u)
    } else {
      yaw *= sweep
    }
    pitch += carry * (.93 - .41 * u) + curl * bend
    const last = chain[i - 1]!
    const y = max(1.25 - last.y, length * sin(pitch))
    const flat = Math.sign(cos(pitch)) * sqrt(max(0, length * length - y * y))
    chain.push(shift(last, -flat * cos(yaw), y, flat * sin(yaw)))
  }
  cat.tail = chain
  cat.carry = carry
  // Frame the envelope once. Following the instantaneous tip pumps the camera.
  cat.tailRise = tail !== 'Full' ? 0 : motion === 'Tip flick' || motion === 'Upright' ? 30 :
    motion === 'Low trail' ? 0 : max(0, carry * 12 + 13)
}
