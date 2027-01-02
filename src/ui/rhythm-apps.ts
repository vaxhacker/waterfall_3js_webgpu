import { drumKeys } from '@waterfallsim/studio/scene/break-score'
import { infinity } from '@waterfallsim/studio/scene/infinity-design'
import { agateKeys } from '@waterfallsim/studio/scene/rhythm'
import { lfoMask } from '@waterfallsim/studio/scene/lfo-sources'
import { sceneMask } from '@waterfallsim/studio/scene/scene-signals'
import { channels, lfoDials } from '@waterfallsim/studio/scene/settings'
import { tekher } from '@waterfallsim/studio/scene/tekher-design'
import { sensorKeys } from '@waterfallsim/studio/ui/sensor-layout'
import { px24App } from '@waterfallsim/studio/ui/px24-app'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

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
        ['shape', 'envelope', 'envelopeTo', 'loop', 'sync', 'fmFrom', ...Object.keys(lfoDials)].map((key) => key + id),
      ),
    ],
    needs: ['live', 'running', 'readTime'],
    active: (s) => (Object.values(s.routes).some((mask) => (mask ?? 0) & lfoMask) ? 'LFO routing' : ''),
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
    keys: agateKeys,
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
