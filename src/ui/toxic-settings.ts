/**
 * What TOXIC sets, what pours in the scene, when a slider would change
 * nothing, and the ready-made looks.
 */
import type { OutfallLiquid } from '../gpu/outfall-monitor'
import { effluent, effluentRecipes } from '../sim/effluent'
import { shareOf } from '../sim/liquid-mix'
import type { Liquid } from '../sim/liquids'
import { automated } from '../sim/moss-growth'
import type { Parameter, Settings } from '../sim/settings'

export const toxicKeys = Object.keys(effluent.defaults) as readonly (keyof typeof effluent.defaults)[]
export type ToxicKey = (typeof toxicKeys)[number]

export type Waste = Extract<Liquid, 'Sewage' | 'Toxic waste'>
const slots = [
  ['liquidB', 'liquidMix'],
  ['liquidC', 'mixDoseC'],
  ['liquidD', 'mixDoseD'],
] as const

/** Automation can bring an amount up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || automated(s, key)
/** Liquid A is in the scene unless B has taken its whole share. */
const holdsFirst = (s: Settings) => s.liquidMix < 100 || automated(s, 'liquidMix')

export function pours(s: Settings, waste: Waste) {
  return (s.liquid === waste && holdsFirst(s)) || slots.some(([slot, dose]) => s[slot] === waste && raised(s, dose))
}

/** Puts one kind of waste into the scene. It takes the place of the other kind,
 * wherever that is in a mixture, or else that of the main liquid. */
export function pour(s: Settings, waste: Waste): Partial<Settings> {
  if (pours(s, waste)) return {}
  const other: Waste = waste === 'Sewage' ? 'Toxic waste' : 'Sewage'
  if (s.liquid === other && holdsFirst(s)) return { liquid: waste }
  for (const [slot, dose] of slots) if (s[slot] === other && raised(s, dose)) return { [slot]: waste }
  return holdsFirst(s) ? { liquid: waste } : { liquidB: waste }
}

/** Why a slider would change nothing right now. */
export function toxicIdle(key: ToxicKey, s: Settings) {
  const sewage = pours(s, 'Sewage'), toxic = pours(s, 'Toxic waste')
  if (key === 'sludge') return sewage ? undefined : 'Pour sewage first.'
  if (key === 'scum' || key === 'flocSize' || key === 'flocTravel') return sewage || toxic ? undefined : 'Pour sewage or toxic waste first.'
  if (!toxic) return 'Pour toxic waste first.'
  if (key !== 'wasteGlow' && !raised(s, 'wasteGlow')) return 'Raise Effluent glow first.'
  if (key === 'wasteRate' && !raised(s, 'wastePulse')) return 'Raise Pulse depth first.'
}

/** How bright the toxic liquid is at a time of the scene, from 0 to 1, as in common.wgsl. */
export const pulseAt = ({ wastePulse, wasteRate }: Pick<Settings, 'wastePulse' | 'wasteRate'>, time: number) =>
  1 - wastePulse * (0.5 - 0.5 * Math.cos(2 * Math.PI * wasteRate * time))

/** Each look sets every slider of the window and nothing else. */
export const toxicLooks: Readonly<Record<string, Partial<Settings>>> = Object.fromEntries(
  Object.entries(effluentRecipes).map(([name, patch]) => [name, { ...effluent.defaults, ...patch }]),
)

/** What the two pipes of the picture pour. They follow the shares of the
 * scene, and a scene with neither kind shows an example of both. */
export function pipes(s: Settings) {
  const share = (waste: Waste) => (pours(s, waste) ? Math.max(0.04, shareOf(s, waste)) : 0)
  const sewage = share('Sewage'), toxic = share('Toxic waste'), most = Math.max(sewage, toxic)
  return most ? { sewage: sewage / most, toxic: toxic / most } : { sewage: 1, toxic: 1 }
}
/** Everything that the picture shows of a scene. */
export const outfallOf = (s: Settings): OutfallLiquid => ({
  ...pipes(s), scum: s.scum, clump: s.flocSize, sludge: s.sludge, travel: s.flocTravel,
  glow: s.wasteGlow, flecks: s.wasteFlecks, pulse: s.wastePulse, rate: s.wasteRate,
})
