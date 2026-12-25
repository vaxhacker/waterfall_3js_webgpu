/**
 * SCENE.EXE: demoscene effects, mixed in by material.
 * Its window is in scene-exe.ts.
 */
import { demoKeys } from '../../../simulation/picture/demo/post-programs'
import { sendKey } from '../../../simulation/picture/zone-effects'
import { zones } from '../../../simulation/picture/zones'
import { defineApp } from '../../apps/app-definition'

export const demoApp = defineApp({
  id: 'demo',
  title: 'SCENE.EXE',
  group: 'Video',
  heading: 'Video',

  element: 'scene-exe',
  keys: demoKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => {
    if (s.demoBypass || s.demo === 'Off' || !s.demoMix) return ''
    return zones.some((zone) => s[sendKey('demoMix', zone)]) ? s.demo : ''
  },

  words:
    'demoscene demo effect tunnel kaleidoscope copper bars liquid glass radial folds phase speed display psychedelic trippy',
  glyph: 'M2 4h20v15H2zM5 8h4l4 4-4 4H5m9 0h5M5 2v2m14-2v2',
  tags: ['video', 'demoscene', 'retro'],
  use: 'Mix demoscene effects into the picture and control their reach by material.',
  lore: 'The whole show once fit on a floppy in the operator’s jacket.',
})
