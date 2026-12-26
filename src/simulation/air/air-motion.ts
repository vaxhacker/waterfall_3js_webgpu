/**
 * How far rain, snow, wind, flames and embers have moved, and the snow and
 * water that lie on the ground.
 */
import { liquidFraction, precipitationDrift, rainStrikes } from './weather/weather-input'
import { fireDynamics } from '../core/environment'
import type { Settings } from '../settings/settings'
import type { SavedPart } from '../core/state-part'

// Only the first 16 doubles go to the GPU. A weather history also
// carries two surface fractions, the partial strike and its scatter seed.
const count = 16
const initialSeed = 32
export function readAirMotion(value: unknown) {
  if (value == null) return
  if (value instanceof Float64Array) value = Array.from(value)
  if (!Array.isArray(value) || (value.length !== count && value.length !== count + 4))
    throw Error('Invalid atmospheric motion')
  for (let i = 0; i < count; i++) {
    if (!Number.isFinite(value[i]) || Math.abs(value[i]) > 1e10) throw Error('Invalid atmospheric motion')
  }
  if (value.length > count) {
    const [snow, moisture, partial, seed] = value.slice(count)
    if (![snow, moisture, partial].every(v => Number.isFinite(v) && v >= 0 && v <= 1)
      || partial >= 1 || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
      throw Error('Invalid weather history')
  }
  return value as number[]
}

// Discard a vanishing dry tail so a cleared scene returns to the idle
// path. The cap represents saturation with excess water draining away.
const fraction = (value: number) => value < 1e-7 ? 0 : Math.min(1, value)

// Integrate rates, never multiply the newest wind or flame height by the
// age of the scene. This matters in long shows with automated controls.
export class AirMotion implements SavedPart<readonly number[] | Float64Array> {
  private readonly phase = new Float64Array(count)
  private started = false
  snow = 0
  moisture = 0
  partial = 0
  private seed = initialSeed
  clear() {
    this.started = false
    this.phase.fill(0)
    this.snow = this.moisture = this.partial = 0
    this.seed = initialSeed
  }
  copy(from: AirMotion) {
    this.restore(from.snapshot())
  }
  snapshot() {
    if (!this.started) return
    const values = Array.from(this.phase)
    if (this.snow || this.moisture || this.partial || this.seed !== initialSeed)
      values.push(this.snow, this.moisture, this.partial, this.seed)
    return values
  }
  read(value: unknown) {
    return readAirMotion(value)
  }
  restore(value?: readonly number[] | Float64Array) {
    this.clear()
    if (value) {
      this.phase.set(value.slice(0, count))
      this.snow = value[count] ?? 0
      this.moisture = value[count + 1] ?? 0
      this.partial = value[count + 2] ?? 0
      this.seed = value[count + 3] ?? initialSeed
      this.started = true
    }
  }
  // Weather owns its own repeatable sequence. Pouring or throwing objects
  // cannot change where the next flake or drop strikes.
  scatter() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  private deposit(s: Settings, dt: number) {
    const hits = rainStrikes(s, 1)
    if (!hits && !this.snow && !this.moisture) return
    const warm = Math.max(0, s.airTemp)
    // A deep, fluffy flake covers more area. Around freezing, wet
    // flakes partly melt on contact. Above 2 °C none can stick.
    const frozen = 1 - liquidFraction(s)
    const size = Math.min(2, s.flakes)
    const liquid = hits / 170 * (1 - frozen) * size
    const settling = s.snowCover ? hits * frozen * size * (.5 + .005 * s.fluff) / 760 : 0
    const thaw = warm / 115 + liquid / 36
    // A cold pack recedes slowly even without thaw. Only meltwater
    // feeds the surface film, never the fraction lost to sublimation.
    const loss = thaw + .001
    const snowRate = settling + loss
    const equilibrium = settling / snowRate
    const surplus = this.snow - equilibrium
    const snowDecay = Math.exp(-snowRate * dt)
    this.snow = fraction(equilibrium + surplus * snowDecay)

    // Integrate dW/dt = rain (1 − W) + melt S(t) − evaporation W.
    // S(t) approaches its equilibrium exponentially. Integrate that
    // term too, so early meltwater has time to dry during a long step.
    const rain = liquid / 8
    const melt = 1.5 * thaw * s.snowCover / 100
    const wetRate = rain + .012 + .0018 * warm + .004 * Math.abs(s.wind)
    const wetDecay = Math.exp(-wetRate * dt)
    const overlap = Math.abs(wetRate - snowRate) < 1e-9
      ? dt * wetDecay : (snowDecay - wetDecay) / (wetRate - snowRate)
    this.moisture = fraction(this.moisture * wetDecay
      + (rain + melt * equilibrium) * (1 - wetDecay) / wetRate + melt * surplus * overlap)
  }
  advance(s: Settings, dt: number, burn: number, tip: number, elapsed = 0) {
    // Legacy links may start late. Reconstruct the animation phase only.
    // Today's weather says nothing about the missing deposition history.
    if (dt > 0) this.deposit(s, dt)
    if (!this.started) dt += elapsed
    if (dt <= 0) return
    this.started = true
    const p = this.phase
    const travel = dt * s.fallSpeed * Math.sqrt(s.gravity / 9.81)
    p[0] = p[0]! + dt * precipitationDrift(s)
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
      initial.advance(s, 0, burn, tip, time)
      return initial.phase
    }
    return this.phase
  }
}
