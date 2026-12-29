import { brin } from '@waterfallsim/studio/scene/brin-design'
import { carrierControls } from '@waterfallsim/studio/scene/carrier'
import { chantControls } from '@waterfallsim/studio/scene/chant-score'
import { city } from '@waterfallsim/studio/scene/city-design'
import { panFord } from '@waterfallsim/studio/scene/pan-ford-design'
import { wf2080 } from '@waterfallsim/studio/scene/wf2080-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { wf33App } from '@waterfallsim/studio/ui/wf33-app'

export const voiceApps = [
  defineApp({
    id: 'chant',
    group: 'Sound',
    element: 'chant-studio',
    bus: 'Chant',
    monitor: 'Chant',
    keys: Object.keys(chantControls),
    needs: [],
  }),
  defineApp({
    id: 'choir',
    group: 'Sound',
    element: 'choir-studio',
    bus: 'Choir',
    keys: ['audioChoir', 'audioVowel', 'audioChoirDrift', 'audioChoirDetune'],
    needs: [],
  }),
  defineApp({
    id: 'drone',
    group: 'Sound',
    element: 'drone-studio',
    bus: 'Drone',
    monitor: 'Strata',
    keys: ['audioPad', 'audioPadEnter', 'audioDrift', 'audioDetune'],
    needs: [],
  }),
  defineApp({
    id: 'brin',
    group: 'Sound',
    element: 'brin-studio',
    bus: 'Brin',
    voice: 'Brin',
    keys: Object.keys(brin.controls),
    needs: [],
  }),
  defineApp({
    id: 'city',
    group: 'Sound',
    element: 'city-studio',
    bus: 'City',
    voice: 'City',
    keys: Object.keys(city.controls),
    needs: [],
  }),
  defineApp({
    id: 'carrier',
    group: 'Sound',
    element: 'carrier-studio',
    bus: 'Carrier',
    keys: Object.keys(carrierControls),
    needs: [],
  }),
  defineApp({
    id: 'wf2080',
    windowLayout: 'flush',
    group: 'Sound',
    element: 'wf2080-studio',
    bus: 'Wf2080',
    voice: 'Wf2080',
    opaque: true,
    console: true,
    keys: Object.keys(wf2080.controls),
    needs: [],
  }),
  defineApp({
    id: 'panford',
    group: 'Sound',
    element: 'pan-ford-studio',
    bus: 'PanFord',
    voice: 'PanFord',
    console: true,
    keys: [...Object.keys(panFord.controls), 'audioPanFordStrike'],
    needs: ['watchVideo', 'camera'],
  }),
  wf33App,
] as const
