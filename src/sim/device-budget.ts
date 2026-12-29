import { lowAutoEdge } from '@waterfallsim/studio/scene/scene-size'
import { WaterRays } from '@waterfallsim/studio/scene/water-rays'
import { copySettings, draftFrame, isFrame } from '@waterfallsim/studio/scene/frames'
import { detail, resolution, type Settings } from '@waterfallsim/studio/scene/settings'
import { frameTargets, type FrameTarget } from '@waterfallsim/studio/scene/performance'

export const maxEdges = [0, 640, 960, 1280, 1600, 1920, 2560, 3840, 7680] as const
export const frameCaps = frameTargets
export const renderScales = [100, 85, 75, 67, 58, 50] as const
export const optionalPasses = ['hdr', 'trace', 'ao', 'shadows'] as const

export type DeviceLimits = {
  edge: (typeof maxEdges)[number]
  quality: Settings['quality']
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

export const deviceLimitsKey = 'cascade.device.v1'
// The absence of a choice differs from explicitly selecting Unrestricted.
export function loadLimits(): DeviceLimits | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(deviceLimitsKey) ?? 'null')
    if (
      value &&
      typeof value === 'object' &&
      maxEdges.includes(value.edge) &&
      detail.includes(value.quality) &&
      frameCaps.includes(value.fps)
    )
      return validateLimits(value)
  } catch {
    /* Automatic tuning still works with storage disabled. */
  }
}

// Kept apart from the limits. Profiles, Auto fit and lightweight starts
// replace those, and must leave this choice as the viewer set it.
export const reflectionsKey = 'cascade.reflections.v1'
export function loadHalfReflections() {
  try {
    return localStorage.getItem(reflectionsKey) === 'half'
  } catch {
    return false
  }
}
export function saveHalfReflections(half: boolean) {
  try {
    if (half) localStorage.setItem(reflectionsKey, 'half')
    else localStorage.removeItem(reflectionsKey)
    return true
  } catch {
    return false
  }
}

// An explicit lightweight start can only lower the user's previous budget.
// It never persists without a local gesture, and never travels in scene links.
export function laptopStart(s: DeviceLimits, mode: string | null = null) {
  const profile = mode === 'ultra'
    ? deviceProfiles['Ultra light']
    : mode === 'detail'
      ? deviceProfiles['Detail 30']
      : deviceProfiles.Laptop
  const belowScale = s.renderScale <= profile.renderScale
  return validateLimits({
    ...profile,
    quality: detail.indexOf(s.quality) < detail.indexOf(profile.quality) ? s.quality : profile.quality,
    renderScale: belowScale ? s.renderScale : profile.renderScale,
    sharpness: belowScale ? s.sharpness : profile.sharpness,
    target: s.target && s.target < profile.target ? s.target : profile.target,
    fps: s.fps && s.fps < profile.fps ? s.fps : profile.fps,
    shadows: profile.shadows && s.shadows,
    edge: s.edge && s.edge < profile.edge ? s.edge : profile.edge,
  })
}

export function frameSize(
  s: Settings,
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

/** Display-only state. No scene, tour, macro bank or imported file can raise it. */
export class DeviceBudget {
  private previous = Number.NEGATIVE_INFINITY
  private due = Number.NEGATIVE_INFINITY
  private profile: DeviceLimits = unrestricted
  private cache = new WeakMap<Settings, Settings>()
  /** Draw Ultra's pool reflection at half size. */
  halfReflections = false
  readonly rays = new WaterRays()
  get rayTarget() {
    return this.profile.target || Math.min(this.profile.fps || 60, 60)
  }

  get limits() {
    return this.profile
  }
  get active() {
    return !sameLimits(this.profile, unrestricted)
  }
  set limits(value: DeviceLimits) {
    const checked = validateLimits(value)
    this.profile = sameLimits(checked, unrestricted) ? unrestricted : Object.freeze(checked)
    this.cache = new WeakMap()
    this.resetClock()
  }

  resetClock() {
    this.due = this.previous = Number.NEGATIVE_INFINITY
  }

  // Phase-lock to vsync without accumulating a debt of missed frames.
  // Call only when a frame is otherwise eligible for submission.
  allow(now: number) {
    if (!this.profile.fps) return true
    if (now >= this.previous && now + 0.35 < this.due) return false
    const dt = 1000 / this.profile.fps
    if (now < this.previous || now - this.due >= dt) this.due = now
    this.previous = now
    this.due += dt
    return true
  }

  // Scene objects are immutable snapshots. Retain identity when nothing
  // needs limiting so landscape cache keys and route ownership stay stable.
  render(source: Settings) {
    const limits = this.profile
    if (limits === unrestricted) return source
    const existing = this.cache.get(source)
    if (existing) return existing
    const lower = detail.indexOf(source.quality) > detail.indexOf(limits.quality)
    if (!lower && !optionalPasses.some((k) => source[k] && !limits[k])) return source
    // A modulated scene arrives as a new frame every time. Store only the changes.
    const out = isFrame(source) ? draftFrame(source) : copySettings(source)
    if (lower) out.quality = limits.quality
    for (const k of optionalPasses) out[k] = source[k] && limits[k]
    this.cache.set(source, out)
    return out
  }
}
