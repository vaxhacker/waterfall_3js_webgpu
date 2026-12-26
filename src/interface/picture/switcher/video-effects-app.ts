// Video effects groups the switcher filters and reports when any are active.
import { videoEffectKeys, videoEffectsActive } from '../../../simulation/picture/switcher/video-effects'
import { defineApp } from '../../apps/app-definition'

export const videoEffectsApp = defineApp({
  id: 'videofx',
  title: 'Video effects',
  group: 'Video',
  heading: 'Video',
  element: 'video-effects-studio',
  keys: videoEffectKeys,
  needs: ['settings', 'pins', 'live', 'watchVideo', 'black', 'sceneName', 'preview'],
  active: (s) => (videoEffectsActive(s) ? 'Video effects' : ''),
  words:
    'video effects fade to black blackout strobe mosaic paint posterize feedback howlround proc amp tbc vintage broadcast amiga vj',
  glyph: 'M3 10q0-3 3-3h12q3 0 3 3v9H3zM7 7V3h4v4M13 7V3h4v4M6 19v2M18 19v2M17 11v5M7 13h6',
  tags: ['video', 'feedback', 'retro'],
  use: 'Adjust the picture, feedback and analog signal of the current scene.',
  lore: 'It came with a tape of a wedding, a county fair and one very long waterfall.',
})
