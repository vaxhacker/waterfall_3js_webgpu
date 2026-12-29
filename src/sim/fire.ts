import type { Settings } from '@waterfallsim/studio/scene/settings'

// Additional controls are kept separate from the original fire settings so
// older scene files can inherit them without relaxing validation of other keys.
export const fireDefaults = {
  fuelLoad: 1,
  flameSplit: 1,
  flameTaper: 1,
  flameEdge: 1,
  fireDraft: 0,
  flameTwist: 0,
  fireEddy: 1,
  flameBreakup: 1,
  coreBoost: 39,
  tipCooling: 16,
  blueBase: 1,
  flameGlow: 1,
  flickerRate: 1,
  fireSoftness: 1,
  bedLight: 54,
  coalHeat: 64,
  sparkSize: 5.5,
  sparkTrail: 8,
  sparkCooling: 0.85,
  smokeAngle: 10,
}

type FireKey = keyof typeof fireDefaults
export const fireControls = {
  fuelLoad: ['Fuel load', 0.4, 2.25, 0.05, '×'],
  flameSplit: ['Flame split', 0, 1.4, 0.01, '×'],
  flameTaper: ['Flame taper', 0.25, 1.9, 0.01, '×'],
  flameEdge: ['Flame softness', 0.2, 2, 0.01, '×'],
  fireDraft: ['Local draft', -6, 6, 0.05, 'm/s'],
  flameTwist: ['Flame twist', -360, 360, 1, '°'],
  fireEddy: ['Eddy size', 0.35, 2.5, 0.01, '×'],
  flameBreakup: ['Fine turbulence', 0, 2.5, 0.01, '×'],
  coreBoost: ['Core heat gain', 0, 90, 1, '%'],
  tipCooling: ['Tip cooling', 0, 55, 1, '%'],
  blueBase: ['Blue base', 0, 6, 0.05, '×'],
  flameGlow: ['Flame glow', 0.05, 3, 0.05, '×'],
  flickerRate: ['Flicker rate', 0.1, 3, 0.01, '×'],
  fireSoftness: ['Source softness', 0.25, 2.5, 0.01, '×'],
  bedLight: ['Light from coals', 0, 100, 1, '%'],
  coalHeat: ['Coal heat', 40, 100, 1, '%'],
  sparkSize: ['Spark radius', 1, 18, 0.5, 'mm'],
  sparkTrail: ['Spark exposure', 0, 30, 1, 'ms'],
  sparkCooling: ['Spark half-life', 0.05, 3, 0.05, 's'],
  smokeAngle: ['Smoke spread', 0, 32, 1, '°'],
} as const satisfies Record<FireKey, readonly [string, number, number, number, string]>

export const fireAdvice: Record<FireKey, string> = {
  fuelLoad: 'Thicker logs store more heat and take more water to put out.',
  flameSplit: 'Separate the three outer tongues from the center. Zero brings all four together.',
  flameTaper: 'Pinch the sides of the flame as it rises. Lower values give the flame a broader crown.',
  flameEdge: 'Widen the transition from clear air to luminous gas.',
  fireDraft: 'Add a local crosswind to the scene wind. It bends the flame, sparks and wood smoke.',
  flameTwist: 'Turn the fuel streams through this angle from the logs to the tip. Change sign to reverse.',
  fireEddy: 'Enlarge the moving pockets of hot gas. Smaller eddies give a fine, fast ripple.',
  flameBreakup: 'Break up the surface of the flame with smaller eddies. Zero keeps only the broad motion.',
  coreBoost: 'Raise the bright center above the reference flame temperature.',
  tipCooling: 'Cool the gas as it rises. The drop at the tip is a percentage of the flame temperature.',
  blueBase:
    'Strengthen the blue reaction front. Higher values extend it up the flame and reduce glowing soot.',
  flameGlow: 'Change the light coming directly from the flame. Firelight sets the light cast on surfaces.',
  flickerRate: 'Speed up the pulses of light and heat relative to the rising gas.',
  fireSoftness: 'Widen the source of the firelight to soften nearby highlights and reduce glare.',
  bedLight: 'Move a share of the firelight from the rising gas to the warm log bed.',
  coalHeat: 'Set the temperature of the coals as a fraction of flame temperature.',
  sparkSize: 'Set the mean radius of the short sparks thrown by the logs.',
  sparkTrail: 'Stretch each spark along its path by the distance traveled during this exposure.',
  sparkCooling: 'Set the time for an airborne spark to lose half its excess heat.',
  smokeAngle: 'Set the half-angle of the widening smoke column above the fire.',
}

export function fireBend(s: Settings, height = s.flame) {
  const speed = s.flameSpeed * Math.sqrt(s.gravity * height)
  return 0.72 * height * Math.tanh((0.85 * (s.wind + s.fireDraft)) / Math.max(0.45, speed))
}

export function fireRadius(s: Settings) {
  return (0.25 + 0.76 * s.flameRadius) * s.fireSoftness
}

