import { grainKeys } from '../sim/grain-studies'
import { metalDials } from '../sim/metal-design'
import { spirit } from '../sim/spirit-design'
import { defineApp } from './app-definition'
import { beatDevilApp } from './beat-devil-app'
import { puremoodsApp } from './puremoods-app'

export const soundApps = [
  defineApp({
    id: 'spectra',
    title: 'SPECTRASCOPE',
    group: 'Sound',
    heading: 'Sound design',
    element: 'spectra-scope',
    keys: [],
    needs: [],
    words:
      'signal analyzer audio spectrum visualizer visualiser sound waveform spectrogram waterfall frequency stereo phase levels',
    glyph: 'M2 12v3M5 8v10M9 3v18M13 6v13M17 11v4M21 9v9',
    tags: ['audio', 'visualizer', 'analysis'],
    use: 'Choose a signal and inspect its spectrum, waveform and movement.',
    lore: 'The sound engineer drew a river where the graph paper ended.',
  }),
  defineApp({
    id: 'grains',
    title: 'Grains',
    group: 'Sound',
    heading: 'Sound design',
    element: 'grain-studio',
    bus: 'Grains',
    keys: grainKeys,
    needs: [],
    words: 'granular synthesis particles sample',
    glyph: 'M2 12h.5M6 8v8m4-13v18m4-14v10m4-8v6m3-3h.5',
    tags: ['audio', 'samples', 'granular'],
    use: 'Turn tiny slices of sound into a moving cloud of grains.',
    lore: 'A flour mill for sound, right down to the dust on the floor.',
  }),
  defineApp({
    id: 'metal',
    title: 'Metal',
    group: 'Sound',
    heading: 'Sound design',
    element: 'metal-studio',
    bus: 'Metal',
    keys: ['audioNoise', ...Object.keys(metalDials.controls)],
    needs: [],
    words: 'industrial noise steel impacts',
    glyph: 'M5 4h14l-4 5v6l4 5H5l4-5V9zM9 9h6m-6 6h6',
    tags: ['audio', 'metal', 'noise'],
    use: 'Layer industrial noise and tune the metallic texture.',
    lore: 'An empty foundry with one machine still running.',
  }),
  defineApp({
    id: 'spirit',
    title: 'SP1R1TB0X',
    group: 'Sound',
    heading: 'Sound design',
    element: 'spirit-studio',
    bus: 'Spirit',
    voice: 'Spirit',
    keys: Object.keys(spirit.controls),
    needs: [],
    words: 'radio static noise scanner spirit box ghost paranormal',
    glyph: 'M2 8h20v12H2zM5 8l12-6M7 11a3 3 0 1 0 0 6 3 3 0 1 0 0-6m6 1h6m-6 4h3',
    tags: ['audio', 'radio', 'noise'],
    use: 'Sweep through static and passing bands of radio noise.',
    lore: 'The dial has one extra station after midnight.',
  }),
  puremoodsApp,
  beatDevilApp,
] as const
