/**
 * TOASTER: a live video switcher for two scenes, and the effects of an old
 * video mixer. Its window is in toaster.ts.
 */
import { videoEffectKeys, videoEffectsActive } from '../sim/video-effects'
import { defineApp } from './app-definition'

export const toasterApp = defineApp({
  id: 'toaster',
  title: 'TOASTER',
  group: 'Video',
  heading: 'Video',
  element: 'toaster-studio',
  keys: videoEffectKeys,
  needs: ['live', 'watchVideo', 'mix', 'touring', 'black', 'sceneName', 'preview'],
  active: (s) => (videoEffectsActive(s) ? 'Video effects' : ''),
  words:
    'video toaster switcher mixer wipe transition t-bar tbar take auto fade to black blackout luma chroma key bluescreen greenscreen picture in picture pip strobe mosaic paint posterize feedback howlround proc amp tbc vintage broadcast amiga vj',
  glyph: 'M3 10q0-3 3-3h12q3 0 3 3v9H3zM7 7V3h4v4M13 7V3h4v4M6 19v2M18 19v2M17 11v5M7 13h6',
  tags: ['video', 'transitions', 'retro'],
  use: 'Mix two running scenes on a live video switcher, with wipes, keys and feedback.',
  lore: 'It came with a tape of a wedding, a county fair and one very long waterfall.',
})
