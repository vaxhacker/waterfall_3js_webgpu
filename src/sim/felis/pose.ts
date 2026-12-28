// Adult study rig, centimetres. +X towards nose, +Y up, +Z on the cat's right.
// Camera follows the body. Add travel to x for world-space ground contacts.
export type Point = { x: number, y: number, z: number }
export const point = (x: number, y: number, z = 0): Point => ({ x, y, z })
export const shift = (a: Point, x: number, y: number, z = 0) => point(a.x + x, a.y + y, a.z + z)
export const between = (a: Point, b: Point, t: number) =>
  shift(a, (b.x - a.x) * t, (b.y - a.y) * t, (b.z - a.z) * t)
export const sides = [1, -1] as const
export const turn = Math.PI * 2
export const stride = 34.5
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
  if (u < .94) return ease((u - .82) / .12, 13.9, 18.35)
  return ease((u - .94) / .06, 18.35, 18.7)
}

// The head leads a search, then the neck follows. A whole sniff spans four
// strides, so the nose doesn't bounce back up every time a paw lands.
export function scentAt(time: number, period: number) {
  const t = time / (period * 4)
  const amount = .5 - .5 * Math.cos(turn * t)
  return amount * (.91 - .09 * Math.cos(turn * t * 5))
}

export function catPose(time: number, action: Action, look = 0, lower = 0, carry = 0, nod = 0) {
  const stalk = action === 'Stalk', moving = action !== 'Stand'
  const period = stalk ? 1.22 : cycle
  const pace = moving ? time / period : 0, distance = stalk ? 22 : moving ? stride : 0
  const wave = (offset: number) => moving ? Math.sin(turn * (pace + offset)) : 0
  const bob = moving ? .4 * Math.cos(turn * (2 * pace - .052)) : 0
  const dip = stalk ? 4.3 : 0
  // The loaded shoulder sinks while the pelvis stays high. Compensate
  // most of that excursion at the poll until the end of weight transfer.
  const yieldAtShoulder = moving ? 1.98 * (.5 - .5 * Math.cos(turn * (2 * pace - .14))) ** 2 : 0
  const rib = point(7, 20.7 + bob - dip - yieldAtShoulder, .48 * wave(-.25))
  const hip = point(-13.74, 22.65 - bob - dip * .76, .58 * wave(-.03))
  const breath = Math.sin(time * 2.9) * .12
  // Sweep the atlas about the base of the neck. The head has its own
  // rotation here, independent of the lateral turn and the back's bob.
  const strideAngle = turn * (2 * pace - .15)
  const neck = (stalk ? .15 : .69) - lower * (stalk ? .72 : lower < 0 ? .69 : 1.35) + (moving ? .041 * Math.cos(strideAngle) : 0)
  // The nose stays nearly level through forepaw touchdown. Let the
  // head settle onto the supporting limb a little later than the ribs.
  const settle = moving ? .47 * (.5 + .5 * Math.cos(turn * (2 * pace - .59))) ** 10 : 0
  const head = shift(rib, 7.2 + 8.06 * Math.cos(neck),
    .4 + 8.06 * Math.sin(neck) + breath - settle + 1.01 * yieldAtShoulder, .31 * wave(-.17))
  const pitch = nod * Math.PI / 180 + Math.max(0, lower) * (.23 + .39 * lower) +
    (moving ? -.025 * Math.cos(strideAngle - 2.58) - .009 * wave(.27) : 0)
  const legs = sides.flatMap(side => [false, true].map(front => {
    const phase = pace - (side < 0 ? .5 : 0) - (front ? .206 : 0)
    const u = phase - Math.floor(phase)
    const duty = (front ? .64 : .60) + (stalk ? .09 : 0)
    const s = moving ? Math.max(0, (u - duty) / (1 - duty)) : 0
    // Flex the carpus early. The hind foot lifts later and follows a
    // lower arc. Both horizontal endpoints remain world-locked.
    const t = s + (front ? .13 : -.08) * s * (1 - s)
    const glide = t ** 3 * (10 + t * (6 * t - 15))
    const arc = s + (front ? .38 : -.11) * s * (1 - s)
    const lift = 16 * (arc * (1 - arc)) ** 2
    const fold = lift * (1 - s) * (front ? 1.44 : .86)
    const roll = fold + (front ? .28 : -.21) * lift * s
    const step = distance * (duty / 2 - u + glide)
    const load = s ? 0 : moving ? Math.sin(Math.PI * u / duty) : .7
    const foot = point((front ? 11.3 : -16.48) + step, 1.15 + lift * (stalk ? 1.86 : front ? 3.22 : 2.85), side * (moving ? (front ? 1.59 : 1.51) + .61 * lift : 2.9))
    // The hock passes over the toes during push-off. The heel comes
    // forward, then folds back as the leg clears the ground.
    const push = moving && !front ? Math.max(0, 1 - ((u - duty + .026) / .166) ** 2) ** 2 : 0
    const angle = front ? .08 + step * .033 - fold * .87 + .33 * lift * s
      : .53 + step * .033 + lift * .32 - .48 * push
    const length = front ? 2.61 : 6
    const ankle = shift(foot, -length * Math.sin(angle), length * Math.cos(angle))
    const socket = front
      ? shift(rib, 4.58 + step * .39, -.95 - load * .34 - .024 * step * step, side * 3.14)
      : shift(hip, -1 + step * .16, .55 - load * .32 - .012 * step * step, side * 3.05)
    if (front && action === 'Walk') socket.y = foot.y + Math.sqrt(reach(u) ** 2 - (foot.x - socket.x) ** 2)
    const joint = front ? hinge(socket, ankle, 9.28, 9.47, -1) : hinge(socket, ankle, 9.8, 11.1, 1)
    const dx = -2.8 - step * .15, dy = 4.9 + load * .52 - lift * .5 - Math.max(0, socket.y - rib.y + .48) * .74
    const k = 5.77 / Math.hypot(dx, dy, .4)
    const blade = shift(socket, dx * k, dy * k, side * .4 * k)
    return { front, side, foot, ankle, joint, socket, blade, planted: !s, load, lift, roll, phase: u }
  }))
  const tail = [shift(hip, -4, 1.6)]
  for (let i = 1; i <= 22; ++i) {
    const u = i / 22
    const pitch = carry * (.93 - .41 * u) + (stalk ? -.86 : moving ? -.37 : .33) + (moving ? 1.54 : 1.93) * u +
      .23 * Math.sin(4 * u - time * 1.8) - .095 - Math.max(0, u - .78) ** 2 * 8
    const yaw = .58 * Math.sin(4 * u - time * 1.89) * u - .31 * u
    tail.push(shift(tail[i - 1]!, -1.34 * Math.cos(pitch) * Math.cos(yaw),
      1.34 * Math.sin(pitch), 1.34 * Math.cos(pitch) * Math.sin(yaw)))
  }
  const angle = look * Math.PI / 180
  return { time, action, rib, hip, head, legs, tail, breath, travel: pace * distance,
    carry, lower, pitch, nodCos: Math.cos(pitch), nodSin: Math.sin(pitch),
    turnCos: Math.cos(angle), turnSin: Math.sin(angle) }
}
export type Cat = ReturnType<typeof catPose>

// One quick closure and a slower recovery. Use the specimen clock so a
// paused frame and a seek through the same instant have identical lids.
export function blinkAt(time: number) {
  const t = (time + 2.17) % 5.41
  const u = Math.min(1, Math.max(0, Math.min((t - 4.88) / .103, (5.29 - t) / .259)))
  return u * u * (3 - 2 * u)
}

// The coat, eyes and internal view pivot together at the back of the skull.
export const headScale = 1.21
export function headDirection(cat: Cat, x: number, y: number, z: number) {
  const forward = x * cat.nodCos + y * cat.nodSin
  return point(forward * cat.turnCos - z * cat.turnSin, y * cat.nodCos - x * cat.nodSin,
    forward * cat.turnSin + z * cat.turnCos)
}
export function headPoint(cat: Cat, p: Point) {
  const { head } = cat
  const v = headDirection(cat, (p.x - head.x) * headScale + 3.8, (p.y - head.y) * headScale,
    (p.z - head.z) * headScale)
  return shift(head, v.x - 3.8, v.y, v.z)
}
