// Adult study rig, centimetres. +X towards nose, +Y up, +Z on the cat's right.
// Camera follows the body. Add travel to x for world-space ground contacts.
export type Point = { x: number, y: number, z: number }
export const point = (x: number, y: number, z = 0): Point => ({ x, y, z })
export const shift = (a: Point, x: number, y: number, z = 0) => point(a.x + x, a.y + y, a.z + z)
export const between = (a: Point, b: Point, t: number) =>
  shift(a, (b.x - a.x) * t, (b.y - a.y) * t, (b.z - a.z) * t)
export const sides = [1, -1] as const
export const turn = Math.PI * 2
export const stride = 32
export const cycle = .70
export type Action = 'Stand' | 'Walk' | 'Stalk'
export const actions: Action[] = ['Stand', 'Walk', 'Stalk']

// A sagittal hinge with a small change of track between the socket and ankle.
// Solve in the plane spanned by the inclined vertical and the forward axis.
function hinge(a: Point, b: Point, upper: number, lower: number, bend: number) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z
  const h = Math.hypot(y, z), d = Math.hypot(x, h)
  const along = (d * d + upper * upper - lower * lower) / (2 * d)
  const off = bend * Math.sqrt(Math.max(0, upper * upper - along * along))
  const k = (along - x * off / h) / d
  return shift(a, (x * along + h * off) / d, k * y, k * z)
}

// The walk reaches furthest as the load rolls from the front pad to the toes.
// These targets are a short-stride fit, with zero slope at the two extrema.
function reach(u: number) {
  const ease = (x: number, a: number, b: number) => a + x * x * (3 - 2 * x) * (b - a)
  if (u < .32) return ease(u / .32, 18.7, 17.9)
  if (u < .64) return ease((u - .32) / .32, 17.9, 20.2)
  if (u < .82) return ease((u - .64) / .18, 20.2, 13.9)
  return ease((u - .82) / .18, 13.9, 18.7)
}

export function catPose(time: number, action: Action) {
  const stalk = action === 'Stalk', moving = action !== 'Stand'
  const period = stalk ? 1.22 : cycle
  const pace = moving ? time / period : 0, distance = stalk ? 22 : moving ? stride : 0
  const wave = (offset: number) => moving ? Math.sin(turn * (pace + offset)) : 0
  const bob = moving ? .4 * Math.cos(turn * (2 * pace - .052)) : 0
  const dip = stalk ? 4.3 : 0
  const rib = point(7, 20.7 + bob - dip, .48 * wave(-.25))
  const hip = point(-13, 21.2 - bob - dip * .76, .58 * wave(-.03))
  const breath = Math.sin(time * 2.9) * .12
  const head = point(stalk ? 22.8 : 20.6, (stalk ? 18 : 25.25) + (moving ? .72 * Math.cos(turn * (2 * pace - .154)) : 0) + breath, rib.z)
  const legs = sides.flatMap(side => [false, true].map(front => {
    const phase = pace - (side < 0 ? .5 : 0) - (front ? .206 : 0)
    const u = phase - Math.floor(phase)
    const duty = (front ? .64 : .60) + (stalk ? .09 : 0)
    const s = moving ? Math.max(0, (u - duty) / (1 - duty)) : 0
    const glide = s ** 3 * (10 + s * (6 * s - 15))
    const lift = 64 * (s * (1 - s)) ** 3
    const step = distance * (duty / 2 - u + glide)
    const load = s ? 0 : moving ? Math.sin(Math.PI * u / duty) : .7
    const foot = point((front ? 11 : -14.5) + step, 1.15 + lift * (stalk ? 1.9 : 3.15), side * (moving ? 1.66 : 2.9))
    const angle = front ? .08 + step * .033 - lift * .72 : .34 + step * .026 + lift * .17
    const length = front ? 2.61 : 6
    const ankle = shift(foot, -length * Math.sin(angle), length * Math.cos(angle))
    const socket = front
      ? shift(rib, 4.1 + step * .38, -.95 - load * .34 - .024 * step * step, side * 3.14)
      : shift(hip, -1 + step * .16, .55 - load * .32 - .012 * step * step, side * 3.05)
    if (front && action === 'Walk') socket.y = foot.y + Math.sqrt(reach(u) ** 2 - (foot.x - socket.x) ** 2)
    const joint = front ? hinge(socket, ankle, 9.28, 9.47, -1) : hinge(socket, ankle, 9.8, 11.1, 1)
    const dx = -2.8 - step * .15, dy = 5.4 + load * .66 - lift * .44
    const k = 5.77 / Math.hypot(dx, dy, .4)
    const blade = shift(socket, dx * k, dy * k, side * .4 * k)
    return { front, side, foot, ankle, joint, socket, blade, planted: !s, load, lift, phase: u }
  }))
  const tail = [shift(hip, -4, 1.6)]
  for (let i = 1; i <= 22; ++i) {
    const u = i / 22
    const pitch = (moving ? -.88 : .62) + 1.5 * u + .44 * Math.sin(4 * u - time * 1.8)
    const yaw = .52 * Math.sin(4 * u - time * 1.89) * u
    tail.push(shift(tail[i - 1]!, -1.34 * Math.cos(pitch) * Math.cos(yaw),
      1.34 * Math.sin(pitch), 1.34 * Math.cos(pitch) * Math.sin(yaw)))
  }
  return { time, rib, hip, head, legs, tail, breath, travel: pace * distance }
}
export type Cat = ReturnType<typeof catPose>
