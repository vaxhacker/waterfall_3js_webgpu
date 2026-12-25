/**
 * Glitch & Bash: a video signal that tears, splits and shifts.
 * Its window is in bash.ts.
 */
import { bashKeys } from '../../../simulation/picture/bash/bash-programs'
import { sendKey } from '../../../simulation/picture/zone-effects'
import { zones } from '../../../simulation/picture/zones'
import { defineApp } from '../../apps/app-definition'

export const bashApp = defineApp({
  id: 'bash',
  title: 'Glitch & Bash',
  group: 'Video',
  heading: 'Video',

  element: 'bash-studio',
  keys: bashKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => {
    const reaches = !s.bashBypass && s.glitch && zones.some((zone) => s[sendKey('glitch', zone)])
    return reaches ? 'Distortion' : ''
  },

  words: 'glitch video interference distortion corruption',
  glyph: 'M2 5h17v4h-7l-4 5h9v5H2zM20 11h2m-2 5h2M4 9h3',
  tags: ['video', 'glitch', 'retro'],
  use: 'Bend the video signal with glitches, color splits and image offsets.',
  lore: 'The switcher survived a lightning strike during a live broadcast.',
})
