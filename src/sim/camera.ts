import { shakeAngles } from '@waterfallsim/studio/scene/picture-devices'
import { photoProjection, type FilmOffset, type PhotoPlan } from '@waterfallsim/studio/scene/photo'
import { activeProfile, angleOfView, focalLength, lensCharacter, lensFrame, lensSource, magnifierSource } from '@waterfallsim/studio/scene/lens'
import { airSource } from '@waterfallsim/studio/scene/optics'
import { railDistance } from '@waterfallsim/studio/scene/close-focus'
import { redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { steer, type Frame as CameraFrame } from '@waterfallsim/studio/scene/pathfinder'
import { BesideTrunks } from '@waterfallsim/studio/scene/trunks'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { DiveTrack } from '@waterfallsim/studio/scene/dive'
import { diveDials } from '@waterfallsim/studio/scene/dive-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import {
  Euler,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Quaternion,
  type Ray,
  Raycaster,
  Vector2,
  Vector3,
  WebGPUCoordinateSystem,
} from 'three'

const plane = new Plane(new Vector3(0, 1, 0), 0)
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
function bankHorizon(
  ground: Pick<Terrain, 'sightHeight'>,
  target: Vector3,
  radius: number,
  heading: number,
  pitch: number,
  padding: number,
) {
  const dx = Math.sin(heading),
    dz = Math.cos(heading)
  const ignore = clamp(radius * 0.04, 0.36, 0.67)
  // Keep a constant step in metres. The last samples ease in before a
  // dolly reaches them, eliminating jumps as the count changes.
  const step = 0.105
  const lead = 0.94
  let horizon = pitch
  let slope = Math.tan(pitch)
  for (let range = ignore; range < radius + lead; range += step) {
    const rise = ground.sightHeight(target.x + range * dx, target.z + range * dz) + padding - target.y
    if (rise <= range * slope) continue
    const weight = clamp(Math.min((range - ignore) / 0.56, (radius + lead - range) / lead), 0, 1)
    const lift = Math.atan2(rise, range) - pitch
    horizon = Math.max(horizon, pitch + lift * weight * weight * (3 - 2 * weight))
    slope = Math.tan(horizon)
  }
  return horizon
}

/** Keep a bank out of the centre sightline by raising the orbit on
 * its sphere. Preserve the focus distance, target, manual pitch and
 * repeatability across scrubs, offscreen previews and camera cuts. */
export function clearBank(
  ground: Pick<Terrain, 'sightHeight'>,
  target: Vector3,
  radius: number,
  heading: number,
  pitch: number,
  strength: number,
  padding: number,
  spread = 0,
) {
  if (strength <= 0 || radius <= 1.4 || pitch >= 1.5) return pitch
  let horizon = bankHorizon(ground, target, radius, heading, pitch, padding)
  if (spread > 0) {
    // A symmetric sample is independent of travel direction. Start to
    // clear a side wall before it reaches the middle of the picture.
    const step = (spread * Math.PI) / 540
    let total = 4 * horizon,
      peak = horizon
    for (let i = 1; i <= 3; i++) {
      const a = bankHorizon(ground, target, radius, heading - i * step, pitch, padding)
      const b = bankHorizon(ground, target, radius, heading + i * step, pitch, padding)
      peak = Math.max(peak, a, b)
      total += (4 - i) * (a + b)
    }
    horizon = Math.max(horizon, (0.69 * total) / 16 + 0.31 * peak)
  }
  const extent = clamp((radius - 1.4) / 1.4, 0, 1)
  return pitch + (Math.min(1.5, horizon) - pitch) * extent * extent * (3 - 2 * extent) * strength * 0.01
}

/** What moves the camera by itself. */
export const cameraMoves = [
  'path', 'drift', 'push', 'crane', 'panArc', 'tiltArc', 'rollArc', 'intro', 'settle', 'breath', 'breathPeriod',
  'diveEnabled', 'diveLoop', ...(Object.keys(diveDials.controls) as (keyof typeof diveDials.controls)[]),
] as const satisfies readonly (keyof Settings)[]

