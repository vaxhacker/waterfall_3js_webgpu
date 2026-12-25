/**
 * Mixer: every channel, its tone, its effects and its sends.
 * Its element is in mixer.ts, and main.ts draws the window.
 */
import { defineShellApp } from '../../apps/app-definition'

export const mixerApp = defineShellApp({
  id: 'mixer',
  title: 'Mixer',
  group: 'Sound',
  heading: 'Sound design',

  words:
    'channel mixer desk console master fader volume pan mute solo sends returns echo reverb eq strips equalizer loud quiet',
  glyph: 'M5 3v18m7-18v18m7-18v18M2.5 8h5v3h-5zM9.5 14h5v3h-5zM16.5 6h5v3h-5z',
  tags: ['audio', 'mix', 'effects'],
  use: 'Balance every channel, shape its tone and send it to Echo and Reverb. Press L to open it.',
  lore: 'The desk came from a river ferry. The faders still know the crossing.',
})
