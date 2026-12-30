import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { Vector3 } from 'three'
import { riverPoint } from '@waterfallsim/studio/scene/channel'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { landingShape } from '@waterfallsim/studio/scene/landing-shape'
import { customCourse } from '@waterfallsim/studio/scene/rock-slide'
import { slidePath } from '@waterfallsim/studio/scene/slide-flow'
import { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
export type Landmark = 'Lip' | 'Impact'
/** Follow a lane on the mean water surface. The pressure band in
 * landing.wgsl is curved, rotated and narrowed by freezing and viscosity.
 * A matching shot should stay on that surface even when wind moves it. */
export function waterMark(s: Settings, kind: Landmark, across = 0) {
  if (customCourse(s)) return courseMark(s, across, kind === 'Lip' ? 0 : 1)
  const shape = designerUniforms(s)
  let u = clamp(across, -1, 1)
  if (!u && shape[4] % 2 === 0 && shape[5] * shape[0] > 0.1) u = -1 / shape[4]
  if (kind === 'Lip') {
    if (s.riverEnabled) return riverPoint(s, 0, u * 0.5)
    const x = -0.72 + 1.815 * s.lip * u
    return new Vector3(x, 6.48, -3.26 + 0.115 * Math.sin(2.11 * x) + 0.053 * Math.sin(5.18 * x))
  }
  const [span, arc, broad, step, dx, dz, , reach] = landingShape(s, shape)
  const v = Math.sqrt(riverFlow(s) / 10.5)
  const projected = reach * (1.48 + 0.75 * v) * (1 - step) + 3.02 * step
  const open = 0.13 + 0.87 * v
  const radius = Math.max(
    0.19,
    span * (open + (1 - open) * s.freeze * 0.01) + 0.48 * broad + 0.41 * arc + 0.11,
  )
  const bow = 0.62 * arc * (1 - Math.cos(1.365 * u)) + 0.13 * broad * Math.sin(6 * u)
  return new Vector3(
    -0.53 + 0.38 * sheetWind(s) + dx * radius * u - dz * bow,
    0.045,
    -3.14 + projected + dz * radius * u + dx * bow,
  )
}

function courseMark(s: Settings, across: number, time: number) {
  const { x, y, z } = slidePath(s)(clamp(across, -1, 1) * .5, time)
  return new Vector3(x, y + .045, z)
}

export function curtainMark(s: Settings, across: number, impact: Vector3, height: number) {
  return customCourse(s) ? courseMark(s, across, .5) : waterMark(s, 'Lip', across).lerp(impact, .66).setY(height)
}

export const shotTargets = ['View', 'Pool', 'Impact', 'Veil', 'Lip'] as const
type ShotTarget = (typeof shotTargets)[number]
export const shotFields = {
  strength: ['Aim', 0, 100, '%', 'Move the centre of attention toward the chosen landmark.'],
  across: [
    'Across',
    -100,
    100,
    '%',
    'Move along the crest or impact band. Zero favours the nearest stream to the centre.',
  ],
  push: ['Approach', -110, 84, '%', 'Move closer without changing focal length. Negative values pull back.'],
  yaw: ['Arc', -82, 82, '°', 'Swing around the subject. Negative values travel to the left.'],
  tilt: ['Rise', -36, 52, '°', 'Raise the camera or move down toward the pool.'],
  ease: ['Ease', 0, 100, '%', 'Zero travels at a constant pace. Full ease starts and ends at rest.'],
  start: ['Delay', 0, 90, '%', 'Let the scene settle for part of its hold before moving.'],
  finish: ['Finish', 10, 100, '%', 'Finish the move before the exit to leave a still moment.'],
} as const
export type ShotKey = keyof typeof shotFields
export type ShotMove = { target: ShotTarget } & Record<ShotKey, number>
const make = (
  target: ShotTarget,
  push: number,
  yaw: number,
  tilt: number,
  strength = 100,
  across = 0,
): ShotMove => ({ target, push, yaw, tilt, strength, across, ease: 100, start: 0, finish: 100 })
export const shots = {
  'Slow push': make('View', 24, -3, 0, 0),
  'Pull back': make('View', -44, 7, 5, 0),
  'Pool skim': make('Pool', 49, 8, -4, 91),
  'Into the spray': make('Impact', 64, -8, 2, 94, 23),
  'Curtain pass': make('Veil', 61, 17, 3, 97, -35),
  'Over the lip': make('Lip', 38, 9, 19, 90),
  'Wide orbit': make('View', 7, 53, 3, 0),
} as const

export function readShot(data: ShotMove) {
  if (!data || !shotTargets.includes(data.target)) throw Error('Check the camera target.')
  const move: ShotMove = { ...shots['Slow push'], target: data.target }
  for (const key of Object.keys(shotFields) as ShotKey[]) {
    const value = data[key]
    const [, lo, hi] = shotFields[key]
    if (!Number.isFinite(value) || value < lo || value > hi) throw Error('Check camera motion settings.')
    move[key] = value
  }
  if (move.finish <= move.start) throw Error('Camera finish must come after its delay.')
  return move
}
function easeAt(shot: ShotMove, t: number) {
  const u = clamp((100 * t - shot.start) / (shot.finish - shot.start), 0, 1)
  return u + shot.ease * 0.01 * u * (u * (3 - 2 * u) - 1)
}
function destination(s: Settings, target: ShotTarget, u: number) {
  const impact = waterMark(s, 'Impact', u)
  switch (target) {
    case 'Impact':
      return impact.setY(0.54)
    case 'Pool':
      return impact.add(new Vector3(0, 0.3, 1.55))
    case 'Lip':
      return waterMark(s, 'Lip', u)
    case 'Veil':
      return curtainMark(s, u, impact, 3.17)
    default:
      return undefined
  }
}

/** Integrate differences over the hold instead of replacing the camera.
 * This preserves live panning, orbit and zoom, and composes with the pose
 * already in a restored session. Never snap to the end for an early cut. */
export class ShotPath {
  private base = new CameraRig()
  private offset = new Vector3()
  private source?: Settings
  private move?: ShotMove

  advance(camera: CameraRig, s: Settings, shot: ShotMove, start: number, end: number) {
    if (camera.reducedMotion || camera.auto || !(end > start)) return
    const delta = easeAt(shot, end) - easeAt(shot, start)
    if (!delta) return
    if (this.move !== shot || this.source !== s) {
      this.base.frame(s)
      this.move = shot
      this.source = s
      const aim = destination(s, shot.target, shot.across * 0.01)
      if (aim)
        this.offset
          .copy(aim)
          .sub(this.base.target)
          .multiplyScalar(shot.strength * 0.01)
      else this.offset.setScalar(0)
    }
    camera.yaw += (delta * shot.yaw * Math.PI) / 180
    camera.pitch = clamp(camera.pitch + (delta * shot.tilt * Math.PI) / 180, -0.55, 1.54)
    camera.radius = clamp(camera.radius * (1 - 0.01 * shot.push) ** delta, 0.45, 37)
    camera.target.addScaledVector(this.offset, delta).clampScalar(-20, 20)
  }
}