// Older callers can still supply pressed keys in place of analog motion.
interface Flight {
  x: number
  y: number
  z: number
  boost: number
}
function flightVector(input: ReadonlySet<string> | Flight) {
  if (!('size' in input)) return input
  if (!input.size) return
  const axis = (a: string, b: string) => Number(input.has(a)) - Number(input.has(b))
  return { x: axis('d', 'a'), y: axis('e', 'q'), z: axis('s', 'w'), boost: Number(input.has('shift')) }
}

export class CameraRig {
  readonly dive = new DiveTrack()
  readonly camera = new PerspectiveCamera(48, 1, 0.07, 160)
  readonly target = new Vector3()
  readonly vp = new Matrix4()
  readonly inverse = new Matrix4()
  readonly reflected = new Matrix4()
  /** Metres lowered by hand from the bank-cleared orbit. */
  descent = 0
  /** A PATHFINDER handoff remains manual even when both lens overrides are cleared. */
  manualLens: Partial<Pick<CameraFrame, 'fov' | 'roll'>> | undefined
  private basin = 24
  private picture: Settings | undefined
  inspectingMask = false
  pictureTime = 0
  private framedDistance = 14.4
  private viewDistance = 14.4
  private readonly picker = new Raycaster()
  private readonly unshaken = new Quaternion()
  yaw = 0
  pitch = 0
  /** Lens rotations relative to the composed shot. The orbit and eye stay put. */
  lookPitch = 0
  lookYaw = 0
  lookRoll = 0
  radius = 15
  auto = false
  clock = 0
  arrival = 0
  reducedMotion = false
  private readonly pending = new Vector3()
  private readonly panMotion = new Vector2()
  /** In a grove, the way around its trunks. */
  private beside: BesideTrunks | undefined

  /** A second one in the same place, which goes on by itself from there. */
  fork() {
    const next = new CameraRig(), { yaw, pitch, radius, auto, clock, arrival, reducedMotion, inspectingMask, pictureTime } = this
    Object.assign(next, { yaw, pitch, radius, auto, clock, arrival, reducedMotion, inspectingMask, pictureTime })
    next.descent = this.descent
    next.lookPitch = this.lookPitch
    next.lookYaw = this.lookYaw
    next.lookRoll = this.lookRoll
    next.basin = this.basin
    next.picture = this.picture
    next.framedDistance = this.framedDistance
    next.viewDistance = this.viewDistance
    next.beside = this.beside
    if (this.manualLens) next.manualLens = { ...this.manualLens }
    if (this.dive.active) Object.assign(next.dive, this.dive)
    for (const key of ['camera', 'unshaken', 'target', 'vp', 'inverse', 'reflected', 'pending', 'panMotion'] as const)
      (next[key] as { copy(from: unknown): void }).copy(this[key])
    return next
  }

