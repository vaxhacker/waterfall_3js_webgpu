/**
 * SHROOMZ: mushrooms at the water's edge, and the light they give off. Its
 * window is in shroomz.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { shroomzKeys } from './shroomz-settings'

export const shroomzApp = defineApp({
  id: 'shroomz',
  title: 'SHROOMZ',
  group: 'World',
  heading: 'Scene',

  element: 'shroomz-studio',
  opaque: true,
  keys: [...shroomzKeys, 'mushroomPatches'],
  needs: ['settings', 'live', 'readTerrain', 'pins', 'running', 'watchVideo'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => (s.fungi ? 'Mushrooms' : s.tendrils ? 'Tendrils' : s.spores ? 'Spores' : ''),

  words:
    'shrooms shroom mushroom mushrooms fungus fungi toadstool toadstools fly agaric cubensis psilocybe liberty cap chanterelle inkcap amethyst morel morels morchella caps gills spores glow bioluminescence black light psychedelic trippy ridges honeycomb rings stripes spiral sway rainbow shape color motion',
  glyph: 'M2 12q0-9 10-9t10 9q-10 3-20 0M9.500 13.500q1 4-1 8h7q-2-4-1-8M7 7.500h.1M12 6h.1M16.500 8h.1',
  tags: ['nature', 'mushrooms', 'glow'],
  use: 'Grow mushrooms by the water. Shape the caps, mix colors and save your favorite looks.',
  lore: 'A black light bulb in the night watchman’s drawer. The order form says it was for the gauges.',
})
