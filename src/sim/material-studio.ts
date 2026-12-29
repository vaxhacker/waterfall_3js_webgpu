import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { withLiquid } from '@waterfallsim/studio/scene/liquids'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { waterLight } from '@waterfallsim/studio/scene/water-light'
import { lava } from '@waterfallsim/studio/scene/lava'

export const galliumKeys = [
  'metalK', 'metalRough', 'metalReflect', 'metalNeck', 'metalCords', 'metalWobble',
  'metalMouth', 'metalRise', 'metalSpread', 'metalWake', 'tension', 'dropMax', 'dropBias', 'dropAspect',
] as const
export const calderaKeys = [
  'magmaHeat', 'crust', 'viscosity', 'fluidity', 'magmaFront', 'magmaFracture', 'magmaPlate', 'magmaPulse',
] as const
/** Fire is the user's own. A Caldera program leaves it as it is. */
export const calderaFireKeys = ['magmaFire', 'magmaFlame', 'magmaSparks'] as const

export const materials = { gallium: 'Liquid metal', caldera: 'Magma' } as const
export type MaterialKind = keyof typeof materials

type Metal = Pick<Settings, typeof galliumKeys[number]>
type Lava = Pick<Settings, typeof calderaKeys[number]>
const metal = waterLight.defaults
const silver: Metal = {
  metalK: metal.metalK, metalRough: metal.metalRough, metalReflect: metal.metalReflect,
  metalNeck: metal.metalNeck, metalCords: metal.metalCords, metalWobble: metal.metalWobble,
  metalMouth: metal.metalMouth, metalRise: metal.metalRise, metalSpread: metal.metalSpread,
  metalWake: metal.metalWake, tension: 485, dropMax: 22, dropBias: 2, dropAspect: 1,
}
const rock: Lava = { ...lava.defaults, magmaHeat: 1, crust: .66, viscosity: 18000, fluidity: 1 }
const cast = (name: string, description: string, dials: Partial<Metal>) =>
  ({ name, description, patch: { ...silver, ...dials } })
const erupt = (name: string, description: string, dials: Partial<Lava>) =>
  ({ name, description, patch: { ...rock, ...dials } })

export const galliumPrograms = [
  cast('Quicksilver', 'Metallic ribbons, rounded droplets and a silver rim.', {}),
  cast('Mirror lake', 'A wide polished spill with long reflections and a quiet landing.', {
    metalRough: .044, metalK: 4.6, metalReflect: 1.18, metalNeck: .18, metalWobble: .09,
    metalMouth: 1.64, metalSpread: 1.7, metalWake: .27, metalRise: .06, dropBias: 3.2,
  }),
  cast('Split atom', 'The bridge pinches into a shower of heavy, round pearls.', {
    metalNeck: 1.5, metalCords: 24, metalWobble: .78, metalRise: .26, metalK: 4.1,
    metalSpread: .7, metalWake: 1.45, dropMax: 41, dropBias: 1.25, dropAspect: .81, tension: 500,
  }),
  cast('Drawn wire', 'Stretch a few polished filaments into a tall, narrow crown.', {
    metalCords: 5, metalNeck: 1.05, metalK: 3.5, metalRough: .078, metalWobble: .34,
    metalMouth: .52, metalSpread: .53, metalRise: .31, dropAspect: 2.65, dropBias: 1.75, tension: 270,
  }),
  cast('Pewter rain', 'Soft broad highlights and many fine drops feeding a restless pool.', {
    metalCords: 31, metalNeck: 1.18, metalRough: .43, metalReflect: .91, metalWobble: 1.34,
    metalWake: 1.85, metalRise: .11, tension: 338, dropMax: 15, dropAspect: 1.33, dropBias: 4.85,
  }),
  cast('Wet foil', 'Smooth a bright sheet down onto a low, spreading skirt.', {
    metalCords: 16, metalNeck: .05, metalWobble: 1.04, metalMouth: 1.85, metalWake: .72,
    metalReflect: 1.33, metalRough: .19, metalRise: .035, metalSpread: 1.95, tension: 141, dropAspect: 1.18,
  }),

  cast('Spun silver', 'Bright threads break away from the edge of the sheet.', {
    metalCords: 21, metalRough: .082, metalNeck: 1.15, metalReflect: 1.28, metalWobble: .79,
  }),
  cast('Bell mouths', 'Four streams flare outward as they meet the pool.', {
    metalCords: 4, metalRough: .069, metalNeck: .89, metalMouth: 1.62, metalRise: .19, metalSpread: 1.14,
    metalWake: 1.34, metalWobble: .18,
  }),
  cast('Liquid mirror', 'Broad ribbons reflect a sharp image.', {
    metalCords: 4, metalRough: .058, metalNeck: .22, metalWobble: .18,
  }),
  cast('Satin', 'Seven gently pinched ribbons soften the reflections.', {
    metalCords: 7, metalRough: .29, metalNeck: .48, metalWobble: .7,
  }),
  {
    name: 'Pure mercury', description: 'Replace the entire blend with liquid metal and restore its optical index.',
    patch: { ...silver, ...withLiquid('Liquid metal'), liquidMix: 0, mixDoseC: 0, mixDoseD: 0 },
  },
]

