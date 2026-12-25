/**
 * FATHOMZ: the fish, manta rays and jellyfish of the pool. Its window is in
 * fathomz.ts.
 */
import { defineApp } from './app-definition'
import { fathomzKeys } from './fathomz-settings'

export const fathomzApp = defineApp({
  id: 'fathomz',
  title: 'FATHOMZ',
  group: 'World',
  heading: 'Water',
  element: 'fathomz-studio',
  opaque: true,
  keys: fathomzKeys,
  needs: ['live', 'running', 'watchVideo', 'scene', 'origin'],
  active: (s) => (s.fish ? 'Fish' : s.rays ? 'Manta rays' : s.jellies ? 'Jellyfish' : ''),
  words:
    'sea creatures creature seacreature sea life ocean marine animals fish reef school shoal goldfish manta ray rays stingray jellyfish jelly jellies moon jellies aquarium tank underwater swim pool pond',
  glyph: 'M3 12q7-8 14 0q-7 8-14 0M17 12l4-4v8zM7 11h.1M12 9q2 3 0 6',
  tags: ['nature', 'animals', 'water'],
  use: 'Let reef fish, manta rays and moon jellies swim in the pool, and set how deep, how fast and in which colors.',
  lore: 'A stamp album from the pump room. Every stamp is of something that should not fit through the intake.',
})