export function coalKelvin(s: Settings) {
  return (s.coalHeat * s.warmth) / 100
}

// Same three spectral samples as glowColor in common.wgsl, before grading.
export function fireChroma(kelvin: number) {
  const temperature = Math.max(500, kelvin)
  return [1, 2.30544 * Math.exp(-4024.55 / temperature), 6.28788 * Math.exp(-9837.79 / temperature)] as const
}

// Representative vertical launch. A finite series of such arcs is emitted
// on the GPU with independent phases, launch angles and speeds.
export function sparkAt(s: Settings, launch: number, age: number) {
  const travel = -Math.expm1(-s.sparkDrag * age) / s.sparkDrag
  const terminal = s.gravity / s.sparkDrag
  const heat = 2 ** (-age / s.sparkCooling)
  return {
    height: (launch + terminal) * travel - terminal * age,
    drift: (s.wind + s.fireDraft) * (age - travel),
    kelvin: 293 + (1.3 * s.warmth - 293) * heat,
  }
}

// At fixed log length and density, mass is proportional to radius squared.
// Supply the derived quantities in metres, seconds, radians and kelvins.
export function fireUniforms(s: Settings) {
  return [
    Math.sqrt(s.fuelLoad),
    s.flameSplit,
    s.flameTaper,
    s.flameEdge,
    s.wind + s.fireDraft,
    (s.flameTwist * Math.PI) / 180,
    1 / s.fireEddy,
    s.flameBreakup,
    s.coreBoost / 100,
    s.tipCooling / 100,
    s.blueBase,
    s.flameGlow,
    s.flickerRate,
    fireRadius(s),
    s.bedLight / 100,
    coalKelvin(s),
    s.sparkSize / 1000,
    s.sparkTrail / 1000,
    Math.LN2 / s.sparkCooling,
    Math.tan((s.smokeAngle * Math.PI) / 180),
  ] as const
}

export const fireRecipes = [
  {
    name: 'Kindling',
    description: 'Thin sticks burn in short, separate flames with a few fast sparks.',
    patch: {
      fire: true,
      fuelLoad: 0.55,
      flame: 0.95,
      flameRadius: 0.36,
      flameSplit: 1.36,
      flameTaper: 1.3,
      fireEddy: 0.68,
      flickerRate: 1.2,
      firePower: 1.25,
      smoke: 21,
      sparkSpeed: 1.24,
      sparkSize: 4,
      sparkCooling: 0.45,
    },
  },
  {
    name: 'Low coals',
    description: 'Bank the fire low over thick logs. Most of the light comes from the coals.',
    patch: {
      fire: true,
      fuelLoad: 1.65,
      flame: 0.55,
      flameRadius: 0.62,
      flameSplit: 1.3,
      warmth: 1300,
      flameSpeed: 0.66,
      coreBoost: 17,
      coalHeat: 81,
      coalGlow: 1.8,
      flameGlow: 0.65,
      firePower: 0.95,
      bedLight: 82,
      flicker: 38,
      embers: 22,
      blueBase: 0.25,
      smoke: 48,
      smokeAngle: 14,
    },
  },
  {
    name: 'Crosswind',
    description: 'A local gust bends the flame and blows sparks across the pool.',
    patch: {
      fire: true,
      flame: 1.85,
      fireDraft: 3.45,
      flameSpeed: 0.84,
      flameTwist: -90,
      flameSplit: 1.18,
      fireCurl: 1.35,
      flameBreakup: 1.32,
      smoke: 52,
      smokeAngle: 7,
      sparkTrail: 17,
      sparkCooling: 1.35,
      sparkSize: 6.5,
    },
  },
  {
    name: 'Blue jet',
    description: 'A narrow, hot flame with a blue reaction front and almost no smoke.',
    patch: {
      fire: true,
      fuelLoad: 0.8,
      warmth: 3100,
      flame: 1.25,
      flameRadius: 0.29,
      flameSplit: 0.33,
      flameSpeed: 1.65,
      flameTwist: 75,
      fireCurl: 0.43,
      flameBreakup: 0.4,
      fireDensity: 0.57,
      coalHeat: 46,
      coalGlow: 0.35,
      flameEdge: 0.54,
      flameGlow: 0.65,
      coreBoost: 54,
      tipCooling: 8,
      blueBase: 6,
      bedLight: 14,
      flicker: 28,
      firePower: 1.35,
      smoke: 3,
      embers: 6,
    },
  },
  {
    name: 'Bonfire',
    description: 'A tall, twisting column throws bright sparks from a broad bed of wood.',
    patch: {
      fire: true,
      flame: 2.55,
      flameRadius: 0.66,
      fuelLoad: 1.45,
      firePower: 2.85,
      flameTwist: 165,
      fireDraft: 1.35,
      flameTaper: 1.4,
      sparkSize: 7,
      flameSplit: 1.2,
      flameBreakup: 1.5,
      smoke: 45,
      flicker: 82,
      embers: 78,
    },
  },
] satisfies { name: string; description: string; patch: Partial<Settings> }[]
