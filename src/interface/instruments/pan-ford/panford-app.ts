/**
 * PAN•FORD: slow bass phrases that play themselves into a long echo.
 * Its window is in pan-ford.ts.
 */
import { panFord } from '../../../simulation/instruments/pan-ford/pan-ford-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp } from '../../apps/app-definition'

export const panfordApp = defineApp({
  id: 'panford',
  title: 'PAN•FORD',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'pan-ford-studio',
  keys: [...keysOf(panFord.controls), 'audioPanFordStrike'],
  bus: 'PanFord',
  voice: 'PanFord',
  needs: [
    { settings: 'live', base: 'settings', running: 'sounding' },
    'pins',
    'meterLevels',
    'readVoice',
    'rig',
    'watchVideo',
  ],
  console: true,

  words: 'bass drone dub reggae sub motif generator boom reverb spring tail deep ambient music',
  glyph: 'M12 3a9 9 0 1 0 .1 0M5 12q2-5 4.7 0t4.7 0 4.7 0M12 3v2.5',
  tags: ['audio', 'bass', 'drone'],
  use: 'Let slow bass phrases play themselves into a long echo.',
  lore: 'The hydrophone picked it up twice a day, always just after the ferry had gone.',
})
