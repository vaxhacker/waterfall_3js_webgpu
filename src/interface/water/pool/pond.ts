import { pond, pondRecipes } from '../sim/pond'
import type { Settings } from '../sim/settings'
import type { ParameterBankSpec } from './parameter-bank'

export const pondBank = {
  title: 'pond life',
  recipes: pondRecipes,
  base: pond.defaults,
  fields: ['lilyPads', 'lilyBlooms', 'pondScum', 'duckweed', 'frogs'],
  groups: [
    { title: 'Pond placement', fields: ['pondX', 'pondZ', 'pondSpread', 'pondSeed'] },
    { title: 'Leaves & water beads', fields: ['lilyDiameter', 'lilyHue', 'lilyCurl', 'lilyAge', 'lilyDew'] },
    { title: 'Lily flowers', fields: ['lilySize', 'lilyOpen', 'lilyPetalHue', 'lilyBlush'] },
    { title: 'Algae & duckweed', fields: ['algaeHue', 'duckweedSize', 'pondDrift'] },
    { title: 'Frog markings & motion', fields: ['frogLength', 'frogHue', 'frogHops', 'frogBreath'] },
  ],
} satisfies ParameterBankSpec

export function pondControls(s: Settings): ParameterBankSpec {
  const help = s.hardFloor
    ? 'Pond life needs a pool. Turn off Hard floor in Fluid → Pool & shoreline.'
    : 'Look down at the pool. The first leaves shelter frogs. Clear pond resets this section.'
  return { ...pondBank, help }
}
