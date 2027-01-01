/**
 * What Hydrodynamics sets: the stream and the whirlpool, and when a slider
 * would change nothing.
 */
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { whirlRecipes } from '@waterfallsim/studio/scene/whirlpool'
import type { Field } from '@waterfallsim/studio/ui/fields'

/** Each group of sliders with the names they have in this window. */
export const hydroGroups = {
  Stream: { current: 'Current', eddies: 'Eddy speed', turbulence: 'Jet turbulence' },
  Whirlpool: {
    whirlSpeed: 'Swirl speed', whirlRadius: 'Core radius', whirlX: 'Whirlpool X', whirlZ: 'Whirlpool Z',
    whirlDraw: 'Inward pull', whirlDepth: 'Funnel depth', whirlFoam: 'Spiral foam', whirlArms: 'Spiral arms',
  },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type HydroGroup = keyof typeof hydroGroups

export const hydroKeys: readonly Field[] = Object.values(hydroGroups).flatMap((group) => Object.keys(group) as Parameter[])

/** Automation can bring a value up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || !!s.routes[key]
export const whirling = (s: Settings) => raised(s, 'whirlSpeed')

/** The pool has no current of its own: it is a floor, or it is ice. */
export function stillPool(s: Settings) {
  if (s.hardFloor) return 'Hard floor is on, so there is no pool.'
  if (s.freeze >= 100 && !s.routes.freeze) return 'The water is frozen.'
}
/** Why a slider would change nothing right now. */
export function hydroIdle(key: Field, s: Settings) {
  if (key === 'turbulence') return raised(s, 'fallFlutter') && raised(s, 'breakup') ? undefined : 'The falls hold still. Turn up Sheet flutter and Breakup first.'
  const still = stillPool(s)
  if (still) return still
  if (key.startsWith('whirl') && key !== 'whirlSpeed' && !whirling(s)) return 'Start the whirlpool first.'
  if (key === 'whirlArms' && !raised(s, 'whirlFoam')) return 'Turn up Spiral foam first.'
}
/** Whether the river above the falls has the same turbulence. */
export const riverShares = (s: Settings) => s.riverEnabled && s.riverLinked

/** Start with a gentle spin, keeping the shape the user set. */
export const startSpeed = whirlRecipes.Eddy.whirlSpeed

/** The four whirlpools the window offers, with none first. */
export const whirlChoices = (['Off', 'Eddy', 'Drain', 'Maelstrom'] as const).map((name) => ({ name, patch: whirlRecipes[name] as Partial<Settings> }))
