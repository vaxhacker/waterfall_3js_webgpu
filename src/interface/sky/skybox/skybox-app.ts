/**
 * SKYYB0X1000: the panorama behind the scene, its horizon and its clouds.
 * Its window is in skybox.ts.
 */
import { skyboxKeys } from '../../../simulation/sky/skybox/skybox-programs'
import { defineApp } from '../../apps/app-definition'

export const skyboxApp = defineApp({
  id: 'skybox',
  title: 'SKYYB0X1000',
  group: 'Sky',
  heading: 'Scene',

  element: 'skybox-studio',
  keys: skyboxKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchSky'],
  active: (s) => (s.backdrop === 'Landscape' ? '' : s.backdrop),

  words:
    'sky landscape sunset galaxy panorama background horizon cloud haze backdrop digital stars milky way clouds sunrise dawn dusk night',
  glyph: 'M2 5h20v14H2zM2 15l6-5 5 5 4-3 5 4M16 8.5a1 1 0 1 1 0 .1',
  tags: ['sky', 'landscape', 'clouds'],
  use: 'Choose a panorama and set the horizon, cloud cover and atmosphere.',
  lore: 'The hillside rolls away to reveal a shelf of spare horizons.',
})
