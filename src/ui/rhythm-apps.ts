import { drumDials, drumKeys } from '../sim/break-score'
import { infinity } from '../sim/infinity-design'
import { rhythmControls } from '../sim/rhythm'
import { sceneMask } from '../sim/scene-signals'
import { channels, lfoDials } from '../sim/settings'
import { tekher } from '../sim/tekher-design'
import { sensorKeys } from './sensor-layout'
import { px24App } from './px24-app'
import { defineApp } from './app-definition'

export const rhythmApps = [
  px24App,
  defineApp({
    id: 'lfo',
    group: 'Modulation',
    element: 'lfo-rack',
    revealFocus: true,
    keys: [
      'tempo',
      ...channels.flatMap((id) =>
        ['shape', 'envelope', 'loop', 'sync', ...Object.keys(lfoDials)].map((key) => key + id),
      ),
    ],
    needs: ['live', 'running', 'readTime'],
    active: (s) => (Object.values(s.routes).some((mask) => (mask ?? 0) & 15) ? 'LFO routing' : ''),
  }),
  defineApp({
    id: 'octopus',
    group: 'Modulation',
    element: 'octopus-studio',
    keys: ['octopusInput', 'octopus'],
    needs: ['live', 'scene'],
    active: (s) => {
      const count = s.octopus.targets.length
      const mix = s.octopus.mix
      if (mix?.bypass) return 'Bypassed'
      if (mix?.sources.length) return mix.sources.length + ' → ' + count
      if (!count) return ''
      return count === 1 ? '1 destination' : count + ' destinations'
    },
  }),
  defineApp({
    id: 'sensor',
    group: 'Modulation',
    element: 'sensor-studio',
    keys: sensorKeys,
    needs: [],
    active: (s) => (sceneMask(s) ? 'Scene routing' : ''),
  }),
  defineApp({
    id: 'drums',
    group: 'Sound',
    element: 'break-editor',
    bus: 'Drums',
    keys: drumKeys,
    needs: [],
  }),
  defineApp({
    id: 'infinity',
    group: 'Sound',
    element: 'infinity-looper',
    bus: 'Infinity',
    keys: Object.keys(infinity.controls),
    needs: [],
  }),
  defineApp({
    id: 'agate',
    group: 'Sound',
    element: 'rhythm-studio',
    bus: 'Rings',
    keys: Object.keys(rhythmControls).filter((key) => !Object.hasOwn(drumDials.controls, key)),
    needs: [],
  }),
  defineApp({
    id: 'tekher',
    group: 'Sound',
    element: 'tekher-studio',
    bus: 'Tekher',
    voice: 'Tekher',
    keys: [...Object.keys(tekher.controls), 'audioTekherLoop'],
    needs: [],
  }),
] as const
