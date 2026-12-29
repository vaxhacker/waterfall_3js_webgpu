import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const syrup = defineDials({
  syrupResistance: [
    1,
    'Syrup drag',
    0,
    3,
    0.01,
    '×',
    'Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity.',
  ],
  syrupHeat: [
    1,
    'Thermal thinning',
    0,
    2,
    0.01,
    '×',
    'Warm the bath to draw the strand faster. Viscosity sets the 20 °C reference. Turn this down to ignore temperature.',
  ],
  syrupPull: [
    0.86,
    'Thread contraction',
    0,
    1,
    0.01,
    '',
    'Pull a wide lip into narrower, rounded strands on the way down.',
  ],
  syrupWidth: [
    3.4,
    'Ropes across lip',
    1,
    12,
    0.1,
    '',
    'Set how many broad, glossy cords form across each opening.',
  ],
  syrupCreep: [
    0.34,
    'Strand wander',
    0,
    1,
    0.01,
    '',
    'Move the syrup sideways in slow folds while keeping the top anchored.',
  ],
  syrupFold: [
    0.67,
    'Landing folds',
    0,
    1.8,
    0.01,
    '×',
    'Curl the ends of sticky strands where they meet the pool.',
  ],
  syrupCoils: [
    1.07,
    'Landing turns',
    0.1,
    4,
    0.01,
    '',
    'Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them.',
  ],
  syrupRise: [
    0.16,
    'Landing mound',
    0,
    0.42,
    0.005,
    'm',
    'Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out.',
  ],
  syrupBead: [
    0.74,
    'Neck beading',
    0,
    2,
    0.01,
    '×',
    'Vary strand thickness along the flow. Long beads travel with the liquid.',
  ],
  syrupGloss: [0.89, 'Candy gloss', 0, 2, 0.01, '×', 'Adjust the narrow specular strips reflected in syrup.'],
  syrupLight: [
    0.94,
    'Backlight',
    0,
    2,
    0.01,
    '×',
    'Bring out light passing through the thinner edges of the stream and the shallow pool.',
  ],
  syrupTransmission: [
    61,
    'Maple transmission',
    1,
    99,
    0.1,
    '%',
    'Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%.',
  ],
  syrupAir: [
    0.19,
    'Trapped air',
    0,
    1,
    0.01,
    '',
    'Catch tiny bubbles in the falling strand and beneath the surface of the pool.',
  ],
  syrupBubble: [4.3, 'Bubble radius', .3, 18, .1, 'mm',
    'Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them.'],
  syrupScatter: [1.4, 'Bubble size bias', .1, 5, .05, '',
    'Favor small bubbles at higher values. A low bias makes a run of similarly sized beads.'],
  syrupPearls: [.67, 'Fine bubbles', 0, 2, .01, '×',
    'Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup.'],
  syrupLens: [.87, 'Bubble reflections', 0, 3, .01, '×',
    'Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid’s refractive index.'],
  syrupSpray: [
    0.025,
    'Sticky splash',
    0,
    1,
    0.005,
    '',
    'Set how much of the ordinary spray remains when a viscous strand touches down.',
  ],
})
export const syrupRecipes = {
  'Golden maple': { liquid: 'Maple syrup', temperature: 20, syrupTransmission: 83 },
  'Amber maple': { liquid: 'Maple syrup', temperature: 20, syrupTransmission: 61 },
  'Dark maple': { liquid: 'Maple syrup', temperature: 20, syrupTransmission: 37 },
  'Very dark maple': { liquid: 'Maple syrup', temperature: 20, syrupTransmission: 16 },
  'Cold honey': {
    liquid: 'Honey',
    temperature: 12,
    syrupResistance: 1.15,
    syrupWidth: 2.6,
    syrupPull: 0.95,
    syrupFold: 1,
  },
  'Warm drizzle': {
    liquid: 'Honey',
    temperature: 53,
    syrupResistance: 0.83,
    syrupWidth: 7.3,
    syrupGloss: 1.28,
    syrupAir: 0.26,
  },
  'Maple ribbon': {
    liquid: 'Maple syrup',
    temperature: 20,
    syrupResistance: 1,
    syrupWidth: 2,
    syrupPull: 0.63,
    syrupLight: 1.27,
    syrupGloss: 1.24,
    syrupBead: 1.12,
    syrupSpray: 0.075,
  },
  Blackstrap: {
    liquid: 'Molasses',
    temperature: 18,
    syrupResistance: 1,
    syrupWidth: 2.2,
    syrupPull: 0.9,
    syrupLight: 1.26,
    syrupCoils: 0.72,
  },
} satisfies Record<string, Partial<Settings>>

