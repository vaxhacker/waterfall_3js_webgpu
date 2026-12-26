/** WF-33 in the Apps menu. Its window is in wf33-studio.ts. */
import { wf33 } from '../../../simulation/instruments/wf33/wf33-design'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const wf33App = defineApp({
  id: 'wf33',
  title: 'WF-33',
  group: 'Sound',
  heading: 'Voices & drones',
  element: 'wf33-studio',
  bus: 'Wf33',
  voice: 'Wf33',
  keys: Object.keys(wf33.controls),
  opaque: true,
  console: true,
  needs: soundNeeds,
  words: 'waterfall-33 waterfall 33 wf33 wf-33 vector synth synthesizer joystick stick blend morph pad chords chimes bells sequence bass fm digital 1990',
  glyph: 'M3 3h18v18H3zM12 12m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0M6 6h.1M18 6h.1M6 18h.1M18 18h.1',
  tags: ['audio', 'synth', 'vector'],
  use: 'Blend four elements with one stick, or let it travel in time with the music.',
  lore: 'Four departments, one lever. Nobody has agreed on where the middle is.',
})
