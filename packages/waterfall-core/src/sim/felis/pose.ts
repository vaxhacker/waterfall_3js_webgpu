import type { Build } from '@waterfallsim/studio/scene/felis/conformation'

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
export type Action = 'Stand' | 'Walk' | 'Stalk' | 'Fold' | 'Reach' | 'Sniff' | 'Cradle'
export const actions: Action[] = ['Stand', 'Walk', 'Stalk', 'Fold', 'Reach', 'Sniff', 'Cradle']

// A sagittal hinge with a small change of track between the socket and ankle.
// Solve in the plane spanned by the inclined vertical and the forward axis.
export function hinge(a: Point, b: Point, upper: number, lower: number, bend: number) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z
  const h = Math.hypot(y, z), d = Math.hypot(x, h)
  const along = (d * d + upper * upper - lower * lower) / (2 * d)
  const off = bend * Math.sqrt(Math.max(0, upper * upper - along * along))
  const k = (along - x * off / h) / d
  return shift(a, (x * along + h * off) / d, k * y, k * z)
}

// Ease into a constraint without switching velocity at the crossing. The
// width goes to zero at toe contact so a stance stays exactly flat.
function softMax(a: number, b: number, width: number) {
  const blend = Math.max(0, width - Math.abs(a - b))
  return Math.max(a, b) + (blend ? .25 * blend * blend / width : 0)
}

function softMin(a: number, b: number, width: number) {
  return -softMax(-a, -b, width)
}