  frame(s: Settings, keepDive = false) {
    const crossing = keepDive && s.diveEnabled && this.dive.active ? this.dive.snapshot() : undefined
    this.reset()
    if (crossing) this.dive.restore(crossing)
    if (s.frameRadius > 0) {
      this.target.set(s.frameX, s.frameY, s.frameZ)
      this.yaw = (s.frameYaw * Math.PI) / 180
      this.pitch = (s.framePitch * Math.PI) / 180
      this.radius = Math.max(0.45, s.frameRadius)
    } else if (s.waterfallShape === 'Horseshoe' && s.path === 'Upstream') {
      this.target.set(-0.72, 3.36, -2.4)
      this.radius = 16.5
      this.pitch = 0.44
      this.yaw = 0.36
    } else if (s.path === 'Upstream' && s.riverEnabled) {
      // Look across the brink from downstream. Tighter gorges need a
      // straighter sight line to clear the near wall.
      const palms = s.palms >= 8
      const open = s.region === 'Open highlands' && s.riverWidth > 2 && !palms
      const short = clamp((12 - s.riverLength) / 8, 0, 1)
      const narrow = clamp((2.8 - s.riverWidth) / 1.8, 0, 1)
      this.target.set(-0.72, 3.92, -3.26 - s.riverLength * 0.08)
      this.radius = 15.1 + s.riverLength * 0.105
      // A short or confined reach disappears behind its own sill from below.
      this.pitch = (open ? 0.46 : 0.55) + 0.21 * short + 0.09 * narrow + (palms ? 0.08 : 0)
      this.yaw = open ? 0.66 : palms ? 0.03 : 0.19
    } else if (s.region === 'Power station') {
      this.target.set(-0.2, 7.1, -5)
      this.pitch = -0.118
      this.radius = 21
      this.yaw = -0.08
    } else if (s.region === 'Pyramids') {
      this.target.set(-0.5, 4.7, -1.2)
      this.radius = 16.8
      this.pitch = -0.024
      this.yaw = 0.05
    } else if (s.region === 'Outer space' && s.jellies > 0) {
      this.target.set(-0.52, 2.2, 1.1)
      this.radius = 13.8
      this.pitch = 0.13
      this.yaw = 0.08
    } else if (s.fish + s.rays + s.jellies > 0) {
      this.target.set(-0.52, 1.27, 2.32)
      this.radius = 10.62
      this.pitch = 0.391
      this.yaw = 0.085
    } else if (s.region === 'Mud flats') {
      this.target.set(-0.4, 0.55, 3.8)
      this.pitch = 0.32
      this.radius = 7.6
    } else if (['Lunar surface', 'Outer space', 'Frozen moon', 'Ancient ruins'].includes(s.region)) {
      this.yaw = 0
      this.pitch = -0.015
      this.radius = 16.9
    } else if (s.region === 'Open highlands' && s.hemp >= 95 && s.grass < 30) {
      this.target.set(-2.32, 1.52, 5)
      this.yaw = 0.21
      this.pitch = 0.07
      this.radius = 6.7
    } else if (s.region === 'Cavern') {
      this.target.set(-1.85, 1.87, 0.4)
      this.pitch = 0.125
      this.yaw = 0.245
      this.radius = 11.85
    } else if (s.region === 'Open highlands') {
      this.pitch = 0.022
      this.radius = 13.95
      this.yaw = -0.14
    } else if (s.region === 'Lake cliff') {
      // From a boat, a little to the right of the falls.
      this.target.set(-2.2, 3.1, -1.4)
      this.radius = 17.5
      this.pitch = -0.11
      this.yaw = 0.52
    } else if (s.region === 'Basalt gorge') {
      // From the near shore, where both falls stand on one line.
      this.target.set(-0.57, 2.35, -0.9)
      this.radius = 12.75
      this.pitch = -0.138
      this.yaw = 0.039
    } else if (s.region === 'Sea arch') {
      this.yaw = s.fire ? 0.055 : 0.16
      this.pitch = 0.12
      this.radius = 14.05
    } else if (s.region === 'Bamboo grove') {
      this.yaw = -0.088
      this.radius = 12.95
    } else if (s.region === 'Basalt needles') {
      if (s.waterfallShape === 'Latourell') this.yaw = -0.23
      this.pitch = 0.27
      this.radius = 15
    }
    this.framedDistance = this.viewDistance = this.radius
  }

  /** The optical axis passes through the orbit target, even on a dolly or macro rail.
   * Use the final eye position, including the minimum height above the pool. */
  get targetDistance() {
    return this.camera.position.distanceTo(this.target)
  }

  orbitBy(x: number, y: number) {
    this.pending.x += x
    this.pending.y += y
  }
  lookBy(pitch: number, yaw = 0, roll = 0) {
    this.lookPitch = clamp(this.lookPitch + pitch, -Math.PI / 2, Math.PI / 2)
    this.lookYaw = (this.lookYaw + yaw) % (2 * Math.PI)
    this.lookRoll = (this.lookRoll + roll) % (2 * Math.PI)
  }
  private aim() {
    if (this.lookYaw) this.camera.rotateY(this.lookYaw)
    if (this.lookPitch) this.camera.rotateX(this.lookPitch)
    if (this.lookRoll) this.camera.rotateZ(this.lookRoll)
  }
  zoomBy(amount: number) {
    this.pending.z += amount
  }
  panBy(x: number, y: number) {
    this.panMotion.x += x
    this.panMotion.y += y
  }

