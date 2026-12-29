import type { Settings } from '@waterfallsim/studio/scene/settings'
import { liquids, type Liquid } from '@waterfallsim/studio/scene/liquids'
import { liquidTint } from '@waterfallsim/studio/scene/water-stain'

export const mixtureDefaults = {
  liquidB: 'Honey' as Liquid,
  liquidC: 'Oil' as Liquid,
  liquidD: 'Maple syrup' as Liquid,
  mixDoseC: 0,
  mixDoseD: 0,
  liquidMix: 0,
  mixBias: 0,
  mixPattern: 0,
  mixScale: 1,
  mixSwirl: 0.62,
  mixStretch: 1.5,
  mixSpeed: 1,
  mixBoundary: 0.08,
  mixFoam: 0,
  mixDrag: 0,
  mixSurface: 0,
}
export const mixtureControls = {
  mixDoseC: ['Dose C', 0, 200, 0.1, 'mL'],
  mixDoseD: ['Dose D', 0, 200, 0.1, 'mL'],
  liquidMix: ['Liquid B share', 0, 100, 0.1, '%'],
  mixBias: ['Ratio bias', -4, 4, 0.01, 'EV'],
  mixPattern: ['Marbling', 0, 1, 0.01, ''],
  mixScale: ['Ribbon size', 0.05, 5, 0.01, 'm'],
  mixSwirl: ['Mixing eddies', 0, 3, 0.01, '×'],
  mixStretch: ['Ribbon stretch', 0.2, 10, 0.01, '×'],
  mixSpeed: ['Mix travel', -3, 3, 0.01, '×'],
  mixBoundary: ['Interface width', 0.005, 0.5, 0.001, ''],
  mixFoam: ['Interface bubbles', 0, 2, 0.01, '×'],
  mixDrag: ['Excess viscosity', -4, 4, 0.01, 'EV'],
  mixSurface: ['Surface interaction', -1, 1, 0.01, ''],
} as const
export const mixtureAdvice: Record<keyof typeof mixtureDefaults, string> = {
  liquidB: 'Pick the second fluid. The main liquid and its physical controls stay editable as ingredient A.',
  liquidC: 'Choose the liquid for inlet C. It enters the base blend as you raise Dose C.',
  liquidD: 'Choose the liquid for inlet D. It enters the base blend as you raise Dose D.',
  mixDoseC: 'Meter C into the 100 mL base without changing the ratio between A and B.',
  mixDoseD: 'Meter D into the 100 mL base. The beaker shows each ingredient’s share of the final volume.',
  liquidMix: 'Set the B share of the 100 mL base. Ratio bias shifts the split before any additions.',
  mixBias: 'Multiply the B to A ratio by two per stop. Useful for fine control near the ends.',
  mixPattern: 'At zero the colors blend evenly. At one, the ingredients form distinct flowing ribbons.',
  mixScale: 'Set the width of a patch of liquid B on the surface in metres.',
  mixSwirl: 'Fold the two colors into each other with flowing eddies.',
  mixStretch: 'Draw the patches into long strands along the flow.',
  mixSpeed: 'Move the color boundary with the current, freeze it or reverse its travel.',
  mixBoundary: 'Adjust the width of the soft join where the two colors meet.',
  mixFoam: 'Catch pinpricks of foam along the boundary where the two liquids meet.',
  mixDrag: 'Thicken or thin the emulsion. Each stop doubles or halves viscosity at an even mixture.',
  mixSurface: 'Change surface tension at the interface. Positive values draw the mixture together.',
}
export const mixtureRecipes = {
  'Sugar house': {
    liquid: 'Maple syrup',
    liquidB: 'Water',
    liquidMix: 22,
    mixPattern: 0.71,
    mixScale: 0.57,
    mixSwirl: 0.31,
    mixSpeed: 0.31,
    mixStretch: 3.6,
    mixBoundary: 0.025,
    mixFoam: 0.04,
  },
  Treacle: {
    liquid: 'Honey',
    liquidB: 'Molasses',
    liquidMix: 53,
    mixPattern: 0.93,
    mixScale: 0.61,
    mixSwirl: 0.28,
    mixSpeed: 0.17,
    mixStretch: 4.8,
    mixDrag: 0.06,
    mixFoam: 0.02,
  },
  'Amber current': {
    liquid: 'Water',
    liquidB: 'Honey',
    liquidMix: 37,
    mixPattern: 0.94,
    mixScale: 0.93,
    mixSwirl: 0.86,
    mixStretch: 3.4,
    mixDrag: 0.5,
    mixFoam: 0.42,
  },
  'Ink in ice': {
    liquid: 'Methane',
    liquidB: 'Oil',
    liquidMix: 42,
    mixPattern: 1,
    mixBoundary: 0.042,
    mixScale: 1.34,
    mixSwirl: 1.02,
    mixStretch: 2.1,
    mixDrag: -0.7,
  },
  'Molten ore': {
    liquid: 'Magma',
    liquidB: 'Liquid metal',
    liquidMix: 55,
    mixPattern: 0.95,
    mixBoundary: 0.045,
    mixScale: 1.2,
    mixSwirl: 0.85,
    mixStretch: 2.56,
    mixSpeed: 0.43,
  },
  'Cherry cream': {
    liquid: 'Kool-Aid',
    liquidB: 'Elmer’s Glue',
    liquidMix: 29,
    mixPattern: 0.89,
    mixScale: 0.63,
    mixStretch: 1.89,
    mixDrag: -1.3,
  },
  'Silt fan': {
    liquid: 'Water',
    liquidB: 'Sand',
    liquidMix: 32,
    mixPattern: 0.78,
    mixScale: 2,
    mixBoundary: 0.16,
    mixStretch: 1.8,
    mixFoam: 0.45,
  },
  'Canal scum': {
    liquid: 'Sewage',
    liquidB: 'Oil',
    liquidMix: 23,
    mixPattern: 0.91,
    mixScale: 1.46,
    mixSwirl: 1.5,
    mixStretch: 1.7,
    mixBoundary: 0.04,
    mixFoam: 0.8,
  },
  Fallout: {
    liquid: 'Toxic waste',
    liquidB: 'Water',
    liquidMix: 64,
    mixPattern: 0.93,
    mixScale: 0.78,
    mixStretch: 2.82,
    mixSwirl: 0.61,
    mixFoam: 0.12,
  },
  'Prism tide': {
    liquid: 'Water', liquidB: 'Plasma', liquidMix: 45, liquidC: 'Oil', mixDoseC: 35,
    liquidD: 'Kool-Aid', mixDoseD: 85, mixPattern: 0.94, mixScale: 0.64, mixSwirl: 1.27,
    mixStretch: 2.6, mixSpeed: 0.61, mixFoam: 0.15,
  },
  'Maple cream': {
    liquid: 'Maple syrup', liquidB: 'Honey', liquidMix: 30, liquidC: 'Water', mixDoseC: 55,
    liquidD: 'Elmer’s Glue', mixDoseD: 75, mixPattern: 0.88, mixScale: 1.7, mixSwirl: 0.41,
    mixStretch: 4.5, mixSpeed: 0.26, mixFoam: 0.24, mixDrag: 0.65,
  },
  'Ember glass': {
    liquid: 'Magma', liquidB: 'Liquid metal', liquidMix: 35, liquidC: 'Oil', mixDoseC: 24,
    liquidD: 'Plasma', mixDoseD: 96, mixPattern: 0.98, mixScale: 0.94, mixSwirl: 0.79,
    mixStretch: 3.7, mixBoundary: 0.026, mixSpeed: 0.47,
  },
  'Ion storm': {
    liquid: 'Oil',
    liquidB: 'Plasma',
    liquidMix: 18,
    mixPattern: 1,
    mixScale: 0.51,
    mixSwirl: 0.61,
    mixBoundary: 0.022,
    mixStretch: 2.25,
    mixSpeed: 0.48,
  },
} satisfies Record<string, Partial<Settings>>
export function fraction(s: Settings) {
  const t = s.liquidMix / 100
  if (t === 0 || t === 1) return t
  // The B:A ratio becomes 2^bias × t/(1−t). Normalizing by the new total keeps
  // both fractions in [0,1]. At 50% and +1 EV, B supplies two thirds.
  const w = t * 2 ** s.mixBias
  return w / (1 - t + w)
}
export function hasMixture(s: Settings) {
  return s.liquidMix > 0 || s.mixDoseC > 0 || s.mixDoseD > 0
}

