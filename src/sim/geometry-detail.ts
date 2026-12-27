/** Device choices follow the viewer across scenes, blends and quality profiles. */
export const geology = ['Original', 'Red cliff', 'Fractured slabs', 'Mossy outcrop'] as const
export type Geology = typeof geology[number]

export interface Cinematic {
  surface: Geology
  resolution: 2048 | 4096
  displacement: number
  vegetation: number
  light: number
  denseWater: boolean
}
export const cinematicDefaults: Cinematic = {
  surface: 'Fractured slabs', resolution: 4096, displacement: 70, vegetation: 100, light: 100, denseWater: true,
}

export interface GeometryOptions {
  enabled: boolean
  detail: number
  micro: number
  adaptive: boolean
  cinematic?: Cinematic | undefined
  remembered?: Cinematic | undefined
  autoEnabled?: boolean | undefined
}

export const standardGeometry: GeometryOptions = { enabled: false, detail: 75, micro: 75, adaptive: true }
const key = 'cascade.geometry.v1'
const percent = (n: unknown, fallback: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback

export function loadGeometry(): GeometryOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    const c = saved?.cinematic ?? saved?.remembered
    if (saved && typeof saved === 'object') return {
      enabled: saved.enabled === true,
      detail: percent(saved.detail, standardGeometry.detail),
      micro: percent(saved.micro, standardGeometry.micro),
      adaptive: saved.adaptive !== false,
      ...c && typeof c === 'object' && !Array.isArray(c) && {
        ...saved.cinematic && saved.autoEnabled === true && { autoEnabled: true },
        [saved.cinematic ? 'cinematic' : 'remembered']: {
          surface: geology.includes(c.surface) ? c.surface : 'Original',
          resolution: c.resolution === 4096 ? 4096 : 2048,
          displacement: percent(c.displacement, cinematicDefaults.displacement),
          vegetation: percent(c.vegetation, cinematicDefaults.vegetation),
          light: percent(c.light, cinematicDefaults.light),
          denseWater: c.denseWater === true,
        },
      },
    }
  } catch { /* Storage can be unavailable offline. */ }
  return { ...standardGeometry }
}

/** Preserve the previous geometry switch and the last scan controls independently. */
export function toggleCinematic(value: GeometryOptions, on: boolean): GeometryOptions {
  const { cinematic, remembered, autoEnabled, ...base } = value
  if (on) return {
    ...base, enabled: true, cinematic: cinematic ?? remembered ?? cinematicDefaults,
    ...(!base.enabled || autoEnabled) && { autoEnabled: true },
  }
  return { ...base, enabled: base.enabled && !autoEnabled, remembered: cinematic ?? remembered }
}

export function saveGeometry(value: GeometryOptions) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch { return false }
}

export interface GeometryScale {
  /** Multiplier on projected size for picking meshes. Zero selects the original renderer. */
  projected: number
  micro: number
  cinematic?: {
    displacement: number
    vegetation: number
    light: number
    denseWater: boolean
    rocks: boolean
  }
}
export const originalScale: GeometryScale = { projected: 0, micro: 0 }

/** Observe the same settled FPS reports as the display governor. Reduce detail
 * after two slow reports and restore it more slowly. Never move the sliders. */
export class GeometryBudget {
  private pressure = 0
  private streak = 0
  constructor(public options = standardGeometry) {}
  configure(options: GeometryOptions) {
    // A lighting adjustment must leave the current mesh budget intact.
    if (this.options.enabled !== options.enabled || this.options.adaptive !== options.adaptive) {
      this.pressure = this.streak = 0
    }
    this.options = options
  }
  sample(fps: number, target: number, cap: number) {
    if (!this.options.enabled || !this.options.adaptive || fps <= 0) return
    const goal = Math.min(target || 60, cap || Infinity)
    if (fps < .88 * goal) this.streak = Math.min(0, this.streak) - 1
    else if (fps >= .97 * goal) this.streak = Math.max(0, this.streak) + 1
    else this.streak = 0
    if (this.streak <= -2 || this.streak >= 5) {
      this.pressure = Math.max(0, Math.min(4, this.pressure + (this.streak < 0 ? 1 : -1)))
      this.streak = 0
    }
  }
  get reduced() {
    return this.options.enabled && this.options.adaptive && this.pressure > 0
  }
  scale(fixed = false, before = false): GeometryScale {
    const { enabled, adaptive, detail, micro, cinematic } = this.options
    if (!enabled || (before && this.options.autoEnabled)) return originalScale
    const share = fixed || !adaptive ? 1 : 1 - .18 * this.pressure
    const scale: GeometryScale = { projected: (.5 + 1.5 * detail / 100) * share, micro: micro / 100 * share }
    if (cinematic && !before) scale.cinematic = {
      displacement: cinematic.displacement / 100,
      vegetation: cinematic.vegetation / 100 * share,
      light: cinematic.light / 100,
      denseWater: cinematic.denseWater && share >= .8,
      rocks: share >= .6,
    }
    return scale
  }
}