// A straight two-link chain is singular. Ease the shoulder or hip toward
// the ankle before full extension so the joint can reverse without a snap.
// The rational falloff matches position, slope and curvature at entry.
export function spanAtLimit(distance: number, length: number, scale: number) {
  const margin = .96 * scale
  const end = length - .055 * scale
  if (distance <= end - margin) return distance
  const t = (distance - end + margin) / margin
  return end - margin / (1 + t + t * t)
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

export function catPose(time: number, action: Action, look = 0, lower = 0, carry = 0, nod = 0, build: Build = {}) {
  const stalk = action === 'Stalk', moving = stalk || action === 'Walk'
  const folded = action === 'Fold', reaching = action === 'Reach'
  const cradle = action === 'Cradle', sniff = action === 'Sniff'
  const period = stalk ? 1.22 : cycle
  const pace = moving ? time / period : 0, distance = moving ? (stalk ? 22 : stride) + (build.stride ?? 0) : 0
  const wave = (offset: number) => moving ? Math.sin(turn * (pace + offset)) : 0
  const bob = moving ? .4 * Math.cos(turn * (2 * pace - .052)) : 0
  const dip = folded ? 10.4 : stalk ? 4.3 : 0
  // The loaded shoulder sinks while the pelvis stays high. Compensate
  // most of that excursion at the poll until the end of weight transfer.
  const foreDelay = .206 + (build.lag ?? 0)
  const foreClock = pace - foreDelay + .5 * ((build.legs?.[1]?.timing ?? 0) + (build.legs?.[3]?.timing ?? 0))
  const support = (delay: number) => .5 + .5 * Math.cos(turn * 2 * (foreClock - delay))
  const yieldAtShoulder = moving ? (stalk ? 1.16 : 1.98) * support(.114) ** 2 : 0
  const shoulder = build.shoulder ?? 0, croup = build.croup ?? 0
  const shoulderHeight = folded ? Math.max(-.8, Math.min(1.1, shoulder)) : shoulder
  const hipHeight = folded ? 10.8 + Math.max(-1, Math.min(.95, croup)) : (reaching ? 15.3 : 22.65) + croup
  const rib = point(7, 20.7 + shoulderHeight + bob - dip - yieldAtShoulder, .48 * wave(-.25))
  const hip = point((folded ? -8.65 : -13.74) - (build.length ?? 0), hipHeight - bob - (stalk ? dip * .76 : 0), .58 * wave(-.03))
  if (cradle) {
    // Reclining on the pelvis, with the lumbar spine rounded toward the back.
    hip.x = -5.45 - .4 * (build.length ?? 0)
    hip.y = 9 + .31 * croup
    rib.x = 2.3
    rib.y = 18.8 + .46 * shoulder
  } else if (sniff) {
    hip.x = -7.2 - .5 * (build.length ?? 0)
    hip.y = 14.1 + .5 * croup
    rib.y = 11.7 + .42 * shoulder
  }
  const breath = Math.sin(time * 2.9) * .12
  // Sweep the atlas about the base of the neck. The head has its own
  // rotation here, independent of the lateral turn and the back's bob.
  const strideAngle = turn * (2 * pace - .15)
  const restAngle = folded ? -.18 : reaching ? .11 : stalk ? .15 : .69
  const neck = restAngle - lower * (stalk ? .72 : lower < 0 ? .69 : 1.35) +
    (moving ? .041 * Math.cos(strideAngle) : 0)
  // The nose stays nearly level through forepaw touchdown. Let the
  // head settle onto the supporting limb a little later than the ribs.
  const settle = moving ? (stalk ? .26 : .47) * support(.15) ** 4 : 0
  const head = shift(rib, (folded ? 3.8 : 7.2) + (build.neck ?? 0) + 8.06 * Math.cos(neck),
    .4 + 8.06 * Math.sin(neck) + breath - settle + 1.01 * yieldAtShoulder, folded ? 4.15 : .31 * wave(-.17))
  if (cradle) {
    head.x = rib.x + 7.52 + .48 * (build.neck ?? 0)
    head.y = rib.y + 5.66 + breath - 2.4 * lower
  }
  if (sniff) {
    head.x = rib.x + 6.75 + .58 * (build.neck ?? 0)
    head.y = 6.6 + breath - 1.5 * lower
    // Brief sweeps over the same patch while the feet stay put.
    head.z = 2.92 + .47 * Math.sin(time * 2.3)
    head.x += .41 * Math.sin(3.4 * time)
  }
  const faceDepth = build.faceDepth ?? 1
  const pitch = sniff ? Math.min(1.13, (46 + nod) * Math.PI / 180 + lower * .31)
    : nod * Math.PI / 180 + Math.max(0, lower) * (.23 + .39 * lower) +
    (moving ? -.025 * Math.cos(strideAngle - 2.58) - .009 * wave(.27) : 0)
  if (sniff) {
    const skull = headScale * (1 + (build.head ?? 0))
    const floor = (x: number, y: number) => (3.8 + x * skull * faceDepth) * Math.sin(pitch) + y * skull * Math.cos(pitch)
    head.y = Math.max(head.y, .13 + Math.max(floor(5.28, 1.37), floor(3.16, 3.54))) +
      .64 * (1 - Math.cos(time * 2.3))
  }
  if (folded) {
    // Leave enough clearance for the chin as the user lowers the head.
    const skull = headScale * (1 + (build.head ?? 0))
    head.y = Math.max(head.y, .45 + skull * 3.94 + Math.max(0, Math.sin(pitch)) * (3.8 + 2.63 * skull))
  }
  const legs = sides.flatMap(side => [false, true].map(front => {
    const adjustment = build.legs?.[(side < 0 ? 2 : 0) + Number(front)]
    const phase = pace - (side < 0 ? .5 : 0) - (front ? foreDelay : 0) + (adjustment?.timing ?? 0)
    const u = phase - Math.floor(phase)
    const duty = (front ? .64 : .60) + (stalk ? .09 : 0)
    const s = moving ? Math.max(0, (u - duty) / (1 - duty)) : 0
    // Flex the carpus early. The hind foot lifts later and follows a
    // lower arc. Both horizontal endpoints remain world-locked.
    const recovery = Math.sin(Math.PI * Math.min(1, s / (front ? .69 : .67))) ** 2
    const t = s + (front ? .13 + .095 * recovery : -.08) * s * (1 - s)
    const glide = t ** 3 * (10 + t * (6 * t - 15))
    const arc = s + (front ? .38 : -.11) * s * (1 - s)
    const lift = 16 * (arc * (1 - arc)) ** 2
    const fold = lift * (1 - s) * (front ? 1.44 : .86)
    // The phalanges trail during recovery. Turn the heel over the toes
    // shortly after toe-off, then spread and extend before landing.
    // Delay the initial curl to keep the toes from whipping under the
    // wrist. Return to the fitted arc by the middle of the swing.
    const early = Math.sin(Math.PI * Math.min(1, s * 2)) ** 2
    const roll = cradle ? (front ? .54 : .22) : front ? fold + .69 * lift * s + 1.13 * recovery - .33 * early
      : fold + 1.33 * recovery - .15 * lift * s - .14 * early
    const step = distance * (duty / 2 - u + glide)
    // In a two-paw reach the far paw is just clearing the lip while
    // the near toes take weight. Keep the other three contacts fixed.
    const hovering = reaching && front && side < 0
    const load = s || hovering || cradle ? 0 : moving ? Math.sin(Math.PI * u / duty) : .7
    // A brief heel lift lets the hind toes clear the ground while the
    // hock is still behind the body. Zero velocity at either end.
    const release = front ? 0 : .48 * Math.sin(Math.PI * Math.min(1, s / .28)) ** 2
    const arcHeight = lift * Math.max(1.1, (stalk ? 1.86 : front ? 3.22 : 2.85) + (build.lift ?? 0))
    // Lift the outside of the curled toe bed as well as its pad centre.
    const toeRise = 2.19 * Math.sin(roll) - .42 * (1 - Math.cos(roll))
    const height = release + (moving ? softMax(arcHeight, toeRise, .5 * arcHeight) : 0)
    const track = (moving ? (front ? 1.59 : 1.51) + .61 * lift : 2.9) + (build.track ?? 0)
    // In the low rest the hind metatarsus lies along the floor. The
    // shoulder slides back while the forefeet tuck beneath the chin.
    const contactX = front ? (folded ? 14.15 : reaching ? 22.5 : 11.3) : hip.x + (folded ? 5.3 : reaching ? .15 : -2.74)
    const offset = adjustment?.offset ?? 0
    const foot = point(contactX + step + (folded ? Math.min(front ? 3.5 : 2.92, offset) : offset),
      1.15 + height + (hovering ? 1.24 + .12 * Math.sin(2.9 * time) : 0), side * Math.max(1.32, track + (folded && !front ? 1.74 : 0)))
    if (cradle) {
      foot.x = (front ? 17.9 + .43 * side : .42) + (front ? .36 : .21) * offset
      foot.y = front ? 15.1 + 1.06 * side + .28 * breath : 6.2
      foot.z = side * (front ? 4.43 : 1.66)
    } else if (sniff) {
      foot.x = (front ? 9.3 : hip.x + 3.6) + .78 * offset
      foot.z = side * (front ? 5.35 : 4) + (front ? -1.1 : 0)
    }
    // The hock passes over the toes during push-off. The heel comes
    // forward, then folds back as the leg clears the ground.
    const push = moving && !front ? Math.max(0, 1 - ((u - duty + .026) / .166) ** 2) ** 2 : 0
    // As weight passes over the front foot the palm stays down and the
    // wrist yields behind it. The effect vanishes smoothly at both transfers.
    const transfer = Math.max(0, (u / duty - .62) / .38)
    const yieldAtWrist = front && moving && !s ? .34 * load ** 3 - .21 * Math.sin(Math.PI * transfer) ** 2 : 0
    const swing = front ? .08 + step * .042 - fold * 1.04 + .64 * lift * s + yieldAtWrist
      : .53 + step * .033 + lift * (.32 - .76 * (1 - s)) - .48 * push
    // A heel may pass its toes at push-off. Blend out that freedom as
    // the limb returns under load, including during fitted playback.
    const flex = adjustment?.flex ?? 0
    const toeOff = Math.max(0, 1 - ((u - duty + .019) / .17) ** 2) ** 2
    const trail = Math.min(0, flex) * recovery * (1 - s)
    const minimum = front ? -1.05 : .035 - .91 * toeOff + trail
    const cushion = moving ? .09 : 0
    const swingAngle = softMax(minimum, softMin(1.26, swing + flex, cushion), cushion)
    const angle = action === 'Stand' ? (front ? .11 + .16 * flex : .34 + .33 * flex)
      : cradle ? (front ? 1.84 : 1.21) + .17 * flex
      : sniff ? (front ? .42 : .82) + .28 * flex
      : folded ? Math.min(1.39, Math.max(1.13, 1.28 + .21 * flex))
      : reaching && front ? Math.min(1.32, Math.max(.58, 1.06 + flex))
      : swingAngle
    const bone = 1 + (build.limb ?? 0)
    const length = (front ? 2.61 : 6) * bone
    const ankle = shift(foot, -length * Math.sin(angle), length * Math.cos(angle))
    const socket = front
      ? shift(rib, (reaching ? 6.2 : 4.58) + step * .39, -.95 - load * .34 - .024 * step * step, side * 3.14)
      : shift(hip, -1 + step * .16, .55 - load * .32 - .012 * step * step, side * 3.05)
    socket.x += adjustment?.socket ?? 0
    if (cradle && !front) socket.z = side * 2.24
    if (cradle && front) {
      socket.y += .82
      socket.z = side * 4.18
    }
    if (folded && front) socket.y -= 1.72 * side
    if (reaching && front) socket.y -= 1.23
    if (front && action === 'Walk') {
      const span = reach(u) * bone
      const y = foot.y + Math.sqrt(Math.max(0, span ** 2 - (foot.x - socket.x) ** 2))
      socket.y = y + (build.shoulder ?? 0) * .62 + (build.blade ?? 0)
    }
    // Keep each bone rigid even at full extension. The shoulder glides
    // over the ribs and the pelvis follows the load instead of pulling the
    // supporting paw off its fixed point on the ground.
    const upper = (front ? 9.28 : 9.8) * bone, lower = (front ? 9.47 : 11.1) * bone
    if (action === 'Stand' && front) {
      // A standing forearm carries weight almost vertically. Slide the
      // scapula along the ribs to support the carpus, keeping both lengths.
      const drift = 1.14 * bone
      socket.x = Math.min(ankle.x + upper - drift, Math.max(ankle.x + .58 * bone, socket.x))
      const rise = Math.sqrt(lower ** 2 - drift ** 2) +
        Math.sqrt(Math.max(0, upper ** 2 - (socket.x - ankle.x + drift) ** 2))
      socket.y = ankle.y + Math.sqrt(Math.max(0, rise ** 2 - (socket.z - ankle.z) ** 2))
    }
    if (folded && front) {
      // Keep the elbow out of the floor at the longest horizontal reach.
      const span = Math.sqrt(Math.max(0, lower * lower - (ankle.y - 2.18) ** 2))
      const elbow = ankle.x - span
      socket.y = Math.max(socket.y, 2.18 + Math.sqrt(Math.max(0, upper ** 2 - (socket.x - elbow) ** 2)))
    }
    socket.y = softMax(ankle.y + 1.9, socket.y, moving ? .65 : 0)
    const d = Math.hypot(socket.x - ankle.x, socket.y - ankle.y, socket.z - ankle.z)
    const span = moving ? spanAtLimit(d, upper + lower, bone) : Math.min(d, upper + lower - .0001)
    if (span < d) Object.assign(socket, between(ankle, socket, span / d))
    const joint = hinge(socket, ankle, upper, lower, front ? -1 : 1)
    const dx = -2.8 - step * .15, dy = 4.9 + load * .52 - lift * .5 - Math.max(0, socket.y - rib.y + .48) * .74
    const k = 5.77 / Math.hypot(dx, dy, .4)
    const blade = shift(socket, dx * k, dy * k, side * .4 * k)
    return { front, side, foot, ankle, joint, socket, blade, planted: !s && !hovering && !cradle, load, lift: hovering ? .4 : lift, roll, phase: u }
  }))
  const tail = [shift(hip, -4, folded ? -3.81 : reaching ? .84 : 1.6)]
  let restHeight = 0, tailRise = 0
  for (let i = 1; !build.tailless && i <= 22; ++i) {
    const u = i / 22
    if (build.tail) {
      const j = (i - 1) * 3, a = build.tail[j]!, b = build.tail[j + 1]!, c = build.tail[j + 2]!
      const delta = time - (build.reference ?? 0)
      const sweep = .17 * u * Math.sin(2.7 * delta), bend = carry * (.93 - .41 * u) + .07 * u * Math.sin(3.9 * delta)
      const lift = carry * (.93 - .41 * u)
      restHeight += b * Math.cos(lift) - a * Math.sin(lift)
      tailRise = Math.max(tailRise, restHeight)
      const x = a * Math.cos(bend) + b * Math.sin(bend)
      const dy = b * Math.cos(bend) - a * Math.sin(bend)
      const base = tail[i - 1]!
      const y = Math.max(.95 - base.y, dy)
      // Once the tail touches the floor, deflect the remaining length along it.
      const flat = Math.hypot(x, c)
      const radius = Math.sqrt(Math.max(0, flat * flat + dy * dy - y * y))
      const direction = Math.atan2(c, x || -1e-9) + sweep
      tail.push(shift(base, radius * Math.cos(direction), y, radius * Math.sin(direction)))
      continue
    }
    const pitch = carry * (.93 - .41 * u) + (folded || reaching
      ? -.28 - .37 * Math.cos(5 * u) + .07 * Math.sin(time * 1.6) * u
      : (stalk ? -.86 : moving ? -.37 : .33) + (moving ? 1.54 : 1.93) * u +
        .23 * Math.sin(4 * u - time * 1.8) - .095 - Math.max(0, u - .78) ** 2 * 8)
    const yaw = .58 * Math.sin(4 * u - time * 1.89) * u - .31 * u
    const prev = tail[i - 1]!
    const dy = Math.max(.95 - prev.y, 1.34 * Math.sin(pitch))
    const span = Math.sign(Math.cos(pitch)) * Math.sqrt(Math.max(0, 1.34 ** 2 - dy * dy))
    tail.push(shift(prev, -span * Math.cos(yaw), dy, span * Math.sin(yaw)))
  }
  // Surface of the brisket moves with the reaching shoulder. A lifted
  // head draws the front of the chest up and away from the forelimbs.
  const reachX = softMax(legs[1]!.socket.x, legs[3]!.socket.x, moving ? 1.34 : 0) - rib.x - 4.58
  const brisket = shift(rib, (reaching ? 10.3 : 7.98) + .34 * reachX + 1.42 * Math.sin(neck),
    (reaching ? -8.55 : -6.31) + 2.69 * Math.sin(neck))
  if (cradle) Object.assign(brisket, shift(rib, 7.3, -2))
  const earSet = cradle ? 1 : sniff ? .58 : folded ? 1 : reaching ? .42 : 0
  const angle = look * Math.PI / 180
  return { time, action, earSet, faceDepth, brisket, tailRise, skull: headScale * (1 + (build.head ?? 0)), belly: build.belly ?? 0, rib, hip, head, legs, tail, breath, travel: pace * distance,
    carry, lower, pitch, nodCos: Math.cos(pitch), nodSin: Math.sin(pitch),
    turnCos: Math.cos(angle), turnSin: Math.sin(angle) }
}
export type Cat = ReturnType<typeof catPose>

// Pinnae rotate outward and fold against the skull at rest. This is
// shared by the geometry and the photographic landmark projection.
export function earTip(cat: Cat, side: number) {
  if (cat.action === 'Cradle') {
    // The near ear splays laterally against the support.
    return side > 0 ? point(-3.36, 4.53, 5.91) : point(-.1, 6.79, -4.69)
  }
  if (cat.action === 'Sniff') return side > 0 ? point(-.56, 6.23, 4.59) : point(-.6, 5.39, -4.98)
  const fold = cat.earSet * (side > 0 ? 1 : .44)
  const flat = cat.action === 'Fold' && side < 0
  return point(-1.01 + .24 * Math.sin(2.36 * cat.time + side) - (flat ? -.37 : .76) * fold,
    6.44 - 2.75 * fold - 3.4 * Math.max(0, 1 - cat.faceDepth), side * (4.53 + (flat ? 3.12 : cat.action === 'Reach' ? -1.96 : -.13) * fold))
}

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
// A compact skull shortens the face along its own axis before rotation.
// Use the inverse scale on normals to keep eyelids and fur lit together.
export function headNormal(cat: Cat, n: Point) {
  if (cat.faceDepth === 1) return headDirection(cat, n.x, n.y, n.z)
  const x = n.x / cat.faceDepth
  const k = Math.hypot(n.x, n.y, n.z) / (Math.hypot(x, n.y, n.z) || 1)
  return headDirection(cat, x * k, n.y * k, n.z * k)
}
export function headPoint(cat: Cat, p: Point) {
  const { head, skull } = cat
  const v = headDirection(cat, (p.x - head.x) * skull * cat.faceDepth + 3.8, (p.y - head.y) * skull,
    (p.z - head.z) * skull)
  return shift(head, v.x - 3.8, v.y, v.z)
}