export const calderaPrograms = [
  erupt('Basalt', 'Dark islands set in a slow, hot flow.', {}),
  erupt('Lava lake', 'A molten face that cools just as it meets the pool.', {
    magmaFront: 91, magmaHeat: 1.48, crust: .23, magmaFracture: 68, magmaPlate: 72,
    viscosity: 12300, fluidity: 1.11, magmaPulse: 24,
  }),
  erupt('Black raft', 'Large dark slabs turn over with thin lines of light between them.', {
    magmaFront: 11, magmaHeat: .84, crust: .93, magmaFracture: 22, magmaPlate: 92,
    viscosity: 19800, fluidity: .63, magmaPulse: 9,
  }),
  erupt('Fire opal', 'Quick, small plates break into bright fragments.', {
    magmaFront: 31, magmaHeat: 1.64, crust: .67, magmaFracture: 82, magmaPlate: 9,
    viscosity: 5300, fluidity: 1.42, magmaPulse: 38,
  }),
  erupt('Kiln breath', 'Slow heat swells reveal the fault lines in a dark shelf.', {
    magmaFront: 39, magmaHeat: 1.24, crust: .85, magmaFracture: 62, magmaPlate: 66,
    viscosity: 16100, fluidity: .88, magmaPulse: 94,
  }),
  erupt('Ember thread', 'Glowing narrow veins slip through fine cooled clinker.', {
    magmaFront: 6, magmaHeat: 1.41, crust: .89, magmaFracture: 13, magmaPlate: 26,
    viscosity: 9100, fluidity: .77, magmaPulse: 56,
  }),
]

export function materialInDose(kind: MaterialKind, s: Settings) {
  return s.liquidMix >= 100 || (s.liquid !== materials[kind] && activeMaterial(kind, s))
}

export function materialDials(kind: MaterialKind, base: Settings, value: Settings): Settings {
  const active = activeMaterial(kind, base)
  const next = active ? value : { ...value, ...switchMaterial(kind, base, true) }
  if (!materialInDose(kind, base)) return next
  return kind === 'gallium' ? { ...next, tension: next.metalTension } : { ...next, viscosity: next.magmaViscosity }
}

export function materialEdit(kind: MaterialKind, base: Settings, patch: Partial<Settings>): Partial<Settings> {
  if (patch.liquid !== undefined) return { ...patch }
  const edit = { ...switchMaterial(kind, base, true), ...patch }
  if (materialInDose(kind, base)) {
    if (kind === 'gallium' && patch.tension !== undefined) {
      edit.metalTension = patch.tension
      delete edit.tension
    }
    if (kind === 'caldera' && patch.viscosity !== undefined) {
      edit.magmaViscosity = patch.viscosity
      delete edit.viscosity
    }
  }
  return edit
}

export function activeMaterial(kind: MaterialKind, settings: Settings) {
  return shareOf(settings, materials[kind]) > 0
}

/** A material is part of the shared liquid recipe. Keep the other ingredients
 * and doses when changing the base. With a pure B mix the B port owns it. */
export function switchMaterial(kind: MaterialKind, s: Settings, on: boolean): Partial<Settings> {
  const material = materials[kind]
  if (on === activeMaterial(kind, s)) return {}
  if (on) return s.liquidMix >= 100 ? { liquidB: material } : withLiquid(material)
  const patch: Partial<Settings> = {}
  if (s.liquid === material && s.liquidMix < 100) Object.assign(patch, withLiquid('Water'))
  if (s.liquidB === material && s.liquidMix > 0) patch.liquidB = 'Water'
  if (s.liquidC === material && s.mixDoseC > 0) patch.liquidC = 'Water'
  if (s.liquidD === material && s.mixDoseD > 0) patch.liquidD = 'Water'
  return patch
}
