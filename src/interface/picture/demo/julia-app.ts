/**
 * JUL1A FRACTER: a fractal that bends and lights the scene.
 * Its window is in julia-fracter.ts.
 */
import { juliaKeys } from '../../../simulation/picture/demo/post-programs'
import { sendKey } from '../../../simulation/picture/zone-effects'
import { zones } from '../../../simulation/picture/zones'
import { defineApp } from '../../apps/app-definition'

export const juliaApp = defineApp({
  id: 'julia',
  title: 'JUL1A FRACTER',
  group: 'Video',
  heading: 'Video',

  element: 'julia-fracter',
  keys: juliaKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => {
    const reaches = !s.juliaBypass && s.julia && zones.some((zone) => s[sendKey('julia', zone)])
    return reaches ? 'Fractal orbit' : ''
  },

  words:
    'julia fractal detail constant mandelbrot burning ship orbit trap cubic contour refraction complex plane ridges psychedelic trippy',
  glyph: 'M12 2c11 1 12 16 2 17-6 1-10-8-4-10 4-2 7 4 3 5M11 22C1 21-2 9 7 5m-1 7c1-7 11-8 13-2',
  tags: ['video', 'fractal', 'math'],
  use: 'Drag through a fractal and adjust how it bends the scene.',
  lore: 'The survey team found the same valley inside every contour.',
})
