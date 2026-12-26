/**
 * The forge at the pool: its sliders, the water wheel with its hammer, and the
 * numbers that the shaders draw both with.
 */
import { number, record } from '../../scenes/sharing/checks'
import type { HammerBlow } from '../../instruments/bells/forge-bell'
import { wheelHub, wheelYaw } from '../waterfront/waterfront'
import type { Settings } from '../../settings/settings'
import type { SavedPart } from '../../core/state-part'

export const forgeDials = {
  forgeHeat: [
    1,
    'Furnace heat',
    0,
    3,
    0.01,
    '×',
    'Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool.',
  ],
  forgeBlast: [
    1,
    'Air blast',
    0,
    2,
    0.01,
    '×',
    'Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood.',
  ],
  forgeTap: [
    0.85,
    'Iron tap',
    0,
    1.4,
    0.01,
    '×',
    'Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle.',
  ],
  forgeFlue: [
    1,
    'Gallery fire',
    0,
    3,
    0.01,
    '×',
    'Light the vents and fire windows in the upper galleries. Zero shuts their dampers.',
  ],
  forgeRace: [
    1,
    'Headrace',
    0,
    1.4,
    0.01,
    '×',
    'Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately.',
  ],
  forgeSparks: [
    72,
    'Hammer sparks',
    0,
    100,
    1,
    '%',
    'Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks.',
  ],
  forgeThrow: [
    1,
    'Spark throw',
    0.2,
    1.7,
    0.01,
    '×',
    'Change the launch speed of the scale. Gravity bends each streak down toward the pool.',
  ],
  forgeStrike: [
    1,
    'Impact light',
    0,
    2,
    0.01,
    '×',
    'Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks.',
  ],
} as const

export const forgeWheel = {
  tideX: 2.89,
  tideZ: 2.57,
  tideYaw: 16,
  tideWheel: 1.5,
  tideDraft: 0.13,
  tideDrive: 5,
  tideSpray: 82,
} as const

export const furnaceYaw = 0.47
export const furnaceBase = (size: number) => [-0.72 - 4.31 * size, 3.21 * size] as const

// Both procedural rocks and instanced boulders have to leave the same
// opening in the bank. Keep the supporting ledge upstream of the sluice.
export const forgePit = (size: number, x: number, z: number) => z > -3.26 && Math.abs(x + 0.72) < 8 * size

// Distances in wheel units from the axle. The near journal leaves the
// entire face of the hammer visible from across the pool.
export const helve = {
  x: -0.96,
  y: -0.465,
  z: 1.53,
  die: -2.37,
  depth: 0.443,
  radius: 0.46,
  roller: 0.072,
  half: 0.12,
  cams: 4,
} as const

const pitch = (2 * Math.PI) / helve.cams
const gap = helve.roller + helve.half
const wrap = (x: number, period: number) => x - period * Math.floor(x / period)
const rpm = Math.PI / 30
const drop = 0.298
const pickup = -Math.acos((-helve.y - gap) / helve.radius)
const release = Math.hypot(helve.x, helve.y + helve.radius)
export const tailLength = Math.sqrt(release ** 2 - gap ** 2)

// Count strokes in the direction of travel. A reverse turn drops the
// beam at the other end of the cam. Snap only roundoff at a boundary so
// an impact exactly on a simulation tick is never skipped or replayed.
function strokes(phase: number, omega: number) {
  const count = (omega > 0 ? phase - drop : pickup - phase) / pitch
  const nearest = Math.round(count)
  return Math.abs(count - nearest) < 1e-10 ? nearest : count
}

// A roller presses the top of the short tail until its tangent point
// reaches the end of the timber at phase zero. Continue with a falling
// stroke, constrained by the next roller and the top face of the billet.
export function hammerTilt(phase: number) {
  const t = wrap(phase + pitch - drop, pitch) - pitch + drop
  if (t < pickup) return 0
  const a = Math.min(t, 0)
  const u = helve.radius * Math.sin(a) - helve.x
  const v = -helve.radius * Math.cos(a) - helve.y
  const angle = Math.asin(gap / Math.hypot(u, v)) - Math.atan2(v, u)
  return Math.max(0, angle * (1 - (Math.max(0, t) / drop) ** 2))
}

