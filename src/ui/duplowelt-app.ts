import { duplowelt } from '../sim/duplowelt-design'
import { defineApp } from './app-definition'

export const duploweltApp = defineApp({
  id: 'duplowelt', title: 'Duplowelt', group: 'Sound', heading: 'Rhythm', element: 'duplowelt-studio',
  bus: 'Duplowelt', voice: 'Duplowelt', opaque: true, console: true,
  keys: Object.keys(duplowelt.controls), needs: [],
  words: 'music sample sampler samples wav tracker drums beat machine sequencer synth tape delay lo-fi resample pitch sound card',
  glyph: 'M2 4h20v16H2zM5 8h7m4 0h3M5 12h2m2 0h2m2 0h2m2 0h2M5 16h2m2 0h2m2 0h2m2 0h2',
  tags: ['audio', 'sampler', 'beats'],
  use: 'Cut four sounds into a beat. Print a bar to the last pad and play it backwards.',
  lore: 'The night shift recorded the bus brakes over the final chorus. They kept the brakes.',
  active: s => s.audioDuplowelt > 0 ? 'Sampler' : '',
})
