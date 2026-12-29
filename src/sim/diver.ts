import { Vector3 as V } from 'three'
import type { Course } from './dive-course'

const rad = Math.PI / 180
const tau = 2 * Math.PI
const mix = (a: number, b: number, w: number) => a + w * (b - a)
const clamp = (x: number) => Math.max(0, Math.min(1, x))
function ease(x: number) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
function curve(x: number, knots: number[]) {
  for (let i = 2; i < knots.length; i += 2) {
    if (x <= knots[i]!)
      return mix(knots[i - 1]!, knots[i + 1]!, ease((x - knots[i - 2]!) / (knots[i]! - knots[i - 2]!)))
  }
  return knots[knots.length - 1]!
}

export const launch = 2.48
export const stroke = 1.36
const rise = 1.54
const up = (a: number) => new V(Math.sin(a * rad), Math.cos(a * rad), 0)
const forward = (a: number) => up(a + 90)

export function diveTiming(c: Course, gravity = 9.81, level = 0) {
  const g = Math.max(1, gravity)
  const startY = c.height + 0.913 - level
  const flight = (rise + Math.sqrt(rise * rise + 2 * g * startY)) / g
  const impact = launch + flight
  const speed = 3.93 / flight
  const surface = impact + 1.35
  const haul = surface + (c.distance - 1.07 - 5.74) / 1.36
  return { g, speed, impact, flight, surface, haul, end: haul + 2.52, level }
}
export type DiveTiming = ReturnType<typeof diveTiming>

export const phases = ['Walk', 'Load', 'Dive', 'Entry', 'Glide', 'Crawl', 'Shore'] as const
export function movement(t: number, timing: DiveTiming) {
  return t < 1.85
    ? 0
    : t < launch
      ? 1
      : t < timing.impact - 0.12
        ? 2
        : t < timing.impact + 0.19
          ? 3
          : t < timing.surface
            ? 4
            : t < timing.haul
              ? 5
              : 6
}

// The launch point is the origin in the horizontal plane. The hip passes
// the water at +4.07 m. Match the velocity there before braking underwater.
export function path(c: Course, t: number, timing: DiveTiming) {
  const { g, flight, impact, surface, haul, speed, level } = timing
  const air = t - launch,
    u = t - impact,
    bank = t - haul
  const step = clamp(t / 1.85) * 3.25
  const load = ease((t - 1.81) / 0.32),
    push = ease((t - 2.328) / 0.152)
  if (air < 0) {
    const x = -0.12 - (3.25 - step) * 0.56 - load * 0.29 + push * 0.55
    const h = -10 * x,
      k = Math.max(0, Math.floor(h))
    const floor = mix(c.approach[k]!, c.approach[k + 1]!, clamp(h - k))
    return {
      x,
      y: floor + 0.932 - 0.021 * Math.cos(tau * step) * (1 - load) - 0.343 * load + 0.324 * push,
      tilt: 5 + 39 * load - 15 * ease((t - 2.24) / 0.12) - 7 * push,
      step,
      load,
      push,
    }
  }
  if (u < 0)
    return {
      x: 0.14 + speed * air,
      y: c.height + 0.913 + rise * air - (g * air * air) / 2,
      tilt: 22 + 150 * (air / flight) * (1.48 - (0.48 * air) / flight),
      step,
      load,
      push,
    }
  if (t < surface) {
    const f = u / 1.35
    const y =
      -0.105 -
      0.92 * (1 - Math.exp((-u * (g * flight - rise)) / 0.92)) * (1 - ease((u - 0.13) / 1.22)) +
      0.105 * (1 - ease(f))
    return {
      x: mix(4.07, 5.74, f) + (speed * 1.35 - 1.67) * f * (1 - f) ** 2,
      y: level + y,
      tilt: curve(u, [0, 172, 0.42, 96, 0.92, 65, 1.35, 84]),
      step,
      load,
      push,
    }
  }
  const roll = Math.sin((tau * (t - surface)) / stroke)
  // Roll into a short breath during recovery and settle before reaching the lip.
  const cruise = ease((t - surface) / 0.27) * (1 - ease((bank + 0.81) / 0.62))
  const breath = cruise * Math.max(0, Math.sin(tau * ((t - surface) / stroke + 0.11))) ** 3
  const lift = ease((bank + 0.64) / 0.86)
  const high = c.holds ? Math.max(...c.holds, c.shore) : c.shore
  const hoist = Math.min(0.45, Math.max(0, high - level - 0.12)) * lift
  if (bank < 0)
    return {
      x: 5.74 + 1.36 * (t - surface),
      y: level - 0.105 + 0.094 * breath + 0.021 * roll * (1 - ease((bank + 0.35) / 0.35)) + hoist,
      tilt: 84 + cruise * 5 - 8 * breath + roll * 2 * (1 - ease((bank + 0.35) / 0.35)) - 24 * lift,
      step,
      load,
      push,
    }
  return {
    x: c.distance + curve(bank, [0, -1.07, 0.36, -0.83, 0.92, -0.36, 1.46, 0.23, 1.99, 0.5]),
    y: mix(
      level - 0.105 + hoist,
      (c.landing ? Math.min(...c.landing) : c.shore) + 0.964,
      curve(bank, [0, 0, 0.36, 0.15, 0.92, 0.52, 1.46, 0.8, 2.03, 1]),
    ),
    tilt: curve(bank, [0, 84, 0.38, 77, 1, 65, 1.38, 47, 2, 5]) - 24 * lift * (1 - ease(bank / 0.74)),
    step,
    load,
    push,
  }
}

