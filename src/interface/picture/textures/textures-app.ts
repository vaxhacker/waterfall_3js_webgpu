/**
 * Textures: the rendering style, from photographs to old game consoles.
 * Its window is in texture.ts.
 */
import { textureKeys } from '../../../simulation/picture/textures/texture-programs'
import { defineApp } from '../../apps/app-definition'

export const texturesApp = defineApp({
  id: 'textures',
  title: 'Textures',
  group: 'Video',
  heading: 'Image',

  element: 'texture-studio',
  keys: textureKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => s.look,

  words:
    'texture mode materials finish roughness relief comic ink anime cartoon oils sgi vrml cgi ega dos playstation ps1 n64 voxel medieval guild pulse elden ring retro film photorealistic art style painting drawing pixels',
  glyph: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5M7 5l10 5M7 10l10-5',
  tags: ['image', 'material', 'retro'],
  use: 'Switch the rendering style and tune its surfaces, edges and detail.',
  lore: 'A tray of rock samples, each cut from a different decade.',
})
