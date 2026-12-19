import { fireDynamics } from './environment'
import type { Settings } from './settings'

const count = 16
export function readAirMotion(value: unknown) {
  if (value == null) return
  if (
    !Array.isArray(value) ||
    value.length !== count ||
    !value.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e10)
  )
    throw Error('Invalid atmospheric motion')
  return value as number[]
}

// Integrate rates, never multiply the newest wind or flame height by the
// age of the scene. This matters in long shows with automated controls.
export class AirMotion {
  private readonly phase = new Float64Array(count)
  private started = false
  clear() {
    this.started = false
    this.phase.fill(0)
  }
  snapshot() {
    return this.started ? Array.from(this.phase) : undefined
  }
  restore(value: readonly number[] | undefined) {
    this.clear()
    if (value) {
      this.phase.set(value)
      this.started = true
    }
  }
  advance(s: Settings, dt: number, burn: number, tip: number, elapsed = 0) {
    if (!this.started) dt += elapsed
    if (dt <= 0) return
    this.started = true
    const p = this.phase
    const storm = s.weather === 'Blizzard' || s.weather === 'Sideways rain'
    const travel = dt * s.fallSpeed * Math.sqrt(s.gravity / 9.81)
    p[0] = p[0]! + dt * (s.slant + (storm ? 6 : 0))
    p[1] = p[1]! + travel
    p[2] = p[2]! + dt * (s.wind + 0.65)
    p[3] = p[3]! + travel * s.leafSpeed
    if (!s.fire && tip <= 0) return
    const { speed, launch, smoke } = fireDynamics(s)
    const rise = (dt * speed) / s.flame
    p[4] = p[4]! + rise / Math.sqrt(Math.max(0.03, burn))
    p[5] = p[5]! + rise * s.flickerRate
    p[6] = p[6]! + dt / Math.min(4.5, 4.8 / Math.max(0.1, smoke))
    if (tip > 0) p[7] = p[7]! + dt * s.flameSpeed * Math.sqrt(s.gravity / Math.max(0.02, tip * 0.48))
    // Eight launch speeds sample the nonlinear inverse time to apex.
    // Interpolation in the vertex stage keeps each ember's random speed.
    for (let i = 0; i < 8; i++) {
      const velocity = launch * (0.51 + (1.01 * i) / 7)
      const apex = Math.log1p((s.sparkDrag * velocity) / s.gravity) / s.sparkDrag
      const j = i + 8
      p[j] = p[j]! + dt / (1.64 * apex)
    }
  }
  uniforms(s: Settings, time: number, burn: number, tip: number) {
    // Legacy saves and scene previews may start at a nonzero time.
    if (!this.started && time > 0) {
      const initial = new AirMotion()
      initial.advance(s, time, burn, tip)
      return initial.phase
    }
    return this.phase
  }
}
