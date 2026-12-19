import type { Field } from './fields'
import { settingLocations } from './setting-locations'

const index = new Map<string, string>()
for (const [path, keys] of Object.entries(settingLocations)) {
  for (const key of keys.split(' ')) index.set(key, path)
}
// Give controls with several homes a single memorable route. Describe
// prerequisites for controls available only with a particular material.
const primary: Partial<Record<Field, string>> = {
  audioTempo: 'Sound › Make sound › Rhythm › Shared clock',
  audioRoot: 'Sound › Make sound › Voices › Harmony',
  tempo: 'LFO › Sync to tempo',
  magmaHeat: 'Fluid › Magma',
  crust: 'Fluid › Magma',
  sugar: 'Fluid › Kool-Aid',
  warp: 'World › Vortex',
}
export function pathFor(key: Field) {
  return primary[key] ?? index.get(key) ?? 'Simulation'
}
