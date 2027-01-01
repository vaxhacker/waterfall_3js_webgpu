import type { Settings } from '@waterfallsim/studio/scene/settings'

export const whirlDefaults = {
  whirlX: 0,
  whirlZ: 3.1,
  whirlRadius: 1.25,
  whirlSpeed: 0,
  whirlDraw: 0.72,
  whirlDepth: 1,
  whirlFoam: 0.64,
  whirlArms: 3,
}
export const whirlControls = {
  whirlSpeed: ['Swirl speed', -10, 10, 0.01, 'm/s'],
  whirlRadius: ['Core radius', 0.18, 5, 0.01, 'm'],
  whirlX: ['Whirlpool X', -10, 10, 0.01, 'm'],
  whirlZ: ['Whirlpool Z', -3, 24, 0.01, 'm'],
  whirlDraw: ['Inward pull', 0, 4, 0.01, 'm/s'],
  whirlDepth: ['Funnel depth', 0, 3, 0.01, '×'],
  whirlFoam: ['Spiral foam', 0, 2, 0.01, '×'],
  whirlArms: ['Spiral arms', 1, 9, 1, ''],
} as const
export const whirlAdvice: Record<keyof typeof whirlDefaults, string> = {
  whirlSpeed:
    'Choose the fastest part of the current. Negative speeds reverse the rotation. Set zero to switch the whirlpool off.',
  whirlRadius: 'Distance from the centre to the fastest moving ring. Larger cores sweep more of the pool.',
  whirlX: 'Move the vortex across the pool in world metres.',
  whirlZ: 'Move the vortex away from the lip and into the foreground.',
  whirlDraw: 'Draw floating objects toward the centre as they orbit.',
  whirlDepth:
    'Scale the surface depression predicted from swirl speed and gravity. The funnel stops above the bed.',
  whirlFoam: 'Catch light in curved foam streaks around the centre.',
  whirlArms: 'Set the number of foam trails winding into the vortex.',
}
export const whirlRecipes = {
  Eddy: { whirlRadius: 0.82, whirlSpeed: 1.56, whirlDraw: 0.19, whirlFoam: 0.55, whirlArms: 2 },
  Drain: { whirlRadius: 0.68, whirlSpeed: -3.65, whirlDraw: 1.52, whirlFoam: 1.18, whirlArms: 4 },
  Maelstrom: { whirlRadius: 2.08, whirlSpeed: 5.36, whirlDraw: 1.37, whirlFoam: 1.58, whirlArms: 3 },
  Off: { whirlSpeed: 0 },
} satisfies Record<string, Partial<Settings>>

// Tangential speed U q exp((1-q²)/2), q = r/R. Integrating v²/(gr)
// gives the free-surface depression D exp(-q²) used by both solvers.
export function whirlField(s: Settings) {
  const mobility = ((1 - s.freeze / 100) * s.fluidity) / (1 + 0.32 * Math.log10(1 + s.viscosity))
  const speed = s.whirlSpeed * mobility
  const draw = s.whirlDraw * Math.min(1, Math.abs(speed))
  // Substitution r = Rq cancels R in dr/r. At fixed speed, doubling R spreads the
  // dip over twice the distance without deepening it. Reversing the swirl leaves
  // the dip unchanged because speed enters squared. The 0.88 cap reserves 12% of
  // the water depth.
  const depth = Math.min(0.88 * s.depth, (s.whirlDepth * Math.E * speed ** 2) / (2 * s.gravity))
  return { speed, draw, depth }
}
export type WhirlField = ReturnType<typeof whirlField>

export function whirlAt(s: Settings, field: WhirlField, x: number, z: number) {
  const dx = (x - s.whirlX) / s.whirlRadius
  const dz = (z - s.whirlZ) / s.whirlRadius
  const q2 = dx * dx + dz * dz
  if (!field.speed || q2 > 16) return
  // The tangent and inward vectors both have length q. Differentiating q
  // exp((1−q²)/2) gives a factor 1−q², so both speeds peak at one radius. At the
  // four-radius cutoff only 0.22% of peak speed remains.
  const decay = Math.exp(0.5 * (1 - q2))
  return {
    height: -field.depth * Math.exp(-q2),
    vx: decay * (-field.speed * dz - field.draw * dx),
    vz: decay * (field.speed * dx - field.draw * dz),
  }
}
export function whirlUniforms(s: Settings) {
  const { speed, draw, depth } = whirlField(s)
  return [s.whirlX, s.whirlZ, s.whirlRadius, speed, depth, draw, s.whirlFoam, s.whirlArms]
}
