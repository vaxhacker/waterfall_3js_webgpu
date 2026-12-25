/**
 * OPEN WIDE: the carved face that the water falls from, at the dentist's. Its
 * window is in open-wide.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { faceCarved, openWideKeys } from './open-wide-settings'

export const openWideApp = defineApp({
  id: 'openwide',
  title: 'OPEN WIDE',
  group: 'World',
  heading: 'Scene',
  element: 'open-wide-studio',
  opaque: true,
  keys: openWideKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo', 'preview'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => (faceCarved(s) ? 'Carved face' : ''),
  words:
    'gargoyle grotesque mascaron mask face skull head idol giant jaw mouth teeth tooth fangs tusks overbite dentist dental eyes eyeballs sockets stare cross-eyed ribs rib cage skeleton bones fossil wrinkles brow cheeks headdress sculpture carving x-ray',
  glyph:
    'M12 5.500Q9.500 3 7 3 3 3 3.500 8 4 11.500 5.500 13.500 6.500 21 8.700 21 10.300 21 10.700 16.500 11 14.500 12 14.500T13.300 16.500Q13.700 21 15.300 21 17.500 21 18.500 13.500 20 11.500 20.500 8 21 3 17 3 14.500 3 12 5.500M7 6.500Q6.300 7.200 6.700 9',
  tags: ['stone', 'face', 'sculpture'],
  use: 'Carve the giant face the water falls from: its jaw, teeth, eyes and ribs, and the age of its stone.',
  lore: 'An appointment card from 1962. Under “Reason for visit” someone wrote “constant dripping”.',
})
