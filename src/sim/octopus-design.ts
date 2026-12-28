import { defineDials } from './dials'
import type { MacroTarget } from './macro-dials'
import type { Parameter } from './settings'
import { settingGroup } from './setting-group'
import type { SignalMix } from './signal-mix'

export interface Octopus {
  readonly mix?: SignalMix
  readonly source: Parameter
  readonly targets: readonly MacroTarget[]
}

export const emptyOctopus: Octopus = { source: 'octopusInput', targets: [] }
export const octopusSettings = settingGroup({
  lock: 'Modulation',
  words: 'octopus meta input mapping destinations arms',
  dials: defineDials({
    octopusInput: [50, 'Octopus input', 0, 100, 0.1, '%',
      'Drive up to eight settings together. In Octopus, choose the range and direction of each arm or follow another slider.'],
  }),
})
