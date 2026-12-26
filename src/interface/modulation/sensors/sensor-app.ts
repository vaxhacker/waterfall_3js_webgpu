/**
 * Sens0R: what happens in the scene, as a signal that moves settings.
 * Its window is in sensor-studio.ts.
 */
import { sceneMask } from '../../../simulation/modulation/scene-signals'
import { defineApp } from '../../apps/app-definition'
import { sensorKeys } from './sensor-layout'

export const sensorApp = defineApp({
  id: 'sensor',
  title: 'Sens0R',
  group: 'Modulation',
  heading: 'Rhythm',

  element: 'sensor-studio',
  keys: sensorKeys,
  needs: [
    { settings: 'live', authored: 'settings', playing: 'audible' },
    'pins',
    'paused',
    'preview',
  ],
  windowNeeds: ['owner'],
  active: (s) => (sceneMask(s) ? 'Scene routing' : ''),

  words:
    'sensor synesthesia synaesthesia synethesia color hue chroma warmth brightness environmental scene signals modulation sidechain water pickup contacts impacts followers triggers thresholds crest spray rain lightning wind fire patterns branching pigment automation automate reactive',
  glyph: 'M2 12h4l2-7 4 15 3-13 2 5h5M4 6a10 10 0 0 1 16 0M4 18a10 10 0 0 0 16 0',
  tags: ['modulation', 'water', 'triggers'],
  use: 'Use water, weather or the colors in Synesthesia to drive sidechain controls.',
  lore: 'A copper wire disappears into the foam. The other end is humming.',
})
