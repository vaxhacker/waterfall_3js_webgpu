/**
 * GR1PH4ND: camera moves, from a slow drift to a dive.
 * Its window is in grip-hand.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { gripKeys } from './motion-layout'

export const gripApp = defineApp({
  id: 'grip',
  title: 'GR1PH4ND',
  group: 'Video',
  heading: 'Image',

  element: 'grip-hand',
  keys: gripKeys,
  needs: ['settings', 'pins'],
  windowNeeds: ['live', 'rig'],
  active: (s) => {
    if (s.diveEnabled) return 'Waterline'
    if (s.path !== 'Manual') return s.path
    return s.breath ? 'Sway' : ''
  },

  words:
    'grip hand griphand camera motion path travel framing entrance drift orbit crane dolly roll starting view waterline underwater dive bubbles wet lens drip muffle pan fly flyover animation',
  glyph: 'M2 6h13v9H2zM15 9l6-3v9l-6-3M8 15v3l-4 4m4-4 4 4M4 3h8M1 10h4',
  tags: ['camera', 'motion', 'orbit'],
  use: 'Set a camera move, from a slow drift to a sweeping pass over the lip.',
  lore: 'Cable car No. 2 came back with a camera in place of its seats.',
})