  advance(dt: number, s: Settings, input: ReadonlySet<string> | Flight, holdShot = false) {
    // Pausing the director holds authored drift and dive. Hand movement
    // and an explicitly requested orbit still use the display clock.
    const flight = flightVector(input)
    const held = holdShot && !this.auto
    const passing = !!this.beside?.advance(dt)
    if (!held) this.arrival += dt
    if (this.auto) this.arrival = Math.max(this.arrival, s.settle)
    if (this.auto) this.yaw += dt * s.drift
    if (!held && s.path !== 'Manual' && !this.auto) this.clock += dt * s.drift
    // The stored drag shrinks by exp(−dt/smoothing). Those factors multiply across
    // frames, so a single 100 px horizontal drag rotates by .5·(1−1/e) ≈ .316
    // radians in one time constant, whether split into one step or 48.
    const k = s.smoothing > 0 ? 1 - Math.exp(-dt / s.smoothing) : 1
    const moving = this.pending.lengthSq() + this.panMotion.lengthSq() > 0.001
    // A hand or key hurries the opening glide to its end, without a jump.
    if (moving || flight) this.arrival = Math.max(this.arrival, Math.min(s.settle, this.arrival + 5 * dt))
    if (moving) {
      const sign = s.inverted ? -1 : 1
      this.rotate(sign * this.pending.x * k, sign * this.pending.y * k)
      this.zoom(this.pending.z * k)
      this.pan(sign * this.panMotion.x * k, sign * this.panMotion.y * k)
      this.pending.multiplyScalar(1 - k)
      this.panMotion.multiplyScalar(1 - k)
    }
    if (flight) {
      const { x, y, z, boost } = flight
      const speed = dt * (3 + 6 * boost) * (s.macroRatio ? Math.min(1, this.viewDistance / 12) : 1)
      const limit = this.manualLens ? 1010 : 20
      // Lower the eye after bank clearance. Lowering the orbit target instead
      // makes the bank guard pitch the camera back up as we approach water.
      let lift = y * speed
      if (!s.diveEnabled) {
        const travel = Math.min(lift, this.descent)
        this.descent -= travel
        lift -= travel
      }
      const step = new Vector3(x * speed, lift, z * speed).applyQuaternion(this.camera.quaternion)
      this.moveTarget(step.x, step.y, step.z, limit)
    }
    if (held || this.manualLens) return moving || passing || !!flight || this.auto
    const sway = !this.reducedMotion && (s.rigShake > 0 || s.rigBuzz > 0 || (s.rigKick > 0 && this.arrival < 1.5) || s.breath > 0 || (s.intro > 0 && this.arrival <= s.settle + dt))
    const diving = s.diveEnabled && this.dive.advance(dt, s, this.reducedMotion)
    return diving || sway || moving || passing || !!flight || this.auto || s.path !== 'Manual'
  }

  constructor() {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.reset()
  }

  reset() {
    this.lookPitch = this.lookYaw = this.lookRoll = 0
    this.manualLens = undefined
    this.descent = 0
    this.dive.reset()
    this.beside = undefined
    this.clock = 0
    this.arrival = 0
    this.pending.setScalar(0)
    this.panMotion.setScalar(0)
    this.target.set(-0.9, 2.18, -1.7)
    this.yaw = 0.115
    this.pitch = 0.074
    this.framedDistance = this.viewDistance = this.radius = 14.4
    this.auto = false
  }

  /** The pilot starts at the composed pose. Projection adds the shake once. */
  pilotFrame(): CameraFrame {
    const { position: { x, y, z }, fov } = this.camera
    const { x: pitch, y: yaw, z: roll } = new Euler().setFromQuaternion(this.unshaken, 'YXZ')
    return { x, y, z, yaw, pitch, roll, fov, t: 0 }
  }