export function blendVolume(s: Settings) {
  return 100 + s.mixDoseC + s.mixDoseD
}

/** Volume fractions after dosing. Keep the historical two-inlet case exact. */
export function blendFractions(s: Settings) {
  const w = fraction(s)
  if (!s.mixDoseC && !s.mixDoseD) return [1 - w, w, 0, 0] as const
  // A and B share the first 100 mL. A 50 mL dose of C makes it one third of the
  // result and leaves the A:B ratio intact.
  const volume = blendVolume(s)
  return [(1 - w) * 100 / volume, w * 100 / volume, s.mixDoseC / volume, s.mixDoseD / volume] as const
}

export function blendNames(s: Settings) {
  const inputs = [s.liquid, s.liquidB, s.liquidC, s.liquidD]
  const weights = blendFractions(s)
  return [...new Set(inputs.filter((_, i) => weights[i]! > 0))]
}

export function shareOf(s: Settings, liquid: Liquid) {
  const w = fraction(s)
  const base = (s.liquid === liquid ? 1 - w : 0) + (s.liquidB === liquid ? w : 0)
  if (!s.mixDoseC && !s.mixDoseD) return base
  return (100 * base + (s.liquidC === liquid ? s.mixDoseC : 0)
    + (s.liquidD === liquid ? s.mixDoseD : 0)) / blendVolume(s)
}
// Mix the Lorentz–Lorenz term by volume, then solve for n.
const polar = (n: number) => (n * n - 1) / (n * n + 2)
const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
/** Apply exactly once after modulation, keeping the primary sliders editable. */
export function liquidState(s: Settings): Settings {
  if (!hasMixture(s)) return s
  return { ...s, ...mixtureProperties(s) }
}
// Each pair of unlike materials contributes 4φᵢφⱼ. Splitting a dose
// between two inlets must not manufacture a new interface.
export function contactFactor(s: Settings, weights = blendFractions(s)) {
  const ids = [s.liquid, s.liquidB, s.liquidC, s.liquidD]
  let pairs = 0
  for (let i = 1; i < ids.length; i++)
    for (let j = 0; j < i; j++)
      if (ids[i] !== ids[j]) pairs += weights[i]! * weights[j]!
  // Group by liquid with shares pᵢ. Expanding (Σpᵢ)² gives 4 × pairs = 2(1−Σpᵢ²).
  // Equal halves give 1, equal thirds give 4/3 before the cap.
  return Math.min(1, 4 * pairs)
}

