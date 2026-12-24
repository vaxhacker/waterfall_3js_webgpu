/**
 * SYNESTHESIA: the colors of the picture play the sound. Its window is in
 * synesthesia.ts.
 */
import { sweepKeys } from '../sim/color-sweep'
import { playerOf } from '../sim/sweep-players'
import { defineApp } from './app-definition'

export const synesthesiaApp = defineApp({
  id: 'synesthesia',
  title: 'SYNESTHESIA',
  group: 'Sound',
  heading: 'Sound design',
  element: 'synesthesia-studio',
  keys: sweepKeys,
  opaque: true,
  needs: ['live', 'running', 'watchVideo'],
  active: (s) => playerOf(s)?.name ?? '',
  words:
    'synesthesia synaesthesia chromesthesia colors colours hear see sweep scan melody notes scriabin newton kandinsky bauhaus light organ picture to sound',
  glyph: 'M8 3 13 11H3ZM15 4h6v6h-6zM8.500 21a3.500 3.500 0 1 0-.1 0M15 13v9M18 15v5M21 17v2',
  tags: ['color', 'melody', 'sidechain'],
  use: 'Let a line sweep the picture and play the colors it finds.',
  lore: 'A box of glass lantern slides, each one labeled with a note.',
})
