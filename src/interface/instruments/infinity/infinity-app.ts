/**
 * ∞: a looped break, where it starts and how it sits in the pulse.
 * Its window is in infinity.ts.
 */
import { infinity } from '../../../simulation/instruments/infinity/infinity-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const infinityApp = defineApp({
  id: 'infinity',
  title: '∞',
  group: 'Sound',
  heading: 'Rhythm',

  element: 'infinity-looper',
  keys: keysOf(infinity.controls),
  bus: 'Infinity',
  needs: soundNeeds,

  words:
    'infinity big bud downtempo atmospheric drum and bass dnb breakbeat loops sampler drums beat beats music',
  glyph: 'M12 12C7 4 2 6 2 12S7 20 12 12 22 4 22 12 17 20 12 12Z',
  tags: ['audio', 'rhythm', 'breaks'],
  use: 'Loop a break, choose its starting slice and settle it into the pulse.',
  lore: 'Two loops on a cassette with a handwritten infinity sign.',
})
