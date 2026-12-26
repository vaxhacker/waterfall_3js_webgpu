/**
 * RiPPLEZ: rings, swell and waves on the pool.
 * Its window is in ripplez.ts.
 */
import { ripplezKeys } from '../../../simulation/water/ripples/ripples'
import { defineApp } from '../../apps/app-definition'

export const ripplezApp = defineApp({
  id: 'ripplez',
  title: 'RiPPLEZ',
  group: 'Water',
  heading: 'Water',

  element: 'ripplez-studio',
  keys: ripplezKeys,
  needs: ['settings', 'live', 'pins', 'preview'],
  windowNeeds: ['watchPool'],

  words:
    'ripplez ripples rings waves swell interference pool surface wavelength spacing damping travel chop tap drop splash',
  glyph: 'M12 12h.1M12 8a4 4 0 1 0 .1 0M12 3a9 9 0 1 0 .1 0',
  tags: ['water', 'waves', 'pool'],
  use: 'Dials for the rings, the swell and the pool waves. Tap the puddle to try them on the real pool.',
  lore: 'Somebody tagged the pump house wall. The puddle under it has kept time ever since.',
})
