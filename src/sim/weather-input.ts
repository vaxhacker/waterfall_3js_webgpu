import type { Settings } from './settings'

/** Expected impacts on the pool during this step. The scene sensor and
 * the contact generator use the very same rain budget. */
export function rainStrikes(s: Settings, dt: number) {
  switch (s.weather) {
    case 'Drizzle':
    case 'Rain':
    case 'Sideways rain':
    case 'Hail':
      return dt * s.rain * s.fallSpeed * Math.sqrt(s.gravity / 9.81) * (s.weather === 'Drizzle' ? 0.34 : 1.7)
    default:
      return 0
  }
}

/** The windBend gust at zero spatial offset in scene.wgsl. */
export function gustAtOrigin(s: Settings, t: number) {
  return 1 + s.gust * Math.sin((2 * s.pi * t * s.breeze) / s.gustPeriod)
}
