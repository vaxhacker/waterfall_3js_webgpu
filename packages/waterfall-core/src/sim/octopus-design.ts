import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { SignalMix } from '@waterfallsim/studio/scene/signal-mix'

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
