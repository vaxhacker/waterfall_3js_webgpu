import { lowAutoEdge } from '@waterfallsim/studio/scene/scene-size'
import { detail, sizes } from '@waterfallsim/studio/scene/setting-options'
import { frameTargets, type FrameTarget } from '@waterfallsim/studio/scene/performance'

export type DisplaySize = (typeof sizes)[number]
export const maxEdges = [0, 640, 960, 1280, 1600, 1920, 2560, 3840, 7680] as const
export const frameCaps = frameTargets
export const renderScales = [100, 85, 75, 67, 58, 50] as const
export const optionalPasses = ['hdr', 'trace', 'ao', 'shadows'] as const

export type DeviceLimits = {
  edge: (typeof maxEdges)[number]
  quality: (typeof detail)[number]
  fps: (typeof frameCaps)[number]
  target: FrameTarget
  renderScale: (typeof renderScales)[number]
  sharpness: number
} & Record<(typeof optionalPasses)[number], boolean>

export const unrestricted: DeviceLimits = Object.freeze({
  edge: 0,
  quality: 'Ultra',
  fps: 0,
  target: 0,
  renderScale: 100,
  sharpness: 40,
  hdr: true,
  trace: true,
  ao: true,
  shadows: true,
})

// Profiles are local ceilings. The lightest one preserves full-size DOM
// controls while reconstructing a 640 × 360 picture from about 429 × 241.
const reduced = {
  ...unrestricted,
  hdr: false,
  trace: false,
  ao: false,
} as const

export const deviceProfiles = {
  'Ultra light': {
    ...reduced,
    edge: 640,
    quality: 'Low',
    fps: 24,
    target: 24,
    renderScale: 67,
    sharpness: 25,
    shadows: false,
  },
  Battery: {
    ...reduced,
    edge: 960,
    quality: 'Low',
    fps: 24,
    target: 24,
    shadows: false,
  },
  Laptop: {
    ...reduced,
    edge: 1280,
    quality: 'Low',
    fps: 30,
    target: 30,
  },
  'Detail 30': {
    ...reduced,
    edge: 1920,
    quality: 'High',
    fps: 30,
    target: 30,
    renderScale: 67,
    sharpness: 35,
  },
  Balanced: { ...unrestricted, edge: 1920, quality: 'High', fps: 60, target: 60, hdr: false },
  Unrestricted: unrestricted,
} as const satisfies Record<string, DeviceLimits>

export type DeviceProfile = keyof typeof deviceProfiles
export const profileNames = Object.keys(deviceProfiles) as DeviceProfile[]

export function profileName(limits: DeviceLimits) {
  return profileNames.find((name) => sameLimits(deviceProfiles[name], limits)) ?? 'Custom'
}

export function sameLimits(a: DeviceLimits, b: DeviceLimits) {
  return (Object.keys(unrestricted) as (keyof DeviceLimits)[]).every((k) => a[k] === b[k])
}

export function validateLimits(x: unknown): DeviceLimits {
  if (!x || typeof x !== 'object') return unrestricted
  const s = x as DeviceLimits
  const fps = frameCaps.includes(s.fps) ? s.fps : 0
  const target = frameTargets.includes(s.target) ? s.target : 0
  return {
    edge: maxEdges.includes(s.edge) ? s.edge : 0,
    quality: detail.includes(s.quality) ? s.quality : 'Ultra',
    fps,
    target: fps && fps < target ? fps : target,
    renderScale: renderScales.includes(s.renderScale) ? s.renderScale : 100,
    sharpness: Number.isFinite(s.sharpness) ? Math.min(100, Math.max(0, Math.round(s.sharpness))) : 40,
    hdr: s.hdr !== false,
    trace: s.trace !== false,
    ao: s.ao !== false,
    shadows: s.shadows !== false,
  }
}

export function resolution(size: DisplaySize, width: number, height: number, limit: number) {
  const target = [0, 1920, 3840, 7680, 15360][sizes.indexOf(size)] ?? 0
  const longest = Math.max(width, height, 1)
  const scale = Math.min(target || longest, limit) / longest
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

export function frameSize(
  s: { size: DisplaySize; quality: DeviceLimits['quality'] },
  width: number,
  height: number,
  dpr: number,
  limit: number,
  adaptive: number,
  edge: number,
) {
  const maxSide = Math.min(edge || limit, limit)
  if (s.size !== 'Auto') return resolution(s.size, width, height, maxSide)
  // Apply adaptive scaling to the capped size. Scaling 3x Retina pixels
  // before clamping would leave every lower step at the same resolution.
  const longest = Math.max(width, height, 1)
  const scale = Math.min(maxSide / longest, s.quality === 'Low' ? Math.min(1, lowAutoEdge / longest) : dpr)
  return resolution('Auto', width * scale * adaptive, height * scale * adaptive, maxSide)
}

export class FrameClock {
  private previous = Number.NEGATIVE_INFINITY
  private due = Number.NEGATIVE_INFINITY

  resetClock() {
    this.due = this.previous = Number.NEGATIVE_INFINITY
  }

  // Phase-lock to vsync without accumulating a debt of missed frames.
  // Call only when a frame is otherwise eligible for submission.
  allow(now: number, fps: FrameTarget) {
    if (!fps) return true
    if (now >= this.previous && now + 0.35 < this.due) return false
    const dt = 1000 / fps
    if (now < this.previous || now - this.due >= dt) this.due = now
    this.previous = now
    this.due += dt
    return true
  }
}
