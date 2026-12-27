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
    title: 'LFO Studio',
    group: 'Modulation',
    heading: 'Rhythm',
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
    words:
      'oscillator low frequency eurorack designer modular patch modulation envelope adsr waveform mappings tempo sync automation automate wobble random animate',
    glyph: 'M2 12c3-13 7-13 10 0s7 13 10 0M2 3h5m10 18h5M4 16v5h5M15 3h5v5',
    tags: ['modulation', 'motion', 'rhythm'],
    use: 'Shape four oscillators and their envelopes to move assigned controls over time.',
    lore: 'Four clocks on the same wall. None of them agree.',
  }),
  defineApp({
    id: 'octopus',
    title: 'Octopus',
    group: 'Modulation',
    heading: 'Rhythm',
    element: 'octopus-studio',
    keys: ['octopusInput', 'octopus'],
    needs: ['live', 'scene'],
    active: (s) => {
      const count = s.octopus.targets.length
      if (!count) return ''
      return count === 1 ? '1 destination' : count + ' destinations'
    },
    words: 'meta device macro controller parameter router link fan out automation one to many eight arms hydra',
    glyph: 'M6 12V8a6 6 0 0 1 12 0v4m-9-3h.5m5 0h.5M6 12c-1 3-4 2-4 0m6 1c-2 7-6 6-6 5m8-4c0 4-1 7-4 7M11 14l-1 8m3-8 1 8M14 14c0 4 1 7 4 7m-2-8c2 7 6 6 6 5m-4-6c1 3 4 2 4 0',
    tags: ['modulation', 'routing', 'macro'],
    use: 'Drive eight controls from one dial or scene parameter. Set each arm’s range and direction.',
    lore: 'The two-spot octopus requested a ninth knob. It wanted to turn the lights down.',
  }),
  defineApp({
    id: 'sensor',
    title: 'Sens0R',
    group: 'Modulation',
    heading: 'Rhythm',
    element: 'sensor-studio',
    keys: sensorKeys,
    needs: [],
    active: (s) => (sceneMask(s) ? 'Scene routing' : ''),
    words:
      'sensor synesthesia synaesthesia synethesia color hue chroma warmth brightness environmental scene signals modulation sidechain water pickup contacts impacts followers triggers thresholds crest spray rain lightning wind fire patterns branching pigment automation automate reactive',
    glyph: 'M2 12h4l2-7 4 15 3-13 2 5h5M4 6a10 10 0 0 1 16 0M4 18a10 10 0 0 0 16 0',
    tags: ['modulation', 'water', 'triggers'],
    use: 'Use water, weather or the colors in Synesthesia to drive sidechain controls.',
    lore: 'A copper wire disappears into the foam. The other end is humming.',
  }),
  defineApp({
    id: 'drums',
    title: 'Rivet',
    group: 'Sound',
    heading: 'Rhythm',
    element: 'break-editor',
    bus: 'Drums',
    keys: drumKeys,
    needs: [],
    words: 'breakbeat pattern percussion kit drums drum machine beat beats sequencer techno electronic music',
    glyph: 'M2 9h20v10H2zM3 9l4 10 5-10 5 10 4-10M4 3l6 4m10-4-6 4',
    tags: ['audio', 'rhythm', 'drums'],
    use: 'Program a percussion pattern and shape the sound and weight of each hit.',
    lore: 'The maintenance crew played the toolbox through lunch.',
  }),
  defineApp({
    id: 'infinity',
    title: '∞',
    group: 'Sound',
    heading: 'Rhythm',
    element: 'infinity-looper',
    bus: 'Infinity',
    keys: Object.keys(infinity.controls),
    needs: [],
    words: 'infinity big bud downtempo atmospheric drum and bass dnb breakbeat loops sampler drums beat beats music',
    glyph: 'M12 12C7 4 2 6 2 12S7 20 12 12 22 4 22 12 17 20 12 12Z',
    tags: ['audio', 'rhythm', 'breaks'],
    use: 'Loop a break, choose its starting slice and settle it into the pulse.',
    lore: 'Two loops on a cassette with a handwritten infinity sign.',
  }),
  defineApp({
    id: 'agate',
    title: 'Agate',
    group: 'Sound',
    heading: 'Rhythm',
    element: 'rhythm-studio',
    bus: 'Rings',
    keys: Object.keys(rhythmControls).filter((key) => !Object.hasOwn(drumDials.controls, key)),
    needs: [],
    words: 'euclidean rings rhythms percussion beats drums beat sequencer music',
    glyph: 'M21 12a9 9 0 1 1-9-9m5 1 2 2M7 12a5 5 0 1 0 10 0m-5-2v4m-2-2h4',
    tags: ['audio', 'rhythm', 'euclidean'],
    use: 'Space beats around rings, then rotate the patterns against each other.',
    lore: 'The stones in the lock gate tick as the wheel turns.',
  }),
  defineApp({
    id: 'tekher',
    title: 'BAD MATH',
    group: 'Sound',
    heading: 'Rhythm',
    element: 'tekher-studio',
    bus: 'Tekher',
    voice: 'Tekher',
    keys: Object.keys(tekher.controls),
    needs: [],
    words: 'idm glitch patch percussion fm tekher awtekher11 drums beat beats electronic music',
    glyph: 'M3 5h6v5H3zM15 14h6v5h-6zM6 10v7h9m-6-10h9v7M12 2v3M3 20h3',
    tags: ['audio', 'rhythm', 'glitch'],
    use: 'Build irregular electronic percussion from interacting patterns.',
    lore: 'A faulty adding machine kept tapping long after closing time.',
  }),
] as const