// A live speed edit must not recompute a hundred previous turns. Keep
// phase and impact age on the simulation clock, including through a pause.
// A legacy scene, thumbnail or scrub can also start at any elapsed time.
export class ForgeDrive implements SavedPart<ReturnType<ForgeDrive['motion']>> {
  phase: number | undefined
  age = 10
  clear() {
    this.phase = undefined
    this.age = 10
  }
  copy(from: ForgeDrive) {
    this.phase = from.phase
    this.age = from.age
  }
  snapshot() {
    return this.phase === undefined ? undefined : { phase: this.phase, age: this.age }
  }

  read(value: unknown) {
    if (value == null) return
    const { phase, age } = record(value)
    return { phase: number(phase, 0, 2 * Math.PI), age: number(age, 0, 10) }
  }
  restore(saved?: { phase: number; age: number }) {
    this.clear()
    Object.assign(this, saved)
  }

  /** How far round the wheel is, and the seconds since the hammer fell. */
  motion(s: Settings, seconds: number) {
    const omega = s.tideDrive * rpm
    const phase = this.phase ?? wrap(seconds * omega + drop, 2 * Math.PI)
    const age =
      this.phase == null && omega ? (wrap(strokes(phase, omega), 1) * pitch) / Math.abs(omega) : this.age
    return { phase, age: Math.min(10, age) }
  }

  sound(s: Settings, seconds: number): HammerBlow | undefined {
    if (!s.oreForge || !s.tideWheel || !s.tideDrive) return
    const { age } = this.motion(s, seconds)
    if (age > 0.24) return
    const yaw = wheelYaw(s)
    const x = s.tideX + s.tideWheel * (helve.die * Math.cos(yaw) + helve.z * Math.sin(yaw))
    return { at: seconds - age, pan: Math.tanh((x - s.frameX) / 4), size: s.tideWheel }
  }

  advance(s: Settings, seconds: number, dt: number) {
    if (!s.oreForge || !s.tideWheel) {
      if (this.phase != null) this.clear()
      return
    }
    const { phase, age } = this.motion(s, seconds)
    const omega = s.tideDrive * rpm
    const turn = phase + dt * omega
    const count = strokes(turn, omega)
    const crossed = omega && Math.floor(strokes(phase, omega)) !== Math.floor(count)
    this.phase = wrap(turn, 2 * Math.PI)
    this.age = crossed ? (wrap(count, 1) * pitch) / Math.abs(omega) : Math.min(10, age + dt)
  }
}

const off = new Float32Array(28)
export function forgeUniforms(s: Settings, drive: ForgeDrive, seconds: number) {
  const k = s.oreForge
  if (!k) return off
  const { phase, age } = drive.motion(s, seconds)
  const [x, y, z] = wheelHub(s)
  const a = wheelYaw(s)
  const [cx, cz] = furnaceBase(k)
  const w = s.tideWheel
  const hot = s.forgeHeat * (0.94 + 0.05 * Math.sin(17 * seconds) + 0.035 * Math.sin(29.3 * seconds))
  const flash = w ? s.forgeStrike * Math.exp(-age * 9.4) : 0
  // The last impact time stays constant as sparks travel. Reversing the
  // shaft mid-stroke must not change particles already in flight.
  const seed = Math.round((seconds - age) * 100) % 1024
  return [
    phase,
    hammerTilt(phase),
    age,
    seed,
    helve.x,
    helve.y,
    Math.sin(furnaceYaw),
    Math.cos(furnaceYaw),
    x + w * (helve.die * Math.cos(a) + helve.z * Math.sin(a)),
    y + w * (helve.y - helve.depth),
    z + w * (helve.z * Math.cos(a) - helve.die * Math.sin(a)),
    w,
    cx,
    0,
    cz,
    k,
    hot,
    s.forgeBlast,
    s.forgeTap,
    s.forgeFlue,
    s.forgeRace * (1 - s.freeze / 100),
    s.forgeSparks / 100,
    s.forgeThrow,
    hot * (1 + 4 * flash),
    cx + k * 1.46 * Math.sin(furnaceYaw),
    2.08 * k,
    cz + k * 1.46 * Math.cos(furnaceYaw),
    k,
  ]
}
