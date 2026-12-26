/**
 * What SHROOMZ sets: the groups of its sliders, when a slider would change
 * nothing, and the ready-made looks.
 */
import { automated } from '../../../simulation/plants/moss/moss-growth'
import type { Parameter, Settings } from '../../../simulation/settings/settings'
import { shroomDefaults } from '../../../simulation/plants/mushrooms/shroom-traits'
import type { Field } from '../../settings/fields'

/** Each group of sliders with the names they have in this window. */
export const shroomGroups = {
  Patch: { fungi: 'Mushrooms', fungusSize: 'Size', tendrils: 'Tendrils', spores: 'Spore clouds' },
  Cap: { capWidth: 'Cap width', capFleck: 'Spots', capWave: 'Wavy rim', gillCount: 'Gills' },
  'Stem & glow': { stemHeight: 'Stem length', bioGlow: 'Glow', alienHue: 'Color', capGlow: 'Pulse' },
  Crown: { capHeight: 'Height', capCurl: 'Rim curl', capTilt: 'Tilt', capLobes: 'Lobes' },
  Stalk: { stemWidth: 'Width', stemBend: 'Bend', stemTwist: 'Twist', stemFoot: 'Flared foot' },
  Pigment: { capHue: 'Hue shift', capSaturation: 'Saturation', capHueSpread: 'Hue spread', stemDye: 'Stem dye' },
  Pattern: { capRings: 'Rings', capStripes: 'Stripes', capRepeats: 'Repeats', capAccent: 'Accent hue' },
  Dance: { shroomSway: 'Sway', shroomBreath: 'Breathe', shroomTempo: 'Tempo', shroomSync: 'In step' },
  Flow: { capCycle: 'Color cycle', glowTravel: 'Glow wave', capDrift: 'Pattern drift', capSpiral: 'Stripe twist' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type ShroomGroup = keyof typeof shroomGroups

export const shroomPages = {
  Grove: ['Patch', 'Cap', 'Stem & glow'],
  Shape: ['Crown', 'Stalk'],
  Color: ['Pigment', 'Pattern'],
  Motion: ['Dance', 'Flow'],
} as const satisfies Record<string, readonly ShroomGroup[]>
export type ShroomPage = keyof typeof shroomPages
export const pageNames = Object.keys(shroomPages) as ShroomPage[]
export type ShroomSlider = { [K in ShroomGroup]: keyof typeof shroomGroups[K] }[ShroomGroup]
export type ShroomLook = Pick<Settings, ShroomSlider | 'mushroom'>
export const shroomSliders = Object.values(shroomGroups).flatMap(group => Object.keys(group) as ShroomSlider[])
export const shroomzKeys = ['mushroom', ...shroomSliders] as const

export function shroomPageFor(key: Field): ShroomPage {
  return pageNames.find(page => shroomPages[page].some(group => Object.hasOwn(shroomGroups[group], key))) ?? 'Grove'
}

/** Automation can bring an amount up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || automated(s, key)
export const shroomsPlanted = (s: Settings) => raised(s, 'fungi')

const onCaps: readonly Field[] = ['capWidth', 'capFleck', 'capWave', 'gillCount', 'stemHeight']
/** Why a slider would change nothing right now. */
export function shroomzIdle(key: Field, s: Settings) {
  const planted = shroomsPlanted(s), growing = planted || raised(s, 'tendrils')
  if ((onCaps.includes(key) || Object.hasOwn(shroomDefaults, key)) && !planted) return 'Plant mushrooms first.'
  if (key === 'capSpiral' && !raised(s, 'capStripes')) return 'Raise Stripes on the Color page first.'
  if ((key === 'capDrift' || key === 'capAccent' || key === 'capRepeats') && !raised(s, 'capStripes') && !raised(s, 'capRings'))
    return 'Raise Rings or Stripes on the Color page first.'
  if ((key === 'shroomTempo' || key === 'shroomSync') && !raised(s, 'shroomSway') && !raised(s, 'shroomBreath'))
    return 'Raise Sway or Breathe first.'
  if (key === 'glowTravel' && !raised(s, 'bioGlow')) return 'Raise Glow on the Grove page first.'
  if ((key === 'fungusSize' || key === 'capGlow') && !growing) return 'Plant mushrooms or tendrils first.'
  if ((key === 'bioGlow' || key === 'alienHue') && !growing && !raised(s, 'spores')) return 'Plant mushrooms first.'
  if (raised(s, 'bioGlow')) return
  // Without a glow only these show the spots and the color of the settings.
  const spotted = s.mushroom === 'Fly agaric' || s.mushroom === 'Mixed grove', tinted = raised(s, 'tendrils') || (planted && s.mushroom === 'Prism')
  if (key === 'capGlow' || (key === 'capFleck' && !spotted) || (key === 'alienHue' && !tinted)) return 'Raise Glow first.'
  // Spores that are already there can still be taken away.
  if (key === 'spores' && !raised(s, 'spores')) return 'Raise Glow first.'
}

const look = (patch: Partial<ShroomLook>): ShroomLook => ({
  ...shroomDefaults,
  mushroom: 'Prism', fungi: 32, fungusSize: 1, tendrils: 0, spores: 0, capWidth: 1, capFleck: 1, capWave: 0, gillCount: 32,
  stemHeight: 1, bioGlow: 0, alienHue: 180, capGlow: 1, ...patch,
})

/** A look sets every slider of the window and nothing else. */
export const shroomLooks: Readonly<Record<string, ShroomLook>> = {
  'Black light poster': look({
    fungi: 44, fungusSize: 1.4, tendrils: 14, spores: 45, capWave: .6, gillCount: 40, bioGlow: 2.2, alienHue: 285, capGlow: 1.4,
  }),
  'After the rain': look({ mushroom: 'Cubensis', fungi: 38, fungusSize: .85, capWidth: 1.15, stemHeight: 1.1, gillCount: 48, bioGlow: .1, alienHue: 210 }),
  'Fairy ring': look({ mushroom: 'Fly agaric', fungi: 26, fungusSize: 1.15, capFleck: 1.7, spores: 10, bioGlow: .15, alienHue: 20 }),
  'Sheep pasture': look({ mushroom: 'Liberty cap', fungi: 60, fungusSize: .6, stemHeight: 1.5, gillCount: 24, bioGlow: .08, alienHue: 60 }),
  'Butter and thyme': look({ mushroom: 'Chanterelle', fungi: 48, fungusSize: .75, capWidth: 1.2, capWave: 1.3, stemHeight: .75, gillCount: 28, alienHue: 40 }),
  'Spilled ink': look({ mushroom: 'Inkcap', fungi: 40, fungusSize: 1.1, stemHeight: 1.45, gillCount: 60, spores: 25, bioGlow: .5, alienHue: 230, capGlow: .4 }),
  'Purple hour': look({ mushroom: 'Amethyst', fungi: 46, fungusSize: .95, capWave: .5, spores: 18, bioGlow: 1.1, alienHue: 265, capGlow: .5 }),
  'Honeycomb': look({ mushroom: 'Morel', fungi: 24, fungusSize: 1.14, capWidth: 1.1, stemHeight: .95, capWave: .25, gillCount: 24, bioGlow: .05, alienHue: 37 }),
  'Forager’s basket': look({ mushroom: 'Mixed grove', fungi: 60, fungusSize: .9, capFleck: 1.3, capWave: .3, bioGlow: .12, alienHue: 45 }),
  'Tidal lanterns': look({
    mushroom: 'Cubensis', capHue: 55, capSaturation: 1.6, capHueSpread: 75, stemDye: 67, stemBend: 25, stemTwist: 32,
    capRings: 48, capStripes: 89, capRepeats: 6, capAccent: 304, capSpiral: 82, capDrift: 1.3, capCurl: 42, capLobes: 75,
    bioGlow: .23, glowTravel: 26, shroomSway: 36, shroomBreath: 45, shroomTempo: .65,
  }),
  'Moon jelly': look({
    mushroom: 'Liberty cap', fungi: 47, stemHeight: 1.22, stemTwist: 64, stemDye: 39, capWidth: 1.32, capHeight: 1.24,
    capHue: 153, capRings: 77, capAccent: 198, capRepeats: 5, capDrift: -2, bioGlow: .65, alienHue: 72, glowTravel: 65,
    shroomBreath: 76, shroomSway: 52, shroomTempo: .55, shroomSync: 72,
  }),
  'Lava lamps': look({
    mushroom: 'Morel', fungi: 28, stemWidth: 1.38, stemFoot: 75, capHeight: 1.18, capWidth: 1.35, gillCount: 19,
    capSaturation: 1.6, capHueSpread: 28, stemDye: 62, bioGlow: .72, alienHue: 12, glowTravel: 56,
    capGlow: .45, capCycle: .5, shroomBreath: 64, shroomTempo: .48,
  }),
  'Velvet carousel': look({
    mushroom: 'Fly agaric', fungi: 34, stemBend: -34, stemTwist: 46, capTilt: -17, capHeight: .82, capLobes: 76,
    capFleck: .2, capStripes: 86, capRepeats: 8, capAccent: 48, capSpiral: -61, capDrift: -1.5, capHue: -56,
    shroomSway: 53, shroomBreath: 36, shroomSync: 68, bioGlow: .25, alienHue: 325,
  }),
}
