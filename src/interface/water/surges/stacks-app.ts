/**
 * Stacks: heavy surges over the lip, and eight real falls.
 * Its window is in stacks-studio.ts.
 */
import { fallsLook } from '../../../simulation/water/falls/real-falls'
import { defineApp } from '../../apps/app-definition'

export const stacksApp = defineApp({
  id: 'stacks',
  title: 'Stacks',
  group: 'Water',
  heading: 'Water',

  element: 'stacks-studio',
  keys: ['surgePattern'],
  needs: ['settings', 'live', 'pins', 'running', 'sceneName', 'rig', 'watchVideo', 'preview'],
  windowNeeds: [{ scene: 'sceneToken' }, 'readTurn'],
  opaque: true,
  active: (s) => (['Surge', 'Kinds'].includes(fallsLook(s)) ? 'Surges' : ''),

  words:
    'stacks surges surge pushes heavy falls stacked lip brink tap send waves pulses tall height crash weight pace skogafoss gullfoss yosemite bridalveil staubbach victoria niagara iguazu thruscross tongues rockets billows rolls tears smoke beads',
  glyph: 'M4 3h16M4 3q1 6 3.5 6T10 3M10 3q0 11 3.5 11T17 3M7 9q0 12 3 12t3.2-7',
  tags: ['water', 'falls', 'surges'],
  use: 'Seven kinds of heavy surges and eight real falls. Tap along the lip to send your own.',
  lore: 'The ferry pilots counted seven, then waited for the eighth.',
})