// Multi-ingredient blends use ideal volume additivity. Log viscosity,
// interface drag and surface interaction are visual approximations. The
// interaction factor equals the two-material 4ab law for every binary pair.
export function ingredient(s: Settings, id: Liquid) {
  const reference = liquids[id]
  // A material has one dial even when several open ports carry it.
  // At 100% B the hidden base retains its own settings for later.
  if (s.liquid === id && s.liquidMix < 100) {
    if (id === 'Magma') return { ...reference, viscosity: s.viscosity }
    if (id === 'Liquid metal') return { ...reference, tension: s.tension }
  }
  if (id === 'Magma' && s.magmaViscosity !== undefined && s.magmaViscosity !== reference.viscosity)
    return { ...reference, viscosity: s.magmaViscosity }
  if (id === 'Liquid metal' && s.metalTension !== undefined && s.metalTension !== reference.tension)
    return { ...reference, tension: s.metalTension }
  return reference
}

function dosedProperties(s: Settings) {
  const weights = blendFractions(s)
  const inputs = [s, ingredient(s, s.liquidB), ingredient(s, s.liquidC), ingredient(s, s.liquidD)] as const
  let density = 0, tension = 0, absorption = 0, index = 0, logViscosity = 0
  for (const [i, p] of inputs.entries()) {
    const w = weights[i]
    if (!w) continue
    density += p.density * w
    tension += p.tension * w
    absorption += p.absorption * w
    // Rearrange r = (n²−1)/(n²+2) to get n² = (1+2r)/(1−r). Equal volumes of Water
    // and Honey give n ≈ 1.40933 after averaging r.
    index += polar(p.ior) * w
    logViscosity += Math.log2(p.viscosity) * w
  }
  const boundary = contactFactor(s, weights)
  return {
    density, absorption,
    ior: Math.sqrt((1 + 2 * index) / (1 - index)),
    viscosity: between(2 ** (logViscosity + s.mixDrag * boundary), 0.1, 20000),
    tension: between(tension * (1 + s.mixSurface * boundary), 1, 500),
  }
}
export function mixtureProperties(s: Settings) {
  if (s.mixDoseC || s.mixDoseD) return dosedProperties(s)
  const w = fraction(s),
    b = ingredient(s, s.liquidB)
  if (w === 1) {
    const { viscosity, density, tension, ior, absorption } = b
    return { liquid: s.liquidB, viscosity, density, tension, ior, absorption }
  }
  const mix = (a: number, b: number) => a + (b - a) * w
  // The viscosity term A × (B/A)^w is the same geometric mean as summing weighted
  // logarithms over the four ports and exponentiating. At zero drag, equal volumes
  // of Water and Honey give √(1 × 8500) ≈ 92.2 mPa·s.
  const boundary = s.liquid === s.liquidB ? 0 : 4 * w * (1 - w)
  const r = mix(polar(s.ior), polar(b.ior))
  return {
    ior: Math.sqrt((1 + 2 * r) / (1 - r)),
    density: mix(s.density, b.density),
    absorption: mix(s.absorption, b.absorption),
    viscosity: between(
      s.viscosity * (b.viscosity / s.viscosity) ** w * 2 ** (s.mixDrag * boundary),
      0.1,
      20000,
    ),
    tension: between(mix(s.tension, b.tension) * (1 + s.mixSurface * boundary), 1, 500),
  }
}
export function mixtureUniforms(s: Settings) {
  return [
    ...liquidTint(s, s.liquidB),
    Object.keys(liquids).indexOf(s.liquidB),
    fraction(s),
    s.mixPattern,
    s.mixScale,
    s.mixSwirl,
    s.mixStretch,
    s.mixSpeed,
    s.mixBoundary,
    s.mixFoam,
  ]
}
