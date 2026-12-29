/**
 * What Mr. BOILS sets: the groups of its sliders, what BOIL does, when a slider
 * would change nothing, and the ready-made looks.
 */
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { activeHeat } from '@waterfallsim/studio/scene/thermal'
import type { Field } from '@waterfallsim/studio/ui/fields'

export const heatKeys = ['temperature', 'boilingPoint'] as const satisfies readonly Parameter[]
/** Each group of sliders with the names they have in this window. */
export const muddGroups = {
  Vents: { ventCount: 'Active vents', ventSpread: 'Spread', ventZ: 'Center' },
  Bubbles: { bubble: 'Radius', boilRate: 'Frequency', boilKick: 'Ejection speed' },
  'Vapor and mud': { vapor: 'Vapor density', clay: 'Clay solids', mineral: 'Mineral deposits' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type MuddGroup = keyof typeof muddGroups

export const muddKeys: readonly Field[] = [...heatKeys, ...Object.values(muddGroups).flatMap((group) => Object.keys(group) as Parameter[])]

/** How hard it boils, from 0 to 1. Ice holds it back. */
export const boilHeat = (s: Settings) => activeHeat(s.temperature - s.boilingPoint, s.freeze)
/** What Bring to boil sets, here and in Explorer: a bath 15 °C over its boiling
 * point, and none of the ice that Icicle put there. */
export const bringToBoil = (s: Settings) => ({ temperature: s.boilingPoint + 15, freeze: 0 }) satisfies Partial<Settings>

const [, coldest, hottest] = controls.temperature
/** Where a temperature stands on the scale of the bath, in percent. */
export const onScale = (value: number) => 100 * (value - coldest) / (hottest - coldest)

/** Why a slider would change nothing right now. */
export function muddIdle(key: Field, s: Settings) {
  if ((key === 'clay' || key === 'mineral') && !shareOf(s, 'Mud')) return 'Only mud has clay and minerals'
}

type LookPatch = Partial<Settings>
const plain = { ventCount: 28, ventSpread: 1, bubble: .15, boilRate: 1, boilKick: 1, vapor: .84, clay: .68, mineral: .76 } satisfies LookPatch
const look = (patch: LookPatch): LookPatch => ({ ...plain, ...patch })
/** A look sets the vents, the bubbles and the mud. The heat stays with BOIL,
 * and the place of the vents with whoever put them there. */
export const muddLooks: Readonly<Record<string, LookPatch>> = {
  'Mud flats': look({ ventCount: 42, bubble: .39, boilRate: .68, vapor: .22 }),
  'Hot spring': look({ ventCount: 38, ventSpread: 1.15, bubble: .24, vapor: .82, clay: .2, mineral: .9 }),
  'Slow porridge': look({ ventCount: 11, ventSpread: .85, bubble: .45, boilRate: .32, boilKick: .4, vapor: .3, clay: .92, mineral: .25 }),
  'Paint pot': look({ ventCount: 24, bubble: .3, boilRate: .8, boilKick: .8, vapor: .4, clay: 1, mineral: 1 }),
  'Spitting mad': look({ ventCount: 34, bubble: .26, boilRate: 2.1, boilKick: 2.6, vapor: 1.1, clay: .5, mineral: .5 }),
  'Fine fizz': look({ ventCount: 48, ventSpread: 1.2, bubble: .07, boilRate: 2.4, boilKick: .7, vapor: .6, clay: .35, mineral: .6 }),
  'Lost in vapor': look({ ventCount: 30, bubble: .22, boilRate: .7, boilKick: .6, vapor: 1.8, clay: .45, mineral: .85 }),
}
