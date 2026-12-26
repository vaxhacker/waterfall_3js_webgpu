/**
 * FRONDZ: palms by the water, and the wind in them. Its window is in frondz.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { frondzKeys } from './frondz-settings'

export const frondzApp = defineApp({
  id: 'frondz',
  title: 'FRONDZ',
  group: 'World',
  heading: 'Scene',

  element: 'frondz-studio',
  keys: frondzKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => (s.palms ? 'Palms' : ''),

  words:
    'palm palms palm trees coconut coconuts royal fan date jungle fronds leaves tropical beach island grove hurricane',
  glyph:
    'M11 22q-1-7 2-13M13 9Q9 3 3 7q6-1 10 2M13 9q-5 0-7 6 3-4 7-6M13 9q0-6 6-6-4 2-6 6M13 9q6-3 9 3-4-3-9-3M13 9q4 2 3 7-1-4-3-7M7 22h9',
  tags: ['nature', 'trees', 'wind'],
  use: 'Plant six kinds of palm by the water, shape their crowns and send wind through them.',
  lore: 'A postcard of the falls with a palm on it. There were no palms there then.',
})