export function syrupShare(s: Settings) {
  return shareOf(s, 'Honey') + shareOf(s, 'Molasses') + shareOf(s, 'Maple syrup')
}

// Square root of a relative Arrhenius viscosity. The coefficients are
// E/(2R) in kelvins. Bound extrapolation beyond pouring temperatures.
// Only a connected strand pulls on its feed. Detached drops keep gravity.
export function syrupDrag(s: Settings) {
  const honey = shareOf(s, 'Honey'),
    molasses = shareOf(s, 'Molasses'),
    maple = shareOf(s, 'Maple syrup')
  const share = honey + molasses + maple
  if (!share || !s.syrupResistance) return 1
  const drawing = Math.sqrt(s.viscosity / 8500)
  const activation = (5700 * honey + 4900 * molasses + 2850 * maple) / share
  // The reciprocal temperatures agree at 20°C. For pure Honey with viscosity 8500,
  // resistance 1 and heat 1, the model’s drag falls from 4.5 at 20°C to 2.01 at
  // 40°C. The exponential scales only the part above 1.
  const exponent = activation * (1 / (s.temperature + 273.15) - 1 / 293.15) * s.syrupHeat
  const warm = Math.exp(Math.min(1, Math.max(-3, exponent)))
  return 1 + (3.5 * honey + 4.5 * molasses + 4.2 * maple) * s.syrupResistance * drawing * warm
}

// Circular strand at steady discharge. A v is constant, so R/R0 is
// sqrt(v0/v). The falling arc has velocity proportional to (reach, 2Ht).
export function syrupDraw(s: Settings, reach: number, t = 1) {
  // Speed grows by √(1+(2Ht/reach)²). Taking its inverse square root gives the −¼
  // exponent. With full pull and reach equal to this arc’s 6.48 m drop, the radius
  // at landing is 5^(−¼) ≈ 0.669 of its initial value.
  const weight = s.syrupPull * syrupShare(s)
  return weight ? 1 + weight * ((1 + ((2 * 6.48 * t) / reach) ** 2) ** -0.25 - 1) : 1
}

/** How the cords swing at the pool: syrupBend() at the foot, for one moment.
 * The coils have a sum of their own, see CascadeTransit.coilLead. */
export function syrupSwing(s: Settings, cycles: number, coilLead: number) {
  const share = syrupShare(s), turn = 2 * Math.PI
  return {
    pitch: 0.63 * s.syrupWidth,
    wave: ((1 - cycles) * 8.21 - 0.72) % turn,
    sway: share * s.syrupCreep,
    coil: (turn * (s.syrupCoils * cycles + coilLead) - 0.72) % turn,
    radius: share * s.syrupFold * (0.064 + 0.19 * (1 - 1 / syrupDrag(s))),
  }
}
export type SyrupSwing = ReturnType<typeof syrupSwing>
/** Where the cord at u touches, away from the middle of its landing. */
export function syrupFoot({ pitch, wave, sway, coil, radius }: SyrupSwing, u: number) {
  // Sway moves the centre along (0.21, 0.12). The coil traces a circle around it.
  // Both phases advance by pitch radians per unit u.
  const across = sway * Math.sin(wave + pitch * u), turn = coil + pitch * u
  return { x: 0.21 * across + radius * Math.cos(turn), z: 0.12 * across + radius * Math.sin(turn) }
}

export function syrupUniforms(s: Settings) {
  return [
    1 / syrupDrag(s),
    s.syrupPull,
    s.syrupWidth,
    s.syrupCreep,
    s.syrupFold,
    s.syrupCoils,
    s.syrupBead,
    s.syrupGloss,
    s.syrupLight,
    s.syrupAir,
    s.syrupSpray,
    syrupShare(s),
  ]
}
