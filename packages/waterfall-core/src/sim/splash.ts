import { Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
export const splashDefaults = {
  burstPower: 1,
  burstDrops: 1,
  burstLift: 1,
  burstReach: 1,
  burstRing: 0,
  burstArc: 360,
  burstYaw: 0,
  burstSpin: 0,
  burstJets: 0,
  burstNoise: 1,
  burstWake: 1,
  burstRadius: 1,
  burstToss: 1,
}
export const splashControls = {
  burstPower: ['Burst power', 0.05, 2.5, 0.01, '×'],
  burstDrops: ['Drop count', 0.05, 3, 0.01, '×'],
  burstLift: ['Vertical lift', 0, 2.5, 0.01, '×'],
  burstReach: ['Fan width', 0.05, 3, 0.01, '×'],
  burstRing: ['Hollow center', 0, 1, 0.01, ''],
  burstArc: ['Spray arc', 1, 360, 1, '°'],
  burstYaw: ['Spray bearing', -180, 180, 1, '°'],
  burstSpin: ['Spiral twist', -720, 720, 1, '°'],
  burstJets: ['Radial jets', 0, 32, 1, ''],
  burstNoise: ['Jet scatter', 0, 1, 0.01, ''],
  burstWake: ['Impact force', 0, 3, 0.01, '×'],
  burstRadius: ['Impact radius', 0.1, 4, 0.01, '×'],
  burstToss: ['Drag impulse', 0, 3, 0.01, '×'],
} as const
export const splashAdvice = {
  burstPower: 'Multiply launch speed and the impact on the pool.',
  burstDrops: 'Multiply the number of droplets in each burst within the particle budget.',
  burstLift: 'Increase upward velocity before gravity takes over.',
  burstReach: 'Expand the horizontal spread without changing the height.',
  burstRing: 'Move drops toward a hollow expanding crown.',
  burstArc: 'Narrow the circular splash into a wedge.',
  burstYaw: 'Rotate the spray wedge around the impact point.',
  burstSpin: 'Wind the rays around the center as their speed increases.',
  burstJets: 'Divide the arc into distinct radial jets. Zero produces a continuous fan.',
  burstNoise: 'Loosen the jets and break up the fountain.',
  burstWake: 'Scale the underlying pressure wave and wake independently of spray.',
  burstRadius: 'Change the radius of the pressure impulse.',
  burstToss: 'Scale the momentum from dragging across the pool.',
}
export const splashRecipes = {
  Pebble: { burstPower: 0.53, burstDrops: 0.26, burstWake: 0.75, burstReach: 0.55 },
  Lotus: { burstJets: 12, burstNoise: 0.14, burstRing: 0.76, burstSpin: 44, burstLift: 1.22 },
  Geyser: { burstLift: 1.95, burstDrops: 1.45, burstReach: 0.26, burstWake: 1.43 },
  Fan: { burstArc: 109, burstYaw: -90, burstRing: 0.51, burstDrops: 1.4, burstReach: 1.6 },
  'Catherine wheel': {
    burstJets: 6,
    burstSpin: 313,
    burstNoise: 0.041,
    burstReach: 1.46,
    burstLift: 0.96,
    burstDrops: 2.3,
  },
  Crown: { burstRing: 0.97, burstLift: 0.64, burstReach: 1.08, burstRadius: 1.6, burstWake: 1.7 },
} satisfies Record<string, Partial<Settings>>

export function burstCohesion(s: Settings) {
  return 1 + s.tension / 400 + Math.log10(1 + s.viscosity) * 0.25
}

/** The scope supplies its own samples to leave the simulation's random sequence intact. */
export function burstVelocity(
  s: Settings, scale: number, cohesion: number, i: number, sector: number, distance: number, lift: number,
) {
  const turn = s.burstJets
    ? ((i % s.burstJets) + 0.5 + (sector - 0.5) * s.burstNoise) / s.burstJets
    : sector
  const radial = distance ** 1.6
  const a = ((s.burstYaw + (turn - 0.5) * s.burstArc + s.burstSpin * radial) * Math.PI) / 180
  const r =
    ((0.12 + radial + (1 - radial) * s.burstRing) * s.burstReach * s.force * 0.4 * scale) / cohesion
  return new Vector3(
    Math.cos(a) * r,
    ((0.15 + lift) * s.force * 0.85 * scale * s.burstLift) / cohesion,
    Math.sin(a) * r,
  )
}
