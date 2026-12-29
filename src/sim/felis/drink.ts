import { between, catPose, cycle, headPoint, hinge, point, shift, spanAtLimit, stride, type Cat } from '@waterfallsim/studio/scene/felis/pose'

import { buildFor, shapeTail, type Profile } from '@waterfallsim/studio/scene/felis/profile'

// Seconds and centimetres. The last forepaw waits in the air while the
// other three paws brace. Water, tongue and camera all use this clock.
export const drinkDuration = 6.25
export const waterLevel = -1.35
export const stopDistance = 1.94 * stride
export const bankEdge = stopDistance + 18.9
export const lapStart = 3.75
export const lapCount = 7
export const lapPeriod = .25
export const touchAt = (i: number) => lapStart + (i + .5) * lapPeriod

const clamp = (u: number) => Math.max(0, Math.min(1, u))
const ease = (u: number) => u * u * (3 - 2 * u)
const ramp = (x: number, a: number, b: number) => ease(clamp((x - a) / (b - a)))
const mix = (a: number, b: number, u: number) => a + (b - a) * u

// Zero velocity and acceleration where a stroke meets a rest or reverses.
function stroke(x: number, a: number, b: number) {
  const u = clamp((x - a) / (b - a))
  return u ** 3 * (10 + u * (6 * u - 15))
}

const brakeStart = 1.05, brakeDuration = .59
function approach(t: number) {
  // Cubic Hermite segment from normal walk speed to zero at the pause.
  const u = clamp((t - brakeStart) / brakeDuration)
  const pace = t < brakeStart ? t / cycle : 1.5 + .52 * ease(u) + brakeDuration / cycle * u * (1 - u) ** 2
  // Integrate a smooth stop while the last paw is still swinging.
  const v = clamp((pace - 1.86) / .16)
  const travel = (pace - .16 * v ** 3 * (1 - .5 * v)) * stride
  const fore = pace + .186 * ramp(t, 1.91, 2.31)
  return { pace, fore, travel }
}

// Average just the poll over neighbouring stride phases. The symmetric
// weights keep the head in time with the paws and make seeking stateless.
function steadyHead(cat: Cat, time: number) {
  const step = .028
  if (time >= brakeStart + brakeDuration + 2 * step) return
  const nearby = (t: number) => catPose(approach(t).pace * cycle, 'Walk', 0, .15 + .24 * ramp(t, .65, 1.56))
  for (const offset of [step, 2 * step]) {
    const before = nearby(time - offset), after = nearby(time + offset)
    // Binomial weights 1, 4, 6, 4, 1. The first mix holds 14 of 16 parts.
    const weight = offset === step ? 8 / 14 : 2 / 16
    cat.head = between(cat.head, between(before.head, after.head, .5), weight)
    cat.pitch = mix(cat.pitch, (before.pitch + after.pitch) * .5, weight)
  }
}

// Each final footprint is fixed in world space. Replan only the last
// swing, carrying the original toe roll and vertical lift into the stop.
const landing = [2, 2.206, 1.5, 1.706]
const footprints = [-12.55, 14.16, -18.97, 9.03]
function plant(cat: Cat, index: number, clock: number, brace: number, dip: number, shiftHip: number) {
  const leg = cat.legs[index]!
  const { front, side, foot } = leg
  const end = landing[index]!, swing = front ? .36 : .4
  const u = clamp((clock - end + swing) / swing)
  if (!u) return
  const move = u ** 3 * (10 + u * (6 * u - 15))
  const angle = Math.atan2(foot.x - leg.ankle.x, leg.ankle.y - foot.y)
  const destination = stopDistance + footprints[index]! + (front ? 0 : shiftHip)
  const original = (front ? 11.3 : -16.48 + shiftHip) + stride * (end + .5 * (1 - swing))
  foot.x += clock * stride - cat.travel + move * (destination - original)
  foot.z += side * move * (front ? 1.32 : 1.47)
  if (index === 1) {
    // Fold the wrist back from the supporting leg during the hesitation.
    const hold = 16 * (u * (1 - u)) ** 2
    foot.x -= 1.72 * hold
    foot.y += 1.14 * hold
  }
  // Release the gait oscillator only after the pad has come down.
  const set = ramp(clock, end - .16, end + (index === 1 ? 0 : .015))
  if (clock >= end - 1e-9) {
    foot.x = destination - cat.travel
    foot.y = 1.15
    foot.z = side * (front ? 2.91 : 2.98)
    leg.planted = true
    leg.roll = leg.lift = 0
  }
  const contact = ramp(clock, end, end + .12)
  const weight = index === 1 ? ramp(cat.time, 2.31, 2.52) : index === 0 ? ramp(cat.time, 1.53, 1.73) : contact
  leg.load = leg.planted ? mix(leg.load, front ? .67 + .29 * dip : .67 - .18 * dip, weight) : 0
  const settle = set * brace
  const flex = mix(angle, front ? .15 + .52 * dip : .49 + .35 * dip, settle)
  const length = front ? 2.61 : 6
  leg.ankle = shift(foot, -length * Math.sin(flex), length * Math.cos(flex))
  const rest = front
    ? shift(cat.rib, 4.8 + .83 * side + .64 * dip, -1.03 - .28 * leg.load, side * 3.14)
    : shift(cat.hip, -1 + .59 * side, .31, side * 3.05)
  const start = leg.socket
  const socket = between(start, rest, settle)
  const upper = front ? 9.28 : 9.8, lower = front ? 9.47 : 11.1
  const a = leg.ankle
  const d = Math.hypot(socket.x - a.x, socket.y - a.y, socket.z - a.z)
  const span = mix(d, spanAtLimit(d, upper + lower, 1), ramp(u, 0, .17))
  leg.socket = between(a, socket, Math.min(upper + lower - .001, span) / d)
  leg.joint = hinge(leg.socket, a, upper, lower, front ? -1 : 1)
  const direction = between(shift(leg.blade, -start.x, -start.y, -start.z),
    point(-2.26 + dip, 5.3, side * .4), settle)
  const k = 5.77 / Math.hypot(direction.x, direction.y, direction.z)
  leg.blade = shift(leg.socket, k * direction.x, k * direction.y, k * direction.z)
}

