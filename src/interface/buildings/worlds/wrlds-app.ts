/**
 * WRLDS.WRL: a windmill, a pavilion, towers and saucers around the falls.
 * Its window is in wrlds-studio.ts.
 */
import { destination } from '../../../simulation/modulation/modulation'
import { defineApp } from '../../apps/app-definition'
import { modelIds, modelKeys, worldKeys } from './wrlds-settings'

export const wrldsApp = defineApp({
  id: 'wrlds',
  title: 'WRLDS.WRL',
  group: 'World',
  heading: 'Scene',

  element: 'wrlds-studio',
  keys: worldKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'preview'],
  windowNeeds: ['readSails'],
  opaque: true,
  active: (s) =>
    modelIds
      .filter((model) => s[modelKeys[model]] > 0)
      .map((model) => destination(modelKeys[model]))
      .join(' + '),

  words:
    'wrlds vrml wrl sgi irix cosmo virtual worlds models temple pavilion orb windmill mill sails jetty towers saucer spacecraft ufo sphere box 3d buildings houses',
  glyph: 'M12 2l8 4.5v11L12 22l-8-4.5v-11zM4 6.5l8 4.5 8-4.5M12 11v11',
  tags: ['vrml', 'models', '3d'],
  use: 'Place a windmill, pavilion, towers and saucers around the falls and turn them by hand.',
  lore: 'Found on a tape marked “valley, do not touch”. Somebody had touched it.',
})
