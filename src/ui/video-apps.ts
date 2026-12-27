import { bashKeys } from '../sim/bash-programs'
import { demoKeys, juliaKeys } from '../sim/post-programs'
import { saverKeys, hasSaver } from '../sim/saver-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { defineApp } from './app-definition'
import { videoRackApp } from './video-rack-app'
import { videoEffectsApp } from './video-effects-app'

export const videoApps = [
  defineApp({
    id: 'bash',
    title: 'Glitch & Bash',
    group: 'Video',
    heading: 'Video',
    element: 'bash-studio',
    keys: bashKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.bashBypass && s.glitch && zones.some((z) => s[sendKey('glitch', z)]) ? 'Distortion' : ''),
    words: 'glitch video interference distortion corruption',
    glyph: 'M2 5h17v4h-7l-4 5h9v5H2zM20 11h2m-2 5h2M4 9h3',
    tags: ['video', 'glitch', 'retro'],
    use: 'Bend the video signal with glitches, color splits and image offsets.',
    lore: 'The switcher survived a lightning strike during a live broadcast.',
  }),
  defineApp({
    id: 'demo',
    title: 'SCENE.EXE',
    group: 'Video',
    heading: 'Video',
    element: 'scene-exe',
    keys: demoKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) =>
      !s.demoBypass && s.demo !== 'Off' && s.demoMix && zones.some((z) => s[sendKey('demoMix', z)]) ? s.demo : '',
    words:
      'demoscene demo effect tunnel kaleidoscope copper bars liquid glass radial folds phase speed display psychedelic trippy',
    glyph: 'M2 4h20v15H2zM5 8h4l4 4-4 4H5m9 0h5M5 2v2m14-2v2',
    tags: ['video', 'demoscene', 'retro'],
    use: 'Mix demoscene effects into the picture and control their reach by material.',
    lore: 'The whole show once fit on a floppy in the operator’s jacket.',
  }),
  defineApp({
    id: 'julia',
    title: 'JUL1A FRACTER',
    group: 'Video',
    heading: 'Video',
    element: 'julia-fracter',
    keys: juliaKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.juliaBypass && s.julia && zones.some((z) => s[sendKey('julia', z)]) ? 'Fractal orbit' : ''),
    words:
      'julia fractal detail constant mandelbrot burning ship orbit trap cubic contour refraction complex plane ridges psychedelic trippy',
    glyph: 'M12 2c11 1 12 16 2 17-6 1-10-8-4-10 4-2 7 4 3 5M11 22C1 21-2 9 7 5m-1 7c1-7 11-8 13-2',
    tags: ['video', 'fractal', 'math'],
    use: 'Drag through a fractal and adjust how it bends the scene.',
    lore: 'The survey team found the same valley inside every contour.',
  }),
  defineApp({
    id: 'saver',
    title: 'Screensavers',
    group: 'Video',
    heading: 'Video',
    element: 'saver-studio',
    keys: saverKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (!s.saverBypass && hasSaver(s) ? 'Screensaver layers' : ''),
    words: 'screensaver flying toasters bubbles',
    glyph: 'M2 4h20v13H2zM8 21h8m-4-4v4M7 10l2-2 2 2-2 2zM14 13l3-4',
    tags: ['video', 'screensaver', 'retro'],
    use: 'Choose a screensaver, adjust its moving parts or switch the effect off.',
    lore: 'The toasters fly south over the spillway at the first frost.',
  }),
  videoEffectsApp,
  videoRackApp,
] as const
