/**
 * Spheres: liquid orbs and ribbons that hang in the air.
 * Its window is in spheres-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { sphereKeys } from './spheres-layout'

export const spheresApp = defineApp({
  id: 'spheres',
  title: 'Spheres',
  group: 'Water',
  heading: 'Water',

  element: 'spheres-studio',
  keys: sphereKeys,
  needs: ['settings', 'live', 'pins', 'running', 'preview'],
  windowNeeds: ['rig', { scene: 'sceneToken' }, 'readSpheres'],
  opaque: true,
  active: (s) => (s.orbCount >= 0.5 ? 'Suspended spheres' : ''),

  words:
    'spheres suspended orbs balls beads droplets floating chrome mercury lens glass ribbons mobius möbius band torus tether satellites dripping refraction pearls',
  glyph: 'M10 3a7 7 0 1 0 .01 0M7 8a3 3 0 0 1 3-2M19 15a3 3 0 1 0 .01 0M20 4.5a1.5 1.5 0 1 0 .01 0',
  tags: ['water', 'chrome', 'suspended'],
  use: 'Pick a place for liquid orbs and ribbons. Set them in motion and shape the drops they shed.',
  lore: 'The pressing plant returned the sleeve. Nobody could get the drops to stay on it.',
})
