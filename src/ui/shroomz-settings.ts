/**
 * What SHROOMZ sets: the groups of its sliders, when a slider would change
 * nothing, and the ready-made looks.
 */
import { automated } from '../sim/moss-growth'
import type { Parameter, Settings } from '../sim/settings'
import type { Field } from './fields'

/** Each group of sliders with the names they have in this window. */
export const shroomGroups = {
  Patch: { fungi: 'Mushrooms', fungusSize: 'Size', tendrils: 'Tendrils', spores: 'Spore clouds' },
  Cap: { capWidth: 'Cap width', capFleck: 'Spots', capWave: 'Wavy rim', gillCount: 'Gills' },
  Stem: { stemHeight: 'Stem length' },
  Glow: { bioGlow: 'Glow', alienHue: 'Color', capGlow: 'Pulse' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type ShroomGroup = keyof typeof shroomGroups

export const shroomzKeys: readonly Field[] = [
  'mushroom', ...Object.values(shroomGroups).flatMap((group) => Object.keys(group) as Parameter[]),
]

/** Automation can bring an amount up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || automated(s, key)
export const shroomsPlanted = (s: Settings) => raised(s, 'fungi')

const onCaps: readonly Field[] = ['capWidth', 'capFleck', 'capWave', 'gillCount', 'stemHeight']
/** Why a slider would change nothing right now. */
export function shroomzIdle(key: Field, s: Settings) {
  const planted = shroomsPlanted(s), growing = planted || raised(s, 'tendrils')
  if (onCaps.includes(key) && !planted) return 'Plant mushrooms first.'
  if ((key === 'fungusSize' || key === 'capGlow') && !growing) return 'Plant mushrooms or tendrils first.'
  if ((key === 'bioGlow' || key === 'alienHue') && !growing && !raised(s, 'spores')) return 'Plant mushrooms first.'
  if (raised(s, 'bioGlow')) return
  // Without a glow only these show the spots and the color of the settings.
  const spotted = s.mushroom === 'Fly agaric' || s.mushroom === 'Mixed grove', tinted = raised(s, 'tendrils') || (planted && s.mushroom === 'Prism')
  if (key === 'capGlow' || (key === 'capFleck' && !spotted) || (key === 'alienHue' && !tinted)) return 'Raise Glow first.'
  // Spores that are already there can still be taken away.
  if (key === 'spores' && !raised(s, 'spores')) return 'Raise Glow first.'
}

type LookPatch = Partial<Settings>
const look = (patch: LookPatch): LookPatch => ({
  mushroom: 'Prism', fungi: 32, fungusSize: 1, tendrils: 0, spores: 0, capWidth: 1, capFleck: 1, capWave: 0, gillCount: 32,
  stemHeight: 1, bioGlow: 0, alienHue: 180, capGlow: 1, ...patch,
})

/** A look sets every slider of the window and nothing else. */
export const shroomLooks: Readonly<Record<string, LookPatch>> = {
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
}
