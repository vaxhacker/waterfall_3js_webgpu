import { grainKeys } from '../sim/grain-studies'
import { metalDials } from '../sim/metal-design'
import { spirit } from '../sim/spirit-design'
import { defineApp } from './app-definition'
import { beatDevilApp } from './beat-devil-app'
import { puremoodsApp } from './puremoods-app'

export const soundApps = [
  defineApp({
    id: 'spectra',
    group: 'Sound',
    element: 'spectra-scope',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'grains',
    group: 'Sound',
    element: 'grain-studio',
    bus: 'Grains',
    keys: grainKeys,
    needs: [],
  }),
  defineApp({
    id: 'metal',
    group: 'Sound',
    element: 'metal-studio',
    bus: 'Metal',
    keys: ['audioNoise', ...Object.keys(metalDials.controls)],
    needs: [],
  }),
  defineApp({
    id: 'spirit',
    group: 'Sound',
    element: 'spirit-studio',
    bus: 'Spirit',
    voice: 'Spirit',
    keys: Object.keys(spirit.controls),
    needs: [],
  }),
  puremoodsApp,
  beatDevilApp,
] as const
