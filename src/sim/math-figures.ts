import { oceanAmplitude } from '@waterfallsim/studio/scene/lake-cliff'
import { solidDensity } from '@waterfallsim/studio/scene/dynamics'
import { liquids } from '@waterfallsim/studio/scene/liquids'
import { blendFractions, shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { incomingWave, oceanWaves, swellTurns } from '@waterfallsim/studio/scene/ripples'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Pool swells and any incoming ocean waves. Match poolDisplacement in ripples.ts. `apart` is that of its SwellClock. */
export interface SwellTerm {
  readonly k: number
  readonly size: number
  readonly angle: number
}
export function swellTerms(s: Settings, t: number, x = 0, z = 0, apart?: readonly number[]): SwellTerm[] {
  const ice = Math.min(1, Math.max(0, (s.freeze / 100 - 0.35) / 0.61))
  const open = 1 - s.iceGlaze * ice * ice * (3 - 2 * ice)
  const gain = ((s.ripple / 100) * s.swell * open) / (1 + 0.61 * Math.log10(1 + s.viscosity))
  const turns = swellTurns(s, t, apart)
  const term = (size: number, dx: number, dz: number, k: number, wave: number): SwellTerm => {
    const psi = (x * dz + z * dx) * 1.8 + t * 0.72
    const angle = k * (x * dx + z * dz) + s.phase + s.chaos * Math.sin(psi)
    return { k, size: size * gain, angle: (angle * s.pi) / Math.PI - turns[wave]! }
  }
  const terms = [
    term(0.043, 0.48, 0.88, s.waveK, 0),
    term(0.022, -0.87, 0.49, 3.65, 1),
    term(0.018 * s.harmonic, 0.48, 0.88, 2 * s.waveK, 2),
    term(0.012, -0.36, 0.93, 7.8, 3),
  ]
  const ocean = oceanAmplitude(s) * (s.ripple / 100) * open
  if (ocean) for (const w of oceanWaves) terms.push({
    k: Math.hypot(w.x, w.z), size: ocean * w.weight,
    angle: w.x * x + w.z * z - w.rate * turns[w.clock]! + Math.PI / 2,
  })
  return terms
}
export const swellSum = (terms: readonly SwellTerm[]) =>
  terms.reduce((sum, { size, angle }) => sum + size * Math.sin(angle), 0)
/** The same sum for many points at one moment, with the settings read once. */
export function swellField(s: Settings, t: number, apart?: readonly number[]) {
  const { chaos, phase } = s, turns = swellTurns(s, t, apart), cycle = s.pi / Math.PI, drift = t * 0.72
  const terms = swellTerms(s, 0)
  const ocean = terms.slice(swellPaths.length).reduce((sum, w) => sum + w.size, 0)
  const parts = terms.slice(0, swellPaths.length).map(({ k, size }, i) => {
    const [dx, dz] = swellPaths[i]!
    return { size, along: k * dx, across: k * dz, dx, dz, turn: turns[i]! }
  })
  return (x: number, z: number) => {
    let sum = 0
    for (const p of parts)
      sum += p.size * Math.sin(cycle * (p.along * x + p.across * z + phase + chaos * Math.sin((x * p.dz + z * p.dx) * 1.8 + drift)) - p.turn)
    return ocean ? sum + ocean * incomingWave(x, z, turns) : sum
  }
}
/** The rate of each pool swell in rad/s, in the order of swellTerms. */
export const swellRates = [0.74, 0.95, 1.04, 0.78] as const
const swellPaths = [[0.48, 0.88], [-0.87, 0.49], [0.48, 0.88], [-0.36, 0.93]] as const
/** Meters from crest to crest. The scene's own π turns the wave faster or
 * slower, and at 0 there is no wave. It also gives k for a length. */
export const swellLength = (s: Settings, k: number) => (2 * Math.PI ** 2) / (k * s.pi)
export const crestSpeed = (s: Settings, k: number, rate: number) =>
  s.travel * s.fluidity * rate * Math.sqrt(s.gravity / k)

/** Share of red, green and blue left after a stretch of the liquid. */
export function transmission(s: Settings, metres: number) {
  const weights = blendFractions(s)
  const inputs = [s.liquid, s.liquidB, s.liquidC, s.liquidD]
  const juice = shareOf(s, 'Kool-Aid')
  const distance = (-s.absorption * metres) / s.clearWater
  return [0, 1, 2].map((i) => {
    const tint = inputs.reduce((sum, id, j) => sum + weights[j]! * liquids[id].tint[i]!, 0)
    const natural = Math.exp(distance * ([2.05, 0.85, 0.88][i]! - 0.83 * Math.min(0.66, tint)))
    const sugary = Math.exp(distance * [0.36, 3.4, 2.38][i]! * (0.75 + s.sugar))
    return natural * (1 - juice) + sugary * juice
  }) as [number, number, number]
}
export const schlick = (f0: number, cosine: number) => f0 + (1 - f0) * (1 - cosine) ** 5

/** Planck's law in W/sr/m³. */
export function planck(nanometres: number, kelvin: number) {
  const metres = nanometres * 1e-9
  return 1.191042972e-16 / metres ** 5 / Math.expm1(0.01438776877 / (metres * kelvin))
}
export const wienPeak = (kelvin: number) => 2897771.955 / kelvin

/** Share of drops with a radius below r, from the size exponent. */
export const dropShare = (s: Settings, r: number) =>
  s.dropMax > s.dropMin
    ? Math.min(1, Math.max(0, (r - s.dropMin) / (s.dropMax - s.dropMin))) ** (1 / s.dropBias)
    : Number(r >= s.dropMin)

/** Height of a dropped ball over the pool, one value per 1/60 s. It falls
 * freely, then the lift and drag in the readings take over as it sinks in. */
export function dropPath(s: Settings, seconds: number) {
  const density = solidDensity[s.ball === 'Stick' ? 'Wood' : s.ball]
  const drag = 4 + Math.log10(1 + s.viscosity) / s.fluidity
  const heights: number[] = []
  let y = s.dropHeight, v = 0
  const parts = 8, dt = 1 / 60 / parts
  for (let i = 0; i <= seconds * 60; i++) {
    heights.push(y)
    for (let j = 0; j < parts; j++) {
      const h = Math.min(1, Math.max(0, (s.radius - y) / (2 * s.radius)))
      const wet = h * h * (3 - 2 * h)
      v += dt * s.gravity * ((wet * s.buoyancy * s.density) / density - 1)
      v *= Math.exp(-drag * wet * dt)
      y += v * dt
    }
  }
  return heights
}

/** A steam wisp: where it is and how much is left after `age` seconds. */
export function wispAt(s: Settings, rise: number, age: number) {
  return {
    x: s.wind * s.steamDrift * (age + 0.55 * Math.expm1(-age / 0.55)),
    y: (rise * Math.log1p(1.14 * age)) / 1.14,
    left: 2 ** (-age / s.steamFade),
  }
}

/** One step of the lens fractal. Match the loop in post.wgsl. */
export type OrbitShape = Pick<Settings, 'orbitFold' | 'orbitCubic' | 'orbitConjugate'>
export function orbitStep(s: OrbitShape, x: number, y: number, cx: number, cy: number): [number, number] {
  const fx = x + (Math.abs(x) - x) * s.orbitFold
  const fy = (y + (Math.abs(y) - y) * s.orbitFold) * (1 - 2 * s.orbitConjugate)
  const sx = fx * fx - fy * fy, sy = 2 * fx * fy
  const ux = sx * fx - sy * fy, uy = sy * fx + sx * fy
  return [sx + (ux - sx) * s.orbitCubic + cx, sy + (uy - sy) * s.orbitCubic + cy]
}
/** Smooth escape count, or -1 for a point that stays. */
export function escapeCount(s: OrbitShape, x: number, y: number, cx: number, cy: number, budget: number) {
  const { orbitFold: fold, orbitCubic: cubic } = s, flip = 1 - 2 * s.orbitConjugate
  for (let i = 0; i < budget; i++) {
    const fx = x + (Math.abs(x) - x) * fold, fy = (y + (Math.abs(y) - y) * fold) * flip
    const sx = fx * fx - fy * fy, sy = 2 * fx * fy
    x = sx + (sx * fx - sy * fy - sx) * cubic + cx
    y = sy + (sy * fx + sx * fy - sy) * cubic + cy
    const size = x * x + y * y
    if (size > 64) return Math.max(0, i + 1 - Math.log2(Math.log2(Math.sqrt(size))))
  }
  return -1
}
