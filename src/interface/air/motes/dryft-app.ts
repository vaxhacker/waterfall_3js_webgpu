/**
 * DRYFT: fog, ash, embers, pollen and fireflies in the air.
 * Its window is in dryft.ts.
 */
import { moteKeys, moteLayers } from '../../../simulation/air/motes/mote-layers'
import { moteCounts } from '../../../simulation/air/motes/motes'
import { defineApp } from '../../apps/app-definition'

export const dryftApp = defineApp({
  id: 'dryft',
  title: 'DRYFT',
  group: 'World',
  heading: 'Scene',

  element: 'dryft-studio',
  keys: moteKeys,
  needs: [
    'settings',
    'live',
    'pins',
    'running',
    'readTime',
    'readTransit',
    'readQuench',
    'readMotes',
    'preview',
  ],
  active: (s) => {
    const layers = moteCounts(s).slice(0, moteLayers.length).filter(Boolean).length
    if (!layers) return ''
    return layers === 1 ? '1 layer' : `${layers} layers`
  },

  words:
    'drift dryft particles fog mist haze ash embers cinders pollen fireflies insects gnats glitter flakes motes dust atmosphere vapor vapour plume etherite smoke dusty foggy',
  glyph: 'M8 2h8M9 2v3Q4 8 4 13v8h16v-8q0-5-5-8V2M7 17q2.5-2.5 5 0t5 0M8 13h.1m4-3h.1m3 3h.1',
  tags: ['nature', 'fog', 'particles'],
  use: 'Drag a fog bank over the pool, raise the mist and mix ash, embers, pollen and fireflies.',
  lore: 'Bottled at the falls. The label says to keep the stopper in on windy days.',
})