export function drinkPose(seconds: number, profile?: Profile) {
  const build = profile ? buildFor(profile) : {}
  const shiftHip = -(build.length ?? 0)
  const time = Math.max(0, Math.min(drinkDuration, seconds))
  const { pace, fore, travel } = approach(time)
  const notice = ramp(time, .65, 1.56), brace = ramp(time, 1.1, 1.95)
  const dip = ramp(time, 2.03, 3.47), swallow = stroke(time, lapStart + lapCount * lapPeriod, drinkDuration)
  const lean = dip - .3 * swallow
  const beat = (time - lapStart) / lapPeriod
  const active = beat >= 0 && beat < lapCount
  const phase = active ? beat % 1 : 0
  // Let the tongue turn at contact without a dwell. The skull moves on
  // a much smaller, rounder arc, independent of the quick withdrawal.
  const extend = stroke(phase, 0, .5) * (1 - stroke(phase, .5, .93))
  const nod = Math.sin(Math.PI * phase) ** 2
  const squint = .14 * stroke(time, 3.27, lapStart) * (1 - swallow)
  const look = 4 + 15 * notice - 10 * dip + 4 * swallow
  const cat = catPose(pace * cycle, 'Walk', look, .15 + .24 * notice, 0, 0, build)
  steadyHead(cat, time)
  if (fore > pace) cat.legs[1] = catPose(fore * cycle, 'Walk').legs[1]!
  cat.time = time
  cat.travel = travel
  cat.breath = Math.sin(time * 2.9) * .12
  const sway = ramp(time, 1.15, 1.62) * (1 - ramp(time, 2, 2.53))
  cat.hip = between(cat.hip, point(-13.74 + shiftHip + 1.12 * lean, 22.13 + (build.croup ?? 0) - 3.21 * lean, .21), brace)
  cat.rib = between(cat.rib, point(7 + 1.24 * lean, 20.22 - 6.92 * lean, -.74 * sway + .16 * lean), brace)
  for (let i = 0; i < 4; i++) plant(cat, i, i === 1 ? fore : pace, brace, lean, shiftHip)
  cat.brisket = between(cat.brisket, shift(cat.rib, 7.64 + .75 * lean, -5.71 - .82 * lean), brace)
  cat.earSet = .29 * notice + .23 * lean + .17 * Math.sin(Math.PI * ramp(time, 1.64, 1.91)) ** 2
  // Keep the upper lip a short distance above the water while the tip
  // reaches down. The neck starts to extend before the shoulders lower.
  const lower = stroke(time, 1.72, 3.65)
  const sniff = Math.sin(Math.PI * ramp(time, 3.28, 3.79)) ** 2
  cat.pitch = mix(cat.pitch, .776 - .297 * swallow + .009 * nod, lower)
  cat.nodCos = Math.cos(cat.pitch)
  cat.nodSin = Math.sin(cat.pitch)
  const lip = () => headPoint(cat, shift(cat.head, 4.24, -2.36))
  const drop = cat.head.y - lip().y
  // Lower the muzzle 4 mm at contact. The tip still reaches the same
  // point in the pool and the head returns to its old height on the lift.
  const gap = 1.875 + .043 * (1 - nod) - .13 * sniff
  const eyeLine = point(24.83 - 1.65 * swallow + .12 * sniff,
    waterLevel + drop + mix(gap, 7.58, swallow), .58)
  cat.head = between(cat.head, eyeLine, lower)
  // Keep independent motion in the last links after the trunk stops.
  const tail = catPose(time, 'Walk', 0, 0, -.16 - .69 * ramp(time, 1.15, 3.62))
  cat.tail = tail.tail.map(p => shift(p, cat.hip.x - tail.hip.x, cat.hip.y - tail.hip.y, cat.hip.z - tail.hip.z))
  if (profile) shapeTail(cat, profile)
  const mouth = lip()
  const jaw = stroke(phase, 0, .43) * (1 - stroke(phase, .57, 1))
  const tip = shift(mouth, .72 * extend, (waterLevel - mouth.y) * extend, .08 * extend)
  const column = stroke(phase, .5, .62) * (1 - stroke(phase, .72, .90))
  return { cat, mouth, tip, extend, column, phase, jaw, squint, waterLevel, edge: bankEdge - travel }
}

export type Drinking = ReturnType<typeof drinkPose>
