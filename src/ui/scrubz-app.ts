import { defineApp } from './app-definition'

export const scrubzApp = defineApp({
  id: 'scrubz',
  title: 'SCRUBZ',
  group: 'Sound',
  heading: 'Sound design',
  element: 'scrubz-studio',
  keys: [],
  opaque: true,
  console: true,
  needs: ['jog', 'muted', 'paused', 'preview'],
  words: 'scrub tape jog wheel rewind listen back time history replay stereo speaker torque inertia brake coast speed motor transport reel',
  glyph: 'M2 4h20v16H2zM8 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6M16 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6M6 17h12M8 10h.1M16 10h.1',
  tags: ['audio', 'tape', 'rewind'],
  use: 'Set how the wheel pulls, coasts and brakes. Drag left to hear the last two minutes in your speakers.',
  lore: 'The night shift kept asking for one more listen. Stores issued them two minutes of tape.',
})
