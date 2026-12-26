/**
 * Орбита: the tempo, swing and root note that all instruments share.
 * Its window is in clock-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'

export const orbitaApp = defineApp({
  id: 'orbita',
  title: 'Орбита',
  group: 'Timekeeping',
  heading: 'Timekeeping',

  element: 'clock-studio',
  keys: ['audioTempo', 'audioSwing', 'audioRoot'],
  needs: [{ settings: 'live', enabled: 'audible' }, 'pins', 'audio', 'paused'],

  words: 'orbita clock tempo metronome tuning song key pitch root swing bpm nixie time soviet',
  glyph: 'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M12 6v6l5 3',
  tags: ['audio', 'tempo', 'tuning'],
  use: 'Set the shared tempo, swing, root note and tuning.',
  lore: 'An orange clock salvaged from a riverside tracking station.',
})