  /** Hand the projected shot to the orbit controls. Its center of rotation
   * is four metres down the optical axis, even for a steep or banked shot. */
  takeOver(eye: CameraFrame) {
    this.descent = 0
    this.lookPitch = this.lookYaw = this.lookRoll = 0
    this.beside = undefined
    this.clock = 0
    this.pending.setScalar(0)
    this.panMotion.setScalar(0)
    this.manualLens = { roll: eye.roll, fov: eye.fov }
    this.radius = this.viewDistance = 4
    this.yaw = eye.yaw
    this.pitch = -eye.pitch
    this.target.setFromSphericalCoords(-this.radius, Math.PI / 2 - this.pitch, this.yaw)
      .add(new Vector3(eye.x, eye.y, eye.z))
  }

  /** The handoff is a starting point. A subsequent lens edit owns just
   * that control, and choosing an authored camera move resumes its rig. */
  editHandoff(patch: Partial<Settings>) {
    const manual = this.manualLens
    if (!manual) return
    if (cameraMoves.some(key => key in patch) || 'macroRatio' in patch || 'zoomRise' in patch) {
      this.manualLens = undefined
      this.pitch = clamp(this.pitch, -.55, 1.54)
      return
    }
    if ('fov' in patch || 'lensMm' in patch || 'lensZoom' in patch || 'lensProfile' in patch ||
        'opticsBypass' in patch || 'profileBypass' in patch) delete manual.fov
    if ('roll' in patch || 'inverted' in patch) delete manual.roll
  }

  rotate(dx: number, dy: number) {
    this.yaw -= dx * 0.005
    this.pitch = this.manualLens ? clamp(this.pitch + dy * .005, -Math.PI / 2, Math.PI / 2)
      : clamp(this.pitch + dy * .005, -.55, 1.54)
  }

  zoom(dy: number) {
    // The same scroll covers the same fraction of the current distance. Opposite
    // deltas cancel because exp(x) exp(−x) = 1, until one hits a stop.
    this.radius = clamp(this.radius * Math.exp(dy * 0.0013), 0.45, 37)
  }

  // Flight, pan and a recorded eye have different ranges. Let each axis
  // move back into range without snapping the other axes to their limits.
  private moveTarget(dx: number, dy: number, dz: number, limit: number, bottom = -limit, top = limit) {
    const p = this.target
    p.x = steer(p.x, p.x + dx, -limit, limit)
    p.y = steer(p.y, p.y + dy, bottom, top)
    p.z = steer(p.z, p.z + dz, -limit, limit)
  }

  pan(dx: number, dy: number) {
    if (!dx && !dy) return
    const k = this.viewDistance * 0.0012
    const x = -Math.cos(this.yaw) * dx * k, z = Math.sin(this.yaw) * dx * k
    if (this.manualLens) this.moveTarget(x, dy * k, z, Infinity)
    else this.moveTarget(x, dy * k, z, 10, 0, 12)
  }

  /** What the automatic path adds by now: a turn in radians, a share of the
   * distance and a rise in degrees. */
  private along(s?: Settings) {
    const path = this.auto ? 'Manual' : s?.path
    const t = this.clock
    const deg = Math.PI / 180
    return {
      turn: (path === 'Orbit' ? t : path === 'Drift' ? (s?.panArc ?? 9) * deg * Math.sin(t) : 0) +
        (path === 'Upstream' && s?.riverEnabled && !this.reducedMotion ? 0.075 * Math.sin(t) : 0),
      push: path === 'Dolly' ? 1 - (s?.push ?? 0.24) * (1 - Math.cos(t)) : 1,
      rise: path === 'Crane' ? (s?.crane ?? 26) * 0.5 * (1 - Math.cos(t))
        : path === 'Drift' ? (s?.tiltArc ?? 2.4) * Math.sin(0.6 * t) : 0,
    }
  }
  /** Where the path has taken the view. A camera set to this by hand stays in
   * place, so the opening glide and the sway are left out. */
  whereabouts(s: Settings) {
    // A recorded or flown view can look steeper than the orbit rig allows.
    if (this.manualLens) return { yaw: this.yaw % (2 * Math.PI), pitch: this.pitch, radius: this.radius }
    const { turn, push, rise } = this.along(s)
    return {
      yaw: (this.yaw + turn) % (2 * Math.PI),
      pitch: clamp(this.pitch + Math.PI / 180 * rise, -0.55, 1.54),
      radius: Math.max(0.45, this.radius * push),
    }
  }

