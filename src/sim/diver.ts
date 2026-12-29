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
// Cubic Hermite interpolation. Zero the tangent at an extremum only.
// Easing to rest at every observation put a hitch in the rotation and pull.
function motion(x: number, keys: readonly number[]) {
  const last = keys.length - 2
  if (x <= keys[0]!) return keys[1]!
  if (x >= keys[last]!) return keys[last + 1]!
  let i = 0
  while (x > keys[i + 2]!) i += 2
  const slope = (j: number) => (keys[j + 3]! - keys[j + 1]!) / (keys[j + 2]! - keys[j]!)
  function velocity(j: number) {
    if (!j || j === last) return 0
    const a = slope(j - 2),
      b = slope(j)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const h = keys[i + 2]! - keys[i]!
  const u = (x - keys[i]!) / h
  return (
    mix(keys[i + 1]!, keys[i + 3]!, ease(u)) + h * u * (1 - u) * ((1 - u) * velocity(i) - u * velocity(i + 2))
  )
}

export const launch = 2.48
// Each swimmer keeps a characteristic rhythm. Delay shifts the catch
// within the cycle without changing the time the hand meets the water.
const strokes = [
  { period: 1.36, delay: 0.025, amplitude: 1, high: 0.72, style: 'Steady crawl', relaxed: true, opening: 0 },
  { period: 1.81, style: 'Long glide', glide: true, opening: 7, delay: 0.148, amplitude: 0.78, high: 0 },
  { period: 1.17, delay: 0, style: 'Sprint crawl', sprint: true, opening: -12, amplitude: 1.1, high: 0.24 },
  { period: 1.54, style: 'High recovery', opening: 3, delay: 0.058, amplitude: 0.9, high: 0.81 },
]
const recoveryLead = 0.116
const rise = 1.54
// Lift the heels and extend the knees at the lip. A standing-height
// release drove the toes back through the ledge during plantar flexion.
const releaseHeight = 1.027
const up = (a: number) => new V(Math.sin(a * rad), Math.cos(a * rad), 0)
const forward = (a: number) => up(a + 90)

// Tracks contain [time, value] pairs. Gather, underwater
// glide and bank use seconds. The dive runs from toe-off (0) to fingertip
// contact (1). Stroke time runs from one reach to the next on the same arm.
// Rotation angles are in degrees, unwrapped across each inversion.
function track(...pairs: [number, number][]) {
  const keys = pairs.flat()
  return (time: number) => motion(time, keys)
}
const windup = {
  swing: track([0, 0], [1.75, 0], [2.025, -39], [2.13, 25], [2.235, 90], [2.37, 158], [launch, 184]),
  elbow: track([1.78, 0], [2.04, 20], [2.2, 48], [2.34, 29], [launch, 6]),
}
const dive = {
  pitch: track(
    [0, 16],
    [0.08, 34],
    [0.16, 65],
    [0.25, 121],
    [0.34, 140],
    [0.5, 151],
    [0.63, 157],
    [0.81, 156],
    [1, 166],
    [1.11, 172],
  ),
  fold: track([0, 0], [0.11, 0.24], [0.24, 1], [0.38, 0.86], [0.57, 0.52], [0.81, 0]),
  look: track([0, 0], [0.12, 16], [0.2, 11], [0.3, -7], [0.5, -17], [0.75, -8], [1, -6]),
  legs: track(
    [0, 18],
    [0.075, -5],
    [0.17, -34],
    [0.23, -32],
    [0.33, -4],
    [0.53, 43],
    [0.65, 84],
    [0.79, 132],
    [0.92, 148],
    [1, 155],
    [1.11, 163],
  ),
  knees: track([0, 16], [0.074, 8], [0.21, 14], [0.33, 7], [0.6, 6], [0.82, 10], [1, 7]),
  arms: track(
    [0, 12],
    [0.08, 14],
    [0.15, 2],
    [0.24, -43],
    [0.39, -49],
    [0.47, -57],
    [0.54, -86],
    [0.625, -149],
    [0.71, -180],
    [0.85, -196],
    [1, -190],
  ),
  spread: track(
    [0, 8],
    [0.085, 31],
    [0.165, 62],
    [0.235, 43],
    [0.34, 15],
    [0.46, 11],
    [0.55, 34],
    [0.635, 30],
    [0.72, 10],
    [0.83, -7],
    [1, -7],
  ),
  elbow: track([0, 5], [0.11, 9], [0.2, 9], [0.31, 6], [0.5, 5], [0.59, 12], [0.7, 4], [0.9, 2]),
}
const glide = {
  arch: track([0, 0], [0.21, 0.62], [0.43, 1], [0.69, 0.49], [0.95, 0]),
  look: track([0, 0], [0.36, 17], [0.91, 24], [1.35, 6]),
  ankles: track([0, 0], [0.17, 10], [0.41, 36], [0.72, 18], [1.07, -6], [1.35, 0]),
}
const stroke = {
  sprint: track(
    [0, 0],
    [0.05, 0.158],
    [0.12, 0.282],
    [0.2, 0.356],
    [0.3, 0.452],
    [0.4, 0.495],
    [0.5, 0.576],
    [0.65, 0.722],
    [0.73, 0.812],
    [0.8, 0.87],
    [0.925, 0.946],
    [1, 1],
  ),
  rhythm: track(
    [0, 0],
    [0.12, 0.01],
    [0.29, 0.034],
    [0.46, 0.046],
    [0.59, 0.075],
    [0.705, 0.084],
    [0.8, 0.068],
    [0.92, 0.006],
    [1, 0],
  ),
  rotation: track(
    [0, 0],
    [0.185, 2],
    [0.3, 11],
    [0.385, 44],
    [0.466, 108],
    [0.545, 156],
    [0.62, 194],
    [0.707, 226],
    [0.805, 268],
    [0.876, 316],
    [0.961, 354],
    [1, 360],
  ),
  elbowOut: track(
    [0, 7],
    [0.16, 5],
    [0.32, 21],
    [0.43, 35],
    [0.545, 23],
    [0.637, 22],
    [0.736, 40],
    [0.82, 31],
    [0.936, 12],
    [1, 7],
  ),
  recovery: track([0.48, 0], [0.6, 0.5], [0.705, 0.95], [0.78, 1], [0.867, 0.77], [0.945, 0]),
  scoop: track([0, 0], [0.11, 0.76], [0.25, 1], [0.42, 0.9], [0.51, 0.72], [0.65, 0]),
  reach: track([0.12, 0], [0.28, 0.8], [0.42, 1], [0.53, 0.84], [0.615, 0.43], [0.7, 0]),
  lead: track([0, 0], [0.17, 31], [0.28, 18], [0.38, 17], [0.5, 0]),
  stretch: track([0.12, 0], [0.28, 7], [0.35, 10], [0.425, 12], [0.503, -6], [0.6, -32], [0.71, 0]),
  lift: track([0.49, 122], [0.609, 118], [0.7, 140], [0.76, 186], [0.82, 266], [0.875, 336], [0.94, 367]),
  swing: track([0.53, 0], [0.63, 66], [0.732, 54], [0.83, 20], [0.94, 0]),
  down: track(
    [0, 0.17],
    [0.18, 0.14],
    [0.285, 0.44],
    [0.375, 0.89],
    [0.462, 0.88],
    [0.54, 0.71],
    [0.617, 0.27],
    [0.68, -0.05],
    [0.747, -0.12],
    [0.8, 0.1],
    [0.872, 0.33],
    [0.93, 0.31],
    [1, 0.17],
  ),
  ahead: track(
    [0, 0.97],
    [0.18, 0.98],
    [0.285, 0.87],
    [0.375, 0.24],
    [0.462, -0.15],
    [0.54, -0.66],
    [0.617, -0.95],
    [0.66, -0.92],
    [0.72, -0.6],
    [0.788, 0.04],
    [0.85, 0.69],
    [0.92, 0.95],
    [1, 0.97],
  ),
  outside: track(
    [0, -0.17],
    [0.16, -0.14],
    [0.31, -0.19],
    [0.43, -0.47],
    [0.535, -0.26],
    [0.62, 0.05],
    [0.69, 0.48],
    [0.77, 0.96],
    [0.82, 0.84],
    [0.884, 0.38],
    [0.95, -0.07],
    [1, -0.17],
  ),
  catch: track([0.27, 0], [0.352, 3], [0.412, 18], [0.463, 33], [0.56, 51], [0.61, 59], [0.695, 11]),
  wrist: track(
    [0, 4],
    [0.14, 3],
    [0.29, 13],
    [0.42, -3],
    [0.56, -13],
    [0.645, -14],
    [0.74, -21],
    [0.84, 12],
    [0.95, 11],
    [1, 4],
  ),
}
const climb = {
  travel: track([-0.32, -1.505], [0, -1.07], [0.36, -0.83], [0.92, -0.36], [1.46, 0.23], [1.99, 0.5]),
  hoist: track([0, 0], [0.36, 0.17], [0.92, 0.59], [1.46, 0.79], [2.03, 1]),
  lean: track([0, 84], [0.38, 77], [1, 65], [1.38, 47], [2, 5]),
  release: track([0.62, 0], [0.88, 0.6], [1.05, 1], [1.33, 0.94], [1.77, 0]),
}

export function diveTiming(c: Course, gravity = 9.81, level = 0, suit = 0) {
  const g = Math.max(1, gravity)
  const startY = c.height + releaseHeight - level
  const flight = (rise + Math.sqrt(rise * rise + 2 * g * startY)) / g
  const impact = launch + flight
  const speed = 3.93 / flight
  // Normalise the pike to first hand contact. The hips follow about a metre later.
  const entry = launch + (rise + Math.sqrt(rise * rise + 2 * g * (startY - 1.2))) / g
  const surface = impact + 1.35
  const haul = surface + (c.distance - 1.07 - 5.74) / 1.36
  const rhythm = strokes[suit] ?? strokes[0]!
  // Count half-strokes. If the exit is very close, glide straight to it.
  const pulls = Math.max(0, Math.floor((2 * (haul - surface - 0.23)) / rhythm.period))
  return { g, speed, impact, entry, flight, surface, haul, end: haul + 2.52, level, pulls, ...rhythm }
}
export type DiveTiming = ReturnType<typeof diveTiming>

export const phases = ['Walk', 'Load', 'Dive', 'Entry', 'Glide', 'Crawl', 'Shore'] as const
export function movement(t: number, timing: DiveTiming) {
  return t < 1.85
    ? 0
    : t < launch
      ? 1
      : t < timing.entry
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
    drive = clamp((t - 2.3) / (launch - 2.3)),
    push = ease(drive)
  if (air < 0) {
    const x =
      -0.12 -
      (3.25 - step) * 0.56 -
      load * 0.29 +
      push * 0.55 -
      speed * (launch - 2.3) * drive * drive * (1 - drive)
    const h = -10 * x,
      k = Math.max(0, Math.floor(h))
    const floor = mix(c.approach[k]!, c.approach[k + 1]!, clamp(h - k))
    return {
      x,
      y:
        floor +
        0.932 -
        0.021 * Math.cos(tau * step) * (1 - load) -
        0.343 * load +
        (releaseHeight - 0.589) * push -
        rise * (launch - 2.3) * drive * drive * (1 - drive),
      tilt: 5 + 39 * load - 22 * ease((t - 2.19) / 0.19) - 6 * push,
      step,
      load,
      push,
    }
  }
  if (u < 0)
    return {
      x: 0.14 + speed * air,
      y: c.height + releaseHeight + rise * air - (g * air * air) / 2,
      tilt: dive.pitch(air / (timing.entry - launch)),
      step,
      load,
      push,
    }
  if (t < surface) {
    // Start braking sooner at low water. Preserve the incoming vertical
    // velocity even when the clearance below the hands changes.
    const braking = 0.92 - 0.368 * clamp(-level / 0.4)
    const f = u / 1.35
    const y =
      -0.105 -
      braking * (1 - Math.exp((-u * (g * flight - rise)) / braking)) * (1 - ease((u - 0.13) / 1.22)) +
      0.105 * (1 - ease(f))
    return {
      x: mix(4.07, 5.74, f) + (speed * 1.35 - 1.67) * f * (1 - f) ** 2,
      y: level + y,
      tilt: motion(u, [
        0,
        dive.pitch(flight / (timing.entry - launch)),
        0.1,
        164,
        0.31,
        115,
        0.56,
        79,
        0.85,
        64,
        1.31,
        84,
      ]),
      step,
      load,
      push,
    }
  }
  const phase = tau * ((t - surface) / timing.period - recoveryLead)
  const roll = Math.cos(2 * phase - 0.45)
  // Roll into a short breath during recovery and settle before reaching the lip.
  const cruise = ease((t - surface) / 0.27) * (1 - ease((bank + 0.81) / 0.62))
  const breath = cruise * Math.max(0, Math.cos(phase - 3.87)) ** 3
  const lift = ease((bank + 0.62) / 0.87) * ease((t - surface) / 0.29)
  const high = c.holds ? Math.max(...c.holds, c.shore) : c.shore
  const hoist = Math.min(0.78, Math.max(0, high - level - 0.12)) * lift
  if (bank < 0)
    return {
      x: 5.74 + 1.36 * (t - surface),
      y: level - 0.105 + cruise * (0.018 * breath - 0.027 - 0.017 * roll) + hoist,
      tilt: 84 + cruise * (1.1 + 2.8 * roll) - 6.5 * breath - 24 * lift,
      step,
      load,
      push,
    }
  return {
    x: c.distance + climb.travel(bank),
    y: mix(level - 0.105 + hoist, (c.landing ? Math.min(...c.landing) : c.shore) + 0.964, climb.hoist(bank)),
    tilt: climb.lean(bank) - 24 * lift * (1 - ease(bank / 0.74)),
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
  const lap = (t - timing.surface) / timing.period - recoveryLead
  const phase = tau * lap
  // Roll toward the pulling arm, clear the returning elbow, then breathe
  // over the lifted shoulder. The pelvis follows a little later.
  const roll = crawl * Math.cos(phase - 0.76)
  const hipRoll = crawl * Math.cos(phase - 1.38)
  const breath = crawl * Math.max(0, Math.cos(phase - 3.88)) ** 2
  const leave = t - timing.haul
  const stand = ease((leave - 1.28) / 0.69)
  const release = ease((t - launch) / 0.17)
  const flight = (t - launch) / (timing.entry - launch)
  const under = t - timing.impact
  const fold = dive.fold(flight)
  const arch = glide.arch(under)
  const bendBack =
    15 * load * (1 - push) +
    29 * fold -
    19 * arch +
    9 * ease((leave + 0.52) / 0.44) * (1 - stand) +
    crawl * (4 * Math.sin(2 * phase - 1.37) - 5) -
    6 * breath
  const side = new V(0, 0, 1)
  const sway = crawl * (0.048 * Math.cos(phase - 0.38))
  const spine = up(tilt - bendBack / 2)
    .addScaledVector(side, -sway)
    .normalize()
  const ribs = up(tilt + bendBack / 2)
    .addScaledVector(side, sway * 1.42)
    .normalize()
  const hips = side
    .clone()
    .applyAxisAngle(spine, 0.3 * hipRoll + 0.095 * (1 - load) * Math.cos(step * Math.PI))
  const shoulders = side
    .clone()
    .applyAxisAngle(ribs, 0.63 * roll - 0.14 * (1 - load) * Math.cos(step * Math.PI))
  const pelvis = new V(x, y, 0.031 * swing + 0.021 * hipRoll)
  const waist = pelvis.clone().addScaledVector(spine, 0.261)
  const chest = waist.clone().addScaledVector(ribs, 0.261)
  const look =
    tilt -
    6 * load * (1 - push) +
    dive.look(flight) -
    glide.look(under) +
    3 * stand -
    11 * breath +
    3 * crawl * Math.sin(2 * phase - 0.33)
  const face = forward(look).applyAxisAngle(up(look), -1.25 * breath + 0.12 * roll)
  const neck = chest.clone().addScaledVector(ribs, 0.082)
  const head = neck.clone().addScaledVector(up(look), 0.122).addScaledVector(face, 0.028)
  const limbs = (sign: number) => {
    const hip = pelvis.clone().addScaledVector(hips, 0.095 * sign)
    const shoulder = chest
      .clone()
      .addScaledVector(shoulders, 0.182 * sign)
      .addScaledVector(ribs, sign * crawl * 0.048 * Math.cos(phase - 0.27))
    // Freeze the stance foot in terrain coordinates. Interpolate only in swing.
    const local = step + (sign > 0 ? 0 : 1)
    const footPhase = local % 2
    const moving = clamp((footPhase - 1.12) / 0.88)
    const track = -0.12 - 3.25 * 0.56 + 0.28 + (step - footPhase + 2 * ease(moving)) * 0.56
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
    const ankle = new V(plant + 0.022 * push, ground + 0.074 + 0.163 * lift + 0.116 * push, sign * 0.1)
    // The thigh reverses first. The knee yields while the ankle is still
    // rising and the foot then straightens on the downbeat.
    const beat = 3 * phase + (sign > 0 ? 0 : Math.PI)
    const kick = timing.amplitude * crawl * (1 + 0.14 * sign * Math.sin(phase - 0.28))
    const reachBack = Math.sin(beat - 0.45)
    const kneeBend = 7 + 28 * ((1 + Math.sin(beat + 0.45)) * 0.5) ** 2
    // Let the feet trail as the chest turns over. Reopen from the hip, then
    // soften the knees as the first underwater wave reaches the ankles.
    const lag = glide.ankles(under)
    // The leg line opens at a different rate on each take. Keep the
    // same toe-off, fingertip contact and underwater streamline.
    const opening = timing.opening * ease((flight - 0.29) / 0.37) * (1 - ease(under / 0.1))
    const extension = dive.legs(flight) + opening
    const legAngle =
      mix(extension, tilt + lag - 1, ease(under / 0.15)) + crawl * (94 - tilt) + kick * 11 * reachBack
    const flex = dive.knees(flight) + 18 * arch + kick * (kneeBend - 7)
    const length = Math.sqrt(thigh * thigh + shin * shin + 2 * thigh * shin * Math.cos(rad * flex))
    const splay = -0.043 + crawl * (0.057 + 0.028 * Math.cos(beat))
    const straight = up(legAngle)
      .negate()
      .addScaledVector(hips, splay * sign)
      .setLength(length)
      .add(hip)
    // Free the trailing foot progressively, beginning exactly at toe-off.
    if (t >= launch && release < 1) {
      const leg = ankle.clone().sub(hip)
      // Keep a little flexion while the toes clear the lip. The
      // ankle finishes pointing after the leg has begun to swing.
      const reach =
        mix(Math.min(leg.length(), 0.891), length, release) - 0.02 * Math.sin(Math.PI * release) ** 2
      ankle.lerp(straight, release).sub(hip).setLength(reach).add(hip)
    } else if (release === 1) ankle.copy(straight)
    const weight = leave - (sign === 1 ? 0 : 0.24)
    const stepUp = ease((weight - 0.6) / 0.93)
    const toeUp = 1 - ease((weight - 1.32) / 0.34)
    const finish = new V(
      c.distance + 0.49 + 0.049 * sign,
      (c.landing?.[index] ?? c.shore) + 0.074 + 0.14 * toeUp,
      sign * 0.114,
    )
    ankle.lerp(finish, stepUp)
    // Draw the leading foot under the hip before it crosses the lip.
    // Leave room for the shin even on a high bank at low water.
    if (stepUp > 0) {
      const tread = (c.landing?.[index] ?? c.shore) + 0.074
      const liftFoot = ease((weight - 0.71) / 0.4)
      ankle.y = Math.min(hip.y - 0.265, mix(ankle.y, tread + 0.155 * toeUp, liftFoot))
      ankle.z += sign * 0.075 * Math.sin(Math.PI * stepUp)
    }
    const leg = ankle
      .clone()
      .sub(hip)
      .clampLength(0.12, thigh + shin - 0.0001)
    ankle.copy(hip).add(leg)
    // Keep the knee facing forwards even when the ankle passes under the pelvis.
    const pole = new V(
      -leg.y,
      leg.x,
      leg.length() * sign * (0.08 * ease(leave / 0.6) + 0.28 * Math.sin(Math.PI * stepUp)),
    )
    const knee = joint(hip, ankle, pole, thigh, shin)
    const pitch = mix(
      mix(
        23 * lift + 35 * push,
        legAngle + 67 + kick * (11 * Math.sin(beat - 1.06) - 4),
        ease((t - launch) / 0.225),
      ),
      0,
      ease((leave - 0.33) / 0.53),
    )
    const toe = ankle.clone().addScaledVector(forward(pitch), 0.171).addScaledVector(up(pitch), -0.047)
    const heel = ankle.clone().addScaledVector(forward(pitch), -0.052).addScaledVector(up(pitch), -0.042)

    const sweep = windup.swing(t)
    const reach = ease((t - 2.32) / 0.16)
    const upper = 180 - sweep + sign * 18 * Math.cos(step * Math.PI) * (1 - load)
    const bend = (19 - sign * 7 * Math.cos(step * Math.PI)) * (1 - load) + windup.elbow(t)
    // The arms fan out, pass either side of the thighs and sweep in front
    // of the head well before contact. Angles are unwrapped through inversion.
    const armPitch = dive.arms(flight)
    const pitchArm = mix(armPitch, tilt - 360, ease((under + 0.06) / 0.21))
    const spread = dive.spread(flight)
    const cuff = dive.elbow(flight)
    function raised(angle: number, abduction: number) {
      return up(angle)
        .multiplyScalar(Math.cos(abduction * rad))
        .addScaledVector(side, sign * Math.sin(abduction * rad))
    }
    const elbow = shoulder
      .clone()
      .addScaledVector(raised(tilt + upper, 9).lerp(raised(pitchArm + cuff * 0.45, spread), reach), arm)
    const wrist = elbow
      .clone()
      .addScaledVector(
        raised(tilt + upper - bend, 2).lerp(raised(pitchArm - cuff * 0.55, spread - 7), reach),
        forearm,
      )
    // The first pull starts from streamline. Blending directly into the
    // opposite arm's finish folds the forearm back against the shoulder.
    const alternate = sign === 1 ? 0 : 0.5
    // Finish the last recovery before planting. Fading a backwards arm
    // directly into the forward reach would flip the wrist through the elbow.
    const cycles = Math.floor(timing.pulls / 2 + alternate)
    const armStroke =
      (cycles > 0
        ? sign === 1
          ? ease((t - timing.surface + 0.37) / 0.8)
          : ease((t - timing.surface + 0.56) / 0.31)
        : 0) *
      (1 - ease((leave + 0.3) / 0.36))
    const turn = Math.min(cycles, Math.max(0, lap + alternate)) % 1
    let relax = 0
    if (armStroke > 0) {
      const catchDelay = timing.delay * Math.sin(Math.PI * clamp(turn / 0.73)) ** 2
      const cycle = timing.sprint ? stroke.sprint(turn) : turn - catchDelay + stroke.rhythm(turn)
      // Reach under the surface, tip the forearm, push past the hip, then
      // lead the return with the elbow. The hand lags and clears the water low.
      const rotation = stroke.rotation(cycle)
      const elbowOut = stroke.elbowOut(cycle)
      const high = timing.high * stroke.recovery(cycle)
      const scoop = timing.sprint ? stroke.scoop(turn) : 0
      const extensionWeight = timing.glide ? stroke.reach(turn) : 0
      const lead = scoop * stroke.lead(turn)
      const stretch = extensionWeight * stroke.stretch(turn)
      const upperStroke = raised(
        tilt + rotation + lead + stretch,
        elbowOut * (1 - 0.64 * high) + scoop * 22 + extensionWeight * 24,
      )
      const liftArm = stroke.lift(cycle) + (timing.relaxed ? stroke.swing(cycle) : 0)
      // Interpolate a direction through the lateral sweep. Polar angles
      // would change by almost half a turn as the forearm passes broadside.
      const down = stroke.down(cycle)
      const ahead = stroke.ahead(cycle)
      const outside = stroke.outside(cycle)
      const fore = tilt - scoop * 21 - extensionWeight * stroke.catch(turn)
      const lowerStroke = up(fore)
        .multiplyScalar(ahead)
        .addScaledVector(forward(fore), down)
        .addScaledVector(side, sign * (outside - scoop * 0.29 - extensionWeight * 0.49))
        .normalize()
        .lerp(raised(tilt + liftArm, timing.relaxed ? 35 : 17), high)
        .normalize()
      const pull = shoulder.clone().addScaledVector(upperStroke, arm)
      const palm = pull.clone().addScaledVector(lowerStroke, forearm)
      elbow.lerp(pull, armStroke)
      wrist.lerp(palm, armStroke)
      relax = stroke.wrist(cycle)
    }
    // A low pool exposes the sloping rock before the flat handhold.
    // Bring the reaching arm up before extending the fingers over it.
    if (timing.level < 0 && leave > -1 && leave < 0) {
      const lift = -timing.level * 1.36 * ease((leave + 1) / 0.44) * ease(-leave / 0.28)
      elbow.sub(shoulder).applyAxisAngle(side, lift).add(shoulder)
      wrist.sub(shoulder).applyAxisAngle(side, lift).add(shoulder)
    }
    const grab = ease((leave + 0.46) / 0.46) * ease((t - timing.surface) / 0.38)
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
      const free = climb.release(weight - 0.04)
      // Draw the elbow back after the plant and carry the hand forward
      // relative to the shoulder, keeping the fingers above the rising knee.
      const carry = shoulder.clone().add(new V(0.095, -0.26, sign * 0.145))
      ledge.lerp(carry, free)
      const delta = ledge.clone().sub(shoulder)
      const span = delta.length()
      const limit = arm + forearm
      if (span > limit - 0.035) {
        const extent = limit - 0.035 * Math.exp(-(span - limit + 0.035) / 0.035)
        ledge.copy(shoulder).addScaledVector(delta, extent / span)
      }
      wrist.lerp(ledge, grab)
      elbow.lerp(joint(shoulder, wrist, new V(-1, 0.32, sign * 0.68), arm, forearm), grab)
    }
    elbow.sub(shoulder).setLength(arm).add(shoulder)
    wrist.sub(elbow).setLength(forearm).add(elbow)
    const fingers = wrist.clone().sub(elbow).normalize()
    fingers.applyAxisAngle(side, -armStroke * rad * relax)
    // Fold the palm flat on the rock, then let it hang free as the torso rises.
    const reachUp = 1 - ease((leave + 0.04) / 0.43)
    fingers.lerp(new V(1, 0.71 * reachUp, 0), grab * (1 - ease((weight - 0.51) / 0.48)))
    const hand = wrist.clone().addScaledVector(fingers.normalize(), 0.174)
    // Turn the palms down during the reach and plant. Tilt the reference
    // axis out of the forearm's path on recovery so the thumb stays on
    // the same edge even when the fingers point directly out to the side.
    const pronation = ease((t - 2.13) / 0.35) * (1 - ease((leave - 0.99) / 0.95))
    const bias =
      (timing.glide || timing.sprint ? 1.45 : -1.45) *
      Math.max(0, sign * fingers.z) ** 2 *
      ease((t - timing.surface + 0.95) / 0.42)
    const palm = new V(0, bias, sign).cross(fingers).normalize()
    const across = fingers.clone().cross(side.clone().lerp(palm, pronation)).normalize()
    const thumb = wrist.clone().lerp(hand, 0.36).addScaledVector(across, -0.04)
    return { hip, knee, ankle, toe, heel, shoulder, elbow, wrist, hand, thumb }
  }
  return {
    pelvis,
    waist,
    hips,
    chest,
    neck,
    head,
    face,
    axis: up(look),
    shoulders,
    near: limbs(1),
    far: limbs(-1),
    tilt,
  }
}
export type DiverPose = ReturnType<typeof diverPose>
