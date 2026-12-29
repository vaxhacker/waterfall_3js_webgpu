import { apollo } from '../sim/apollo-design'
import { aviaryKeys } from '../sim/aviary'
import { fieldDials } from '../sim/field-design'
import { micKeys } from '../sim/field-mic-design'
import { fireSound } from '../sim/fire-sound'
import { noiseMachine } from '../sim/noise-machine-design'
import { mushikagoKeys } from '../sim/mushikago'
import { scripture } from '../sim/scripture-design'
import { leakyPipeApp } from './leaky-pipe-app'
import { defineApp } from './app-definition'

export const soundscapeApps = [
  leakyPipeApp,
  defineApp({
    id: 'falls',
    group: 'Sound',
    element: 'falls-studio',
    bus: 'Falls',
    keys: ['audioRoar', 'audioSpray', 'audioDrops', 'audioSwell', 'audioCycle'],
    needs: [],
  }),
  defineApp({
    id: 'noisemachine',
    group: 'Sound',
    element: 'noise-machine-studio',
    bus: 'NoiseMachine',
    keys: Object.keys(noiseMachine.controls),
    needs: [],
  }),
  defineApp({
    id: 'fire',
    group: 'Sound',
    element: 'fire-studio',
    bus: 'Fire',
    keys: Object.keys(fireSound.controls),
    needs: [],
  }),
  defineApp({
    id: 'birds',
    group: 'Sound',
    element: 'aviary-studio',
    bus: 'Birds',
    keys: aviaryKeys,
    needs: [],
  }),
  defineApp({
    id: 'crickets',
    group: 'Sound',
    element: 'mushikago-studio',
    bus: 'Crickets',
    keys: mushikagoKeys,
    needs: [],
  }),
  defineApp({
    id: 'field',
    group: 'Sound',
    element: 'field-recorder',
    bus: 'Field',
    opaque: true,
    keys: ['audioField', ...Object.keys(fieldDials.controls), ...micKeys],
    needs: ['readField'],
  }),
  defineApp({
    id: 'apollo',
    group: 'Sound',
    element: 'apollo-studio',
    bus: 'Apollo',
    voice: 'Apollo',
    keys: Object.keys(apollo.controls),
    needs: [],
  }),
  defineApp({
    id: 'scripture',
    group: 'Sound',
    element: 'scripture-studio',
    bus: 'Scripture',
    voice: 'Scripture',
    keys: [...Object.keys(scripture.controls), 'scriptureWords'],
    needs: [],
  }),
] as const
