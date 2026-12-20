import { mixerPath } from './mixer-address'
import { instrumentFor, instruments } from './instrument-catalog'
import { sendFor } from '../sim/zone-effects'
import type { Field } from './fields'
import { otherLocations, settingLocations } from './setting-locations'

const index = new Map<string, string>()
for (const [path, keys] of Object.entries(settingLocations)) {
  for (const key of keys.split(' ')) index.set(key, path)
}
// Give controls with several homes a single memorable route. Describe
// prerequisites for controls available only with a particular material.
const primary: Partial<Record<Field, string>> = {
  tempo: 'LFO › Sync to tempo',
  sun: 'World › Sky & sunlight',
  elevation: 'World › Sky & sunlight',
  magmaHeat: 'Fluid › Magma',
  crust: 'Fluid › Magma',
  sugar: 'Fluid › Kool-Aid',
  warp: 'World › Vortex',
}
export function pathFor(key: Field) {
  const app = instrumentFor(key)
  if (app) return `Apps › ${instruments[app].title}`
  const effect = sendFor(key)
  if (effect === 'reveal') return 'A/B › Second scene'
  if (effect) return index.get(effect) ?? 'Render'
  const audio = mixerPath(key)
  if (audio) return audio
  return primary[key] ?? index.get(key)?.replace('Color › Zones', 'Color › Materials') ?? 'Simulation'
}

// Linking the river swaps four upstream controls. A search must never
// change the scene to make a control available.
export function inspectorPath(key: Field, linked: boolean) {
  const home = pathFor(key)
  if (home !== 'Fluid › Upstream river') return home
  if (linked && ['riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'].includes(key))
    return `${home} › Turn off Link to waterfall`
  if (!linked) {
    if (key === 'riverSpeed') return `${home} › Turn on Link to waterfall`
    if (key === 'turbulence' || key === 'chop' || key === 'foam') return otherLocations[key]?.[0] ?? home
  }
  return home
}

// Only the four tabs with expandable groups use the second path segment
// as a section button. A prerequisite such as “Fluid › Magma” is just a hint.
export function inspectorGroup(path: string) {
  const [tab, group] = path.split(' › ')
  if (!group || !Object.hasOwn(settingLocations, path)) return
  if (tab === 'Fluid' || tab === 'World' || tab === 'Motion' || tab === 'Render')
    return { tab, group } as const
}

// Search all visible homes but keep one stable breadcrumb for pins and results.
export function searchPaths(key: Field) {
  if (instrumentFor(key)) return [pathFor(key)]
  const first = sendFor(key) ? undefined : index.get(key)?.replace('Color › Zones', 'Color › Materials')
  const home = pathFor(key)
  // Some apps include an existing lamp or scene setting for context.
  // Searching by app name lists only the controls it actually owns.
  const others = (otherLocations[key] ?? []).filter(path => !path.startsWith('Apps › '))
  if (!others.length && first === home) return [home]
  return [...new Set([home, first ?? home, ...others])]
}
