/**
 * Orbit: the tool that turns the camera, and its dials.
 * Its window is in transport-controls.ts.
 */
import { defineApp } from '../app-definition'
import { toolGlyphs } from './tool-glyphs'

export const orbitApp = defineApp({
  id: 'orbit',
  title: 'Orbit',
  group: 'Tools',
  heading: 'Tools',

  element: 'orbit-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins', 'rig'],

  words: 'camera position angle zoom framing rotate',
  glyph: toolGlyphs.Orbit,
  tags: ['tool', 'camera', 'orbit'],
  use: 'Set the viewing angle, distance and smoothing or recenter the camera.',
  lore: 'The survey tripod still has a grain of sand in the pan head.',
})
