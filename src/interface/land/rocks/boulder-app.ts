/**
 * Boulder: rocks that you place in the falls by hand.
 * Its window is in boulder-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { boulderKeys } from './boulder-settings'

export const boulderApp = defineApp({
  id: 'boulder',
  title: 'Boulder',
  group: 'World',
  heading: 'Scene',

  element: 'boulder-studio',
  keys: boulderKeys,
  needs: [
    'settings',
    'live',
    'pins',
    'running',
    'sceneName',
    'readTerrain',
    'readTransit',
    'preview',
  ],

  words:
    'boulder bouncer bounce rocks rock stone boulders obstacle object place cliff ledge bank formation strata minerals crystals collision impact strike',
  glyph: 'M2 20l3-8 5-3 4 4 3-2 5 9zM10 9l1 6 3-2M12 1v5m4-4-1 5M8 2l1 4',
  tags: ['rocks', 'water', 'impact'],
  use: 'Drag up to eight boulders into the falls. Each finds its place, and neighbors step aside.',
  lore: 'The survey crew chalked a cross on every stone the river had moved by morning.',
})