  update(aspect: number, fov: number, offset: number, s?: Settings, terrain?: Terrain, sim?: Simulation,
    eye?: CameraFrame, elapsed = 0) {
    const { camera, target, radius: r, yaw, pitch } = this
    this.basin = s?.basin ?? 24
    this.picture = s
    this.inspectingMask = false
    camera.aspect = aspect
    const lens = eye ?? this.manualLens
    if (lens) {
      if (eye) camera.position.set(eye.x, eye.y, eye.z)
      else {
        this.viewDistance = r
        camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
      }
      const roll = lens.roll ?? ((s?.roll ?? 0) + (s?.inverted ? 180 : 0)) * Math.PI / 180
      camera.rotation.set(eye?.pitch ?? -pitch, eye?.yaw ?? yaw, roll, 'YXZ')
      if (!eye) this.aim()
      camera.fov = lens.fov ?? (s ? angleOfView(s) : fov)
      // The pilot supplies an absolute eye. Keep any Q descent for the
      // underlying orbit without lowering the pilot a second time.
      if (s?.diveEnabled) this.descent = 0
      if (s && (eye || !this.descent)) this.dive.observe(camera.position, s, elapsed, terrain, sim)
      else this.fly(s, elapsed, terrain, sim)
      this.project(offset)
      return
    }
    camera.fov = s && (s.lensMm || s.macroRatio || activeProfile(s) !== 'Original') ? angleOfView(s) : fov
    this.viewDistance = s?.macroRatio ? railDistance(s, focalLength(s), r, r / this.framedDistance) : r
    const { turn, push, rise } = this.along(s)
    const deg = Math.PI / 180
    const u = Math.min(1, this.arrival / (s?.settle ?? 1))
    const entry = s && !this.reducedMotion && !this.auto ? s.intro * (1 - u) ** 2 * (1 + 2 * u) : 0
    const angle = (this.arrival * 2 * (s?.pi ?? Math.PI)) / (s?.breathPeriod ?? 8)
    const sway = s && !this.reducedMotion && !this.auto ? s.breath : 0
    const heading =
      yaw +
      turn +
      deg * (entry * 3.6 * Math.cos(4 * u) + sway * 1.12 * Math.sin(angle))
    const distance =
      this.viewDistance *
      push *
      (1 + 0.053 * entry + 0.006 * sway * Math.sin(angle * 0.61))
    const wide = clamp((distance - 14.5) / 17, 0, 1)
    const lift = wide * wide * (3 - 2 * wide) * (s?.zoomRise ?? 38)
    const tilt =
      pitch +
      deg *
        (lift +
          entry * 1.7 +
          sway * 0.54 * Math.sin(angle * 0.74) +
          rise)
    const requested = clamp(tilt, -0.55, 1.54)
    const pitchSafe =
      terrain && s?.bankGuard && !s.macroRatio
        ? clearBank(terrain, target, distance, heading, requested, s.bankGuard, s.bankSpace, s.bankLookahead)
        : requested
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitchSafe, heading).add(target)
    camera.position.y = Math.max(0.12, camera.position.y)
    const trunks = s && redwoodsGrow(s) && terrain?.trunks?.(s, camera.position)
    if (trunks) this.beside ??= new BesideTrunks()
    this.beside?.lead(camera.position, target, trunks || [], terrain)
    if (s?.diveEnabled) {
      this.descent = 0
      this.dive.compose(camera.position, s, this.reducedMotion, terrain, sim)
    } else this.fly(s, elapsed, terrain, sim)
    camera.lookAt(target)
    camera.rotateZ(
      (((s?.roll ?? 0) +
        (s?.inverted ? 180 : 0) +
        (s?.rollArc ?? 0) * (entry * Math.cos(u * 4) + sway * Math.sin(angle * 0.83))) *
        Math.PI) /
        180,
    )
    this.aim()
    this.project(offset)
  }

  private fly(s: Settings | undefined, elapsed: number, terrain?: Terrain, sim?: Simulation) {
    if (s && this.descent > 0)
      this.descent = this.dive.lower(this.camera.position, this.descent, s, elapsed, terrain, sim)
    else if (this.dive.active) this.dive.reset()
  }

  private project(offset: number) {
    const { camera } = this
    this.unshaken.copy(camera.quaternion)
    const s = this.picture
    if (s && !this.reducedMotion && (s.rigShake || s.rigBuzz || s.rigKick)) {
      const [pitch, yaw, roll] = shakeAngles(s, this.arrival)
      camera.rotateX(pitch)
      camera.rotateY(yaw)
      camera.rotateZ(roll)
    }
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = offset
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.inverse.copy(this.vp).invert()
    this.reflected.copy(this.vp).scale(new Vector3(1, -1, 1))
  }

  /** A shift lens for matching details in two live worlds. This projection
   * also drives picking and water reflections. update resets it each frame. */
  shiftFilm(scale: number, x: number, y: number) {
    const { camera } = this
    const m = camera.projectionMatrix.elements
    // After perspective division x′ = m[0]·X/depth − m[8]. To get scale·x′ + x,
    // multiply both coefficients and subtract the shift from m[8]. Depth keeps its
    // original mapping.
    m[0] *= scale
    m[5] *= scale
    m[8] = m[8] * scale - x
    m[9] = m[9] * scale - y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.inverse.copy(this.vp).invert()
    this.reflected.copy(this.vp).scale(new Vector3(1, -1, 1))
  }

  film?: { plan: PhotoPlan; offset: FilmOffset; reference: CameraRig }

  /** Build a shifted projection of the last displayed pose. This never
   * touches input damping, entrance time, the original lens or the picker. */
  exposure(plan: PhotoPlan, offset: FilmOffset): CameraRig {
    const next = new CameraRig()
    next.film = { plan, offset, reference: this }
    next.camera.copy(this.camera)
    next.unshaken.copy(this.unshaken)
    if (this.dive.active) Object.assign(next.dive, this.dive)
    next.target.copy(this.target)
    const { scaleX, scaleY, translateX, translateY } = photoProjection(plan, offset)
    next.vp.set(scaleX, 0, 0, translateX, 0, scaleY, 0, translateY, 0, 0, 1, 0, 0, 0, 0, 1).multiply(this.vp)
    next.inverse.copy(next.vp).invert()
    next.reflected.copy(next.vp).scale(new Vector3(1, -1, 1))
    return next
  }

  /** One inverse map for the pointer tools and every stop on a Probe ramp.
   * Read the final projection here so match-cut shifts are included. */
  scenePoint(p: { x: number; y: number }, s = this.picture) {
    if (!s || this.inspectingMask) return p
    // Each map asks which earlier pixel supplied this one. Near the soft rim, a
    // small shift can cross a large change in magnification. With a 2× lens, 20%
    // edge and 8 px shimmer, applying shimmer first moved a pick by 25 px at
    // 1080p.
    const film = magnifierSource(p, this.camera.aspect, s)
    const uv = airSource(film, this.camera.aspect, s, this.pictureTime)
    const { bend } = lensCharacter(s)
    return bend ? lensSource(uv, lensFrame(this.camera, bend)) : uv
  }

  inPicture(y: number) {
    return this.inspectingMask || !this.picture?.bars || Math.abs(y - .5) <= .394
  }

  pick(u: number, v: number, aboveWater?: (ray: Ray) => Vector3 | null) {
    const { x, y } = this.scenePoint({ x: u, y: v })
    this.picker.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.camera)
    const target = aboveWater?.(this.picker.ray)
    if (target) return target
    const point = this.picker.ray.intersectPlane(plane, new Vector3())
    if (!point || point.z < -3 || point.z > this.basin - 12 || Math.abs(point.x) > this.basin / 2) {
      const along = this.picker.ray.at(this.viewDistance * 0.78, new Vector3())
      return along.set(clamp(along.x, -5, 5), 0, clamp(along.z, -1, 8))
    }
    return point
  }
}
