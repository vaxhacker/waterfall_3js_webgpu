import { apollo } from '@waterfallsim/studio/scene/apollo-design'
import { aviaryKeys } from '@waterfallsim/studio/scene/aviary'
import { fieldDials } from '@waterfallsim/studio/scene/field-design'
import { micKeys } from '@waterfallsim/studio/scene/field-mic-design'
import { fireSound } from '@waterfallsim/studio/scene/fire-sound'
import { mushikagoKeys } from '@waterfallsim/studio/scene/mushikago'
import { scripture } from '@waterfallsim/studio/scene/scripture-design'
import { leakyPipeApp } from '@waterfallsim/studio/ui/leaky-pipe-app'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { noiseMachine } from '@waterfallsim/studio/scene/noise-machine-design'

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
    keys: [...aviaryKeys, 'audioMacawStrike'],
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
