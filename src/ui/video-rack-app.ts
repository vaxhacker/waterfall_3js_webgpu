import { rackActive, rackKeys, rackVoices } from '../sim/video-rack'
import { defineApp } from './app-definition'

export const videoRackApp = defineApp({
  id: 'videorack',
  title: 'VideoRack',
  group: 'Video',
  heading: 'Video',
  element: 'video-rack',
  keys: rackKeys,
  needs: ['live', 'running', 'watchVideo'],
  active: (s) => rackActive(s) ? (rackVoices[Math.round(s.rackVoice)] ?? rackVoices[0])[0] : '',
  words: 'analog analogue video eurorack modular synthesis feedback composite glitch circuit bending rescan scanlines RIFT',
  glyph: 'M2 4h20v16H2zM9 4v16m6-16v16M5 8h1m6 0h.1M18 8h1M5 15q6 7 7 0t7 0',
  tags: ['video', 'analog', 'feedback'],
  use: 'Pick a patch, twist the live picture or pull it into ridges of light.',
  lore: 'Built to measure spray height until somebody plugged the output back into the input.',
})
