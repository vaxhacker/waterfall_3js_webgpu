import { FrameClock, type DeviceLimits, deviceProfiles, frameCaps, maxEdges, optionalPasses, sameLimits, unrestricted, validateLimits } from '@waterfallsim/studio/scene/display'
export {
  type DeviceLimits, type DeviceProfile, deviceProfiles, frameCaps, frameSize, maxEdges, optionalPasses,
  profileName, profileNames, renderScales, sameLimits, unrestricted, validateLimits,
} from '@waterfallsim/studio/scene/display'
import { WaterRays } from '@waterfallsim/studio/scene/water-rays'
import { copySettings, draftFrame, isFrame } from '@waterfallsim/studio/scene/frames'
import { detail, type Settings } from '@waterfallsim/studio/scene/settings'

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

/** Display-only state. No scene, tour, macro bank or imported file can raise it. */
export class DeviceBudget {
  private readonly clock = new FrameClock()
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
    this.clock.resetClock()
  }
  allow(now: number) {
    return this.clock.allow(now, this.profile.fps)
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