function joint(a: V, b: V, pole: V, l: number, r: number) {
  const dir = b.clone().sub(a)
  const distance = Math.max(0.001, Math.min(l + r - 0.00001, dir.length()))
  dir.normalize()
  const d = (distance * distance + l * l - r * r) / (2 * distance)
  const bend = pole.clone().addScaledVector(dir, -dir.dot(pole)).normalize()
  return a
    .clone()
    .addScaledVector(dir, d)
    .addScaledVector(bend, Math.sqrt(Math.max(0, l * l - d * d)))
}

export const bones = { thigh: 0.456, shin: 0.445, arm: 0.312, forearm: 0.263 }
const { thigh, shin, arm, forearm } = bones
export function diverPose(c: Course, t: number, timing = diveTiming(c)) {
  const { x, y, tilt, step, load, push } = path(c, t, timing)
  const swing = (1 - load) * Math.sin(Math.PI * step)
  const crawl = ease((t - timing.surface + 0.37) / 0.8) * (1 - ease((t - timing.haul + 0.77) / 0.62))
  const lap = (t - timing.surface) / stroke
  const roll = crawl * Math.sin(tau * (lap + 0.11))
  const leave = t - timing.haul
  const stand = ease((leave - 1.28) / 0.69)
  const dive = ease((t - launch) / 0.19)
  const U = up(tilt),
    F = forward(tilt)
  const side = new V(0, 0, 1)
  const shoulders = side.clone().applyAxisAngle(U, 0.48 * roll - 0.14 * (1 - load) * Math.cos(step * Math.PI))
  const pelvis = new V(x, y, 0.031 * swing)
  const chest = pelvis.clone().addScaledVector(U, 0.522)
  const look =
    tilt -
    curve(t, [0, 0, 1.86, 0, 2.25, 5, launch, 4, launch + 0.41, 0, timing.impact, 2, timing.surface, 12]) +
    3 * stand
  const face = forward(look).applyAxisAngle(up(look), -1.08 * crawl * Math.max(0, roll) ** 2)
  const neck = chest.clone().addScaledVector(U, 0.082)
  const head = neck.clone().addScaledVector(up(look), 0.122).addScaledVector(face, 0.028)
  const limbs = (sign: number) => {
    const hip = pelvis.clone().addScaledVector(side, 0.095 * sign)
    const shoulder = chest.clone().addScaledVector(shoulders, 0.182 * sign)
    // Freeze the stance foot in terrain coordinates. Interpolate only in swing.
    const local = step + (sign > 0 ? 0 : 1)
    const phase = local % 2
    const moving = clamp((phase - 1.12) / 0.88)
    const track = -0.12 - 3.25 * 0.56 + 0.28 + (step - phase + 2 * ease(moving)) * 0.56
    const gather = sign > 0 ? clamp((t - 1.62) / 0.3) : clamp((t - 1.24) / 0.38)
    const plant =
      sign > 0
        ? mix(Math.max(-2.15, track), -0.19, ease(gather))
        : mix(Math.min(-0.17, track), -0.17, ease(gather))
    const index = sign > 0 ? 1 : 0
    const foot = c.soles?.[index]
    const at = -20 * plant,
      k = Math.min(42, Math.floor(at))
    const ground = foot ? mix(foot[k]!, foot[k + 1]!, clamp(at - k)) + 0.012 : c.height
    const lift =
      Math.sin(Math.PI * moving) * (1 - ease((t - 1.51) / 0.22)) +
      (sign > 0 ? 0.44 * Math.sin(Math.PI * gather) : 0)
    const ankle = new V(plant + 0.022 * push, ground + 0.074 + 0.163 * lift + 0.126 * push, sign * 0.1)
    const kick = crawl * Math.sin(tau * 3 * lap + (sign * Math.PI) / 2)
    const straight = hip
      .clone()
      .addScaledVector(
        up(tilt - 1 - kick * 10 - curve(t, [launch, 0, 2.77, 32, 2.86, 25, 3.17, 2, 3.5, 0])),
        -0.9005 + 0.009 * kick,
      )
      .addScaledVector(side, -0.043 * sign)
    ankle.lerp(straight, dive)
    const climb = ease((leave - 0.62 - (sign === 1 ? 0 : 0.22)) / 0.87)
    const toeUp = 1 - ease((leave - 1.28) / 0.48)
    const finish = new V(
      c.distance + 0.49 + 0.049 * sign,
      (c.landing?.[index] ?? c.shore) + 0.074 + 0.14 * toeUp,
      sign * 0.114,
    )
    ankle.lerp(finish, climb)
    const over = ease((ankle.x - c.distance + 0.59) / 0.31)
    if (over > 0)
      ankle.y = Math.max(
        ankle.y,
        mix(timing.level - 0.34, (c.landing?.[index] ?? c.shore) + 0.074 + 0.155 * toeUp, over),
      )
    const leg = ankle
      .clone()
      .sub(hip)
      .clampLength(0.12, thigh + shin - 0.0001)
    ankle.copy(hip).add(leg)
    // Keep the knee facing forwards even when the ankle passes under the pelvis.
    const pole = new V(-leg.y, leg.x, 0.09 * leg.length() * sign * ease(leave / 0.6))
    const knee = joint(hip, ankle, pole, thigh, shin)
    const pitch = mix(
      mix(
        23 * lift + 34 * push,
        tilt + 94 + kick * 6 - curve(t, [launch, 0, 2.77, 36, 2.86, 28, 3.17, 4, 3.5, 0]),
        dive,
      ),
      0,
      ease((leave - 0.33) / 0.53),
    )
    const toe = ankle.clone().addScaledVector(forward(pitch), 0.171).addScaledVector(up(pitch), -0.047)
    const heel = ankle.clone().addScaledVector(forward(pitch), -0.052).addScaledVector(up(pitch), -0.042)

    const sweep = curve(t, [0, 0, 1.75, 0, 2.025, -39, 2.126, 34, 2.26, 117, 2.375, 174, 2.78, 178])
    const reach = ease((t - 2.3) / 0.4)
    const upper = 180 - sweep + sign * 18 * Math.cos(step * Math.PI) * (1 - load)
    const bend = (19 - sign * 7 * Math.cos(step * Math.PI)) * (1 - load) + 15 * load * (1 - reach) + 3 * reach
    const elbow = shoulder
      .clone()
      .addScaledVector(up(tilt + upper), arm)
      .addScaledVector(side, sign * (0.048 - 0.112 * reach))
    const wrist = elbow
      .clone()
      .addScaledVector(up(tilt + upper - bend), forearm)
      .addScaledVector(side, -0.084 * reach * sign)
    // The first pull starts from streamline. Blending directly into the
    // opposite arm's finish folds the forearm back against the shoulder.
    const armStroke =
      sign === 1
        ? crawl
        : ease((t - timing.surface + 0.56) / 0.31) * (1 - ease((t - timing.haul + 0.77) / 0.62))
    const cycle = Math.max(0, lap + (sign === 1 ? 0 : 0.5)) % 1
    // Catch, pull, finish and bent-elbow recovery. The far arm trails half a cycle.
    const a = curve(
      cycle,
      [0, 0, 0.235, 5, 0.39, 83, 0.56, 167, 0.65, 216, 0.742, 267, 0.85, 319, 0.95, 357, 1, 360],
    )
    const b = curve(
      cycle,
      [0, 4, 0.235, 23, 0.39, 148, 0.55, 180, 0.65, 184, 0.742, 266, 0.85, 370, 0.95, 374, 1, 364],
    )
    const recover = Math.sin(Math.PI * clamp((cycle - 0.53) / 0.43))
    const pull = shoulder
      .clone()
      .addScaledVector(up(tilt + a), arm)
      .addScaledVector(side, sign * (0.055 + 0.27 * recover))
    const palm = pull
      .clone()
      .addScaledVector(up(tilt + b), forearm)
      .addScaledVector(side, (-0.09 + 0.26 * recover) * sign)
    elbow.lerp(pull, armStroke)
    wrist.lerp(palm, armStroke)
    const grab = ease((leave + 0.73) / 0.51)
    if (grab > 0) {
      const end = shoulder.clone().add(new V(0.073, -0.57, sign * 0.033))
      const lip = c.holds?.[index] ?? c.shore
      const plantHand = ease((leave + 0.07) / 0.46)
      const ledge = new V(
        c.distance + 0.18,
        lip +
          0.067 +
          0.15 * (1 - plantHand) +
          0.14 * ease((lip - 0.36) / 0.29) * Math.sin(Math.PI * clamp((leave - 0.13) / 0.93)),
        sign * 0.21,
      ).lerp(end, stand)
      wrist.lerp(ledge, grab)
      elbow.lerp(joint(shoulder, wrist, new V(-1, 0.48, sign * 0.13), arm, forearm), grab)
    }
    elbow.sub(shoulder).setLength(arm).add(shoulder)
    wrist.sub(elbow).setLength(forearm).add(elbow)
    const fingers = wrist.clone().sub(elbow).normalize()
    // Fold the palm flat on the rock, then let it hang free as the torso rises.
    const reachUp = 1 - ease((leave + 0.04) / 0.43)
    fingers.lerp(new V(1, 0.71 * reachUp, 0), grab * (1 - stand))
    const hand = fingers.setLength(0.174).add(wrist)
    return { hip, knee, ankle, toe, heel, shoulder, elbow, wrist, hand }
  }
  return { pelvis, chest, neck, head, face, axis: up(look), shoulders, near: limbs(1), far: limbs(-1), tilt }
}
export type DiverPose = ReturnType<typeof diverPose>
