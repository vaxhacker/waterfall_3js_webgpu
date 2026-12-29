import { Vector3 } from 'three'
import { lensCharacter, lensFrame, lensSource } from '@waterfallsim/studio/scene/lens-profiles'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { transitionDefaults, type TransitionShape } from '@waterfallsim/studio/scene/transition'
import { waterMark } from '@waterfallsim/studio/scene/shot'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'

export const matchMarks = ['Impact', 'Lip', 'Curtain', 'View centre', 'Picked point'] as const

export const matchRecipes = [
  {
    name: 'Splash cut',
    description: 'Line up the impacts and cut as soon as they meet.',
    patch: { matchFrom: 0, matchTo: 0, matchY: 66, matchBlend: 0 },
  },
  {
    name: 'Horizon',
    description: 'Align the crests near the top of the frame. Mix briefly along the lip.',
    patch: { matchFrom: 1, matchTo: 1, matchY: 27, matchBlend: 13 },
  },
  {
    name: 'Mist to mist',
    description: 'Keep the curtain still in the middle and dissolve the world around it.',
    patch: { matchFrom: 2, matchTo: 2, matchY: 48, matchBlend: 52, matchPause: 40, matchZoom: 88 },
  },
  {
    name: 'Springboard',
    description: 'Lift the pool spray into the next crest. Travel farther before cutting.',
    patch: { matchFrom: 0, matchTo: 1, matchY: 49, matchBlend: 3, matchLimit: 43, matchZoom: 43 },
  },
  {
    name: 'Dolly match',
    description: 'Use the two camera targets and match their apparent scales.',
    patch: { matchFrom: 3, matchTo: 3, matchY: 50, matchZoom: 100, matchBlend: 18 },
  },
]
export const cleanMix: TransitionShape = { ...transitionDefaults, feather: 100, swirl: 0, bias: 0, warp: 0 }

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
function smooth(x: number) {
  const f = clamp(x, 0, 1)
  return f * f * (3 - 2 * f)
}
export interface ShotView {
  rig: CameraRig
  settings: Settings
  terrain?: Pick<Terrain, 'at'> | undefined
}
type Spot = { point: Vector3; footprint: number; visible: number }

/** The terrain already used for collisions provides a conservative
 * line of sight, without another render pass, query or GPU readback.
 * Fade the correction at grazing contacts instead of popping on/off. */
function clearance(terrain: Pick<Terrain, 'at'>, eye: Vector3, target: Vector3) {
  const distance = eye.distanceTo(target)
  if (distance < 0.15) return 0
  let gap = 2
  const count = Math.min(80, Math.ceil(distance / 0.24))
  for (let i = 1; i < count; i++) {
    const t = i / count
    if ((1 - t) * distance < 0.48) break
    const x = eye.x + (target.x - eye.x) * t
    const y = eye.y + (target.y - eye.y) * t
    const z = eye.z + (target.z - eye.z) * t
    gap = Math.min(gap, y - terrain.at(x, z))
    if (gap < -0.33) return 0
  }
  return smooth((gap + 0.33) / 0.44)
}
function landmark(view: ShotView, s: TransitionShape, from: boolean) {
  const kind = matchMarks[from ? s.matchFrom : s.matchTo]
  const along = (from ? s.matchFromLane : s.matchToLane) / 100
  if (kind === 'Picked point')
    return from ? new Vector3(s.matchAX, s.matchAY, s.matchAZ) : new Vector3(s.matchBX, s.matchBY, s.matchBZ)
  if (kind === 'View centre') return view.rig.target.clone()
  if (!kind || (riverFlow(view.settings) <= 0.001 && view.settings.freeze < 1)) return
  if (kind === 'Lip') return waterMark(view.settings, 'Lip', along)
  const hit = waterMark(view.settings, 'Impact', along)
  if (kind === 'Impact') return hit
  return waterMark(view.settings, 'Lip', along).lerp(hit, 0.66).setY(3.15)
}

function measure(view: ShotView, s: TransitionShape, from: boolean): Spot | undefined {
  const { camera, vp } = view.rig
  const p = landmark(view, s, from)
  if (!p) return
  const point = p.clone().applyMatrix4(vp)
  const z = -p.clone().applyMatrix4(camera.matrixWorldInverse).z
  if (!(point.z > 0 && point.z < 1 && z > 0.1)) return
  const extent = Math.max(Math.abs(point.x), Math.abs(point.y))
  if (!(extent < 1.3)) return
  const visible =
    smooth((1.3 - extent) / 0.36) * (view.terrain ? clearance(view.terrain, camera.position, p) : 1)
  return { point, footprint: camera.projectionMatrix.elements[5] / z, visible }
}

/** Progress stays on the physical A/B axis even when ownership changes.
 * Zero-width dissolves give a single cut. Reduced motion, occlusion or
 * missing anchors fall back to an ordinary gentle dissolve. */
export function alignShots(a: ShotView, b: ShotView, s: TransitionShape, t: number) {
  if (t <= 0 || t >= 1 || a.rig.reducedMotion || b.rig.reducedMotion) return t
  const p = measure(a, s, true),
    q = measure(b, s, false)
  if (!p || !q) return t
  const visibility = Math.min(p.visible, q.visible)
  if (visibility <= 0) return t
  const width = s.matchBlend / 100
  const change = width ? clamp(0.5 + (t - 0.5) / width, 0, 1) : Number(t >= 0.5)
  const hold = Math.min(0.82, Math.max(0.75 * width, s.matchPause / 100))
  const ramp = smooth((1 - Math.abs(2 * t - 1)) / (1 - hold)) * s.matchStrength * 0.01 * visibility
  const footprint = Math.max(p.footprint, q.footprint)
  const x = s.matchX * 0.02 - 1,
    y = 1 - s.matchY * 0.02
  const limit = s.matchLimit * 0.02
  const shift = (view: ShotView, spot: Spot) => {
    const scale = 1 + Math.min(0.5, footprint / spot.footprint - 1) * s.matchZoom * 0.01
    let dx = x - spot.point.x * scale,
      dy = y - spot.point.y * scale
    const { bend } = lensCharacter(view.settings)
    if (bend) {
      // Each candidate shift also moves the lens axis. Solve against
      // the final display landmark without mutating the camera mid-fit.
      const target = { x: (x + 1) / 2, y: (1 - y) / 2 }
      for (let i = 0; i < 8; i++) {
        const p = lensSource(target, lensFrame(view.rig.camera, bend, scale, dx, dy))
        dx = 2 * p.x - 1 - spot.point.x * scale
        dy = 1 - 2 * p.y - spot.point.y * scale
      }
    }
    const amount = ramp * Math.min(1, limit / Math.max(1e-6, Math.hypot(dx, dy)))
    view.rig.shiftFilm(1 + amount * (scale - 1), amount * dx, amount * dy)
  }
  shift(a, p)
  shift(b, q)
  return t + (change - t) * visibility
}
