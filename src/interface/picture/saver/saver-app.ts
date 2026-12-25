/**
 * Screensavers: toasters, bubbles and others that fly over the picture.
 * Its window is in saver-studio.ts.
 */
import { hasSaver, saverKeys } from '../../../simulation/picture/saver/saver-programs'
import { defineApp } from '../../apps/app-definition'

export const saverApp = defineApp({
  id: 'saver',
  title: 'Screensavers',
  group: 'Video',
  heading: 'Video',

  element: 'saver-studio',
  keys: saverKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => (!s.saverBypass && hasSaver(s) ? 'Screensaver layers' : ''),

  words: 'screensaver flying toasters bubbles',
  glyph: 'M2 4h20v13H2zM8 21h8m-4-4v4M7 10l2-2 2 2-2 2zM14 13l3-4',
  tags: ['video', 'screensaver', 'retro'],
  use: 'Choose a screensaver, adjust its moving parts or switch the effect off.',
  lore: 'The toasters fly south over the spillway at the first frost.',
})
