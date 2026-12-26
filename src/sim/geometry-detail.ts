/** Device choices follow the viewer across scenes, blends and quality profiles. */
export interface GeometryOptions {
  enabled: boolean
  detail: number
  micro: number
  adaptive: boolean
}

export const standardGeometry: GeometryOptions = { enabled: false, detail: 75, micro: 75, adaptive: true }
const key = 'cascade.geometry.v1'
const percent = (n: unknown, fallback: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback

export function loadGeometry(): GeometryOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && typeof saved === 'object') return {
      enabled: saved.enabled === true,
      detail: percent(saved.detail, standardGeometry.detail),
      micro: percent(saved.micro, standardGeometry.micro),
      adaptive: saved.adaptive !== false,
    }
  } catch { /* Storage can be unavailable offline. */ }
  return { ...standardGeometry }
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
}
export const originalScale: GeometryScale = { projected: 0, micro: 0 }

/** Observe the same settled FPS reports as the display governor. Reduce detail
 * after two slow reports and restore it more slowly. Never move the sliders. */
export class GeometryBudget {
  private pressure = 0
  private streak = 0
  constructor(public options = standardGeometry) {}
  configure(options: GeometryOptions) {
    this.options = options
    this.pressure = this.streak = 0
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
  scale(fixed = false): GeometryScale {
    const { enabled, adaptive, detail, micro } = this.options
    if (!enabled) return originalScale
    const share = fixed || !adaptive ? 1 : 1 - .18 * this.pressure
    return { projected: (.5 + 1.5 * detail / 100) * share, micro: micro / 100 * share }
  }
}
